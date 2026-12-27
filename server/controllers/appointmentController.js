const Appointment = require('../models/Appointment');
const Service = require('../models/Service');
const Setting = require('../models/Setting');
const BlockedDate = require('../models/BlockedDate');
const jwt = require('jsonwebtoken');
const { logEvent } = require('../utils/auditLogger');

// Convert a Date or YYYY-MM-DD string to normalized YYYY-MM-DD (UTC safe)
const toDateKey = (input) => {
    if (!input) return null;
    if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
        return input.trim();
    }
    const d = new Date(input);
    if (Number.isNaN(d.getTime())) return null;
    const year = d.getUTCFullYear();
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Get UTC day range [00:00:00.000, 23:59:59.999] for a YYYY-MM-DD key
const getDayBounds = (dateKey) => {
    const start = new Date(`${dateKey}T00:00:00.000Z`);
    const end = new Date(`${dateKey}T23:59:59.999Z`);
    return { start, end };
};

// Get all appointments (Admin) or User's appointments
exports.getAppointments = async (req, res) => {
    try {
        let appointments;
        if (req.user.role === 'admin') {
            appointments = await Appointment.find().populate('user').populate('service');
        } else {
            appointments = await Appointment.find({ user: req.user._id }).populate('service');
        }
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get pending appointment count (Admin)
exports.getPendingCount = async (req, res) => {
    try {
        const count = await Appointment.countDocuments({ status: 'pending' });
        res.json({ count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get full-day availability (Public): returns confirmed dates & owner-blocked rest dates
exports.getAvailability = async (req, res) => {
    try {
        const [confirmedAppointments, blockedDocs] = await Promise.all([
            Appointment.find({ status: 'confirmed' }).select('date').lean(),
            BlockedDate.find().select('date reason').lean()
        ]);

        const bookedDatesSet = new Set();
        confirmedAppointments.forEach((appt) => {
            const key = toDateKey(appt.date);
            if (key) bookedDatesSet.add(key);
        });

        const bookedDates = Array.from(bookedDatesSet).sort();
        const blockedDates = blockedDocs.map((b) => b.date).sort();

        res.json({ bookedDates, blockedDates });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update appointment status (Admin only)
exports.updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

        // Enforce 1 confirmed client per day when approving
        if (status === 'confirmed') {
            const dateKey = toDateKey(appointment.date);
            const { start, end } = getDayBounds(dateKey);
            const existingConfirmed = await Appointment.findOne({
                _id: { $ne: appointment._id },
                status: 'confirmed',
                date: { $gte: start, $lte: end }
            });
            if (existingConfirmed) {
                return res.status(400).json({
                    message: 'Another appointment is already confirmed for this day.'
                });
            }
        }

        appointment.status = status;
        const updatedAppointment = await appointment.save();
        logEvent({
            req,
            action: 'APPOINTMENT_STATUS_UPDATED',
            category: 'appointment',
            actor: req.user?.username || 'admin',
            targetId: appointment._id,
            details: `Status changed to ${status} (${toDateKey(appointment.date)})`
        });
        res.json(updatedAppointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Public guest lookup by phone number (returns status summary only)
exports.trackAppointments = async (req, res) => {
    try {
        const rawPhone = String(req.query.phone || '').trim();
        const digits = rawPhone.replace(/\D/g, '');
        if (!/^\d{8,15}$/.test(digits)) {
            return res.status(400).json({ message: 'Please provide a valid phone number' });
        }
        const suffix = digits.slice(-9);
        const appointments = await Appointment.find({ 'guest.phone': { $regex: `${suffix}$` } })
            .populate('service', 'name price duration')
            .sort({ date: -1 })
            .limit(10)
            .select('_id date status service notes createdAt');
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: 'Server error while tracking appointments' });
    }
};

// Create appointment (Public - Guest or User) — 1 client per day, date-only
exports.createAppointment = async (req, res) => {
    const token = req.header('auth-token');
    let userId = null;

    if (token) {
        try {
            const verified = jwt.verify(token, process.env.JWT_SECRET);
            userId = verified._id;
        } catch (err) {
            // Invalid optional token -> treat as guest
        }
    }

    try {
        const dateKey = toDateKey(req.body.date);
        if (!dateKey) {
            return res.status(400).json({ message: 'Please select a valid date.' });
        }

        // Store at noon UTC so timezone offsets never shift the calendar day
        const normalizedDate = new Date(`${dateKey}T12:00:00.000Z`);

        const requestedService = await Service.findById(req.body.serviceId);
        if (!requestedService) {
            return res.status(400).json({ message: 'Invalid Service' });
        }

        // 1. Check weekly schedule (closed weekday)
        const dayOfWeek = normalizedDate.getUTCDay();
        const daySetting = await Setting.findOne({ dayOfWeek }).lean();
        if (daySetting && !daySetting.isOpen) {
            return res.status(400).json({ message: 'The studio is closed on this day of the week.' });
        }

        // 2. Check owner-blocked rest/holiday date
        const isBlocked = await BlockedDate.findOne({ date: dateKey }).lean();
        if (isBlocked) {
            return res.status(400).json({ message: 'This day is unavailable (studio rest day).' });
        }

        // 3. Enforce 1 confirmed client per day
        const { start, end } = getDayBounds(dateKey);
        const alreadyConfirmed = await Appointment.findOne({
            status: 'confirmed',
            date: { $gte: start, $lte: end }
        }).lean();

        if (alreadyConfirmed) {
            return res.status(400).json({ message: 'This day is already fully booked. Please pick another date.' });
        }

        const appointmentData = {
            service: req.body.serviceId,
            date: normalizedDate,
            notes: req.body.notes,
            guest: {
                name: req.body.name,
                email: req.body.email,
                phone: req.body.phone
            }
        };

        if (userId) {
            appointmentData.user = userId;
        }

        const appointment = new Appointment(appointmentData);
        const savedAppointment = await appointment.save();

        logEvent({
            req,
            action: 'APPOINTMENT_CREATED',
            category: 'appointment',
            actor: req.body.name || 'guest',
            targetId: savedAppointment._id,
            details: `Date: ${dateKey} · Service: ${requestedService.name}`
        });

        res.status(201).json(savedAppointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
