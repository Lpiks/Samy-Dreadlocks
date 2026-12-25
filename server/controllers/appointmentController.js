const Appointment = require('../models/Appointment');
const Service = require('../models/Service');
const jwt = require('jsonwebtoken');
const { logEvent } = require('../utils/auditLogger');

// Helper to parse duration string to minutes
const parseDuration = (durationStr) => {
    if (!durationStr) return 60; // default 1 hour
    const parts = durationStr.split(' ');
    const val = parseFloat(parts[0]);
    if (durationStr.includes('hour')) return val * 60;
    if (durationStr.includes('min')) return val;
    return 60;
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

// Get availability for a specific date (Public)
exports.getAvailability = async (req, res) => {
    try {
        const dateParam = req.query.date;
        if (!dateParam) return res.status(400).json({ message: 'Date parameter is required' });

        const requestDate = new Date(dateParam);
        
        // Start of day and end of day for the search query
        const startOfDay = new Date(requestDate.getFullYear(), requestDate.getMonth(), requestDate.getDate());
        const endOfDay = new Date(requestDate.getFullYear(), requestDate.getMonth(), requestDate.getDate(), 23, 59, 59);

        // Find all confirmed appointments falling on that day
        const existingAppointments = await Appointment.find({
            status: 'confirmed',
            date: { $gte: startOfDay, $lte: endOfDay }
        }).populate('service');

        const bookedSlots = existingAppointments.map(appt => {
            const start = new Date(appt.date);
            const duration = parseDuration(appt.service.duration);
            const end = new Date(start.getTime() + duration * 60000);
            return {
                start: start.toISOString(),
                end: end.toISOString()
            };
        });

        res.json({ bookedSlots });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update appointment status (Admin only)
exports.updateStatus = async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

        appointment.status = req.body.status;
        const updatedAppointment = await appointment.save();
        logEvent({
            req,
            action: 'APPOINTMENT_STATUS_UPDATED',
            category: 'appointment',
            actor: req.user?.username || 'admin',
            targetId: appointment._id,
            details: `Status changed to ${req.body.status}`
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

// Create appointment (Public - Guest or User)
exports.createAppointment = async (req, res) => {
    // Check if token provided (optional)
    const token = req.header('auth-token');
    let userId = null;

    if (token) {
        try {
            const verified = jwt.verify(token, process.env.JWT_SECRET);
            userId = verified._id;
        } catch (err) {
            console.log('Invalid token provided for appointment (treating as guest)');
        }
    }

    try {
        // CONFLICT CHECK
        const newDate = new Date(req.body.date);
        if (isNaN(newDate.getTime())) return res.status(400).json({ message: 'Invalid Date Format' });

        const requestedService = await Service.findById(req.body.serviceId);
        if (!requestedService) return res.status(400).json({ message: 'Invalid Service' });

        const newDuration = parseDuration(requestedService.duration);
        const newEndTime = new Date(newDate.getTime() + newDuration * 60000);

        // Find all confirmed appointments to check overlap
        const startSearch = new Date(newDate.getTime() - 24 * 60 * 60 * 1000); // look back 24h
        const endSearch = new Date(newDate.getTime() + 24 * 60 * 60 * 1000);

        const existingAppointments = await Appointment.find({
            status: 'confirmed',
            date: { $gte: startSearch, $lte: endSearch }
        }).populate('service');

        const hasConflict = existingAppointments.some(appt => {
            const existingStart = new Date(appt.date);
            const existingDuration = parseDuration(appt.service.duration);
            const existingEnd = new Date(existingStart.getTime() + existingDuration * 60000);

            // Check overlap logic: StartA < EndB && EndA > StartB
            return (newDate < existingEnd && newEndTime > existingStart);
        });

        if (hasConflict) {
            return res.status(400).json({ message: 'This time slot is already booked and confirmed.' });
        }

        const appointmentData = {
            service: req.body.serviceId,
            date: req.body.date,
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
            details: `Consent accepted; service: ${requestedService.name}`
        });
        res.status(201).json(savedAppointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
