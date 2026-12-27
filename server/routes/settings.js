const express = require('express');
const router = express.Router();
const Setting = require('../models/Setting');
const BlockedDate = require('../models/BlockedDate');
const verifyAdmin = require('../middleware/verifyAdmin');
const { logEvent } = require('../utils/auditLogger');

// Initialize default settings for all 7 days if they don't exist
const initializeSettings = async () => {
    try {
        const count = await Setting.countDocuments();
        if (count === 0) {
            const defaultSettings = [];
            for (let i = 0; i < 7; i++) {
                defaultSettings.push({
                    dayOfWeek: i,
                    isOpen: true,
                    openTime: '08:00',
                    closeTime: '23:00'
                });
            }
            await Setting.insertMany(defaultSettings);
            console.log('Default schedule settings initialized.');
        }
    } catch (err) {
        console.error('Error initializing settings:', err);
    }
};

// Immediately invoke initialization
initializeSettings();

// GET /api/settings/schedule - Get all schedule settings (Public so Booking page can read it)
router.get('/schedule', async (req, res) => {
    try {
        const schedule = await Setting.find().sort({ dayOfWeek: 1 });
        res.json(schedule);
    } catch (err) {
        console.error('Error fetching schedule:', err);
        res.status(500).json({ message: 'Server error fetching schedule' });
    }
});

// PUT /api/settings/schedule/:dayOfWeek - Update a specific day's schedule (Admin Only)
router.put('/schedule/:dayOfWeek', verifyAdmin, async (req, res) => {
    try {
        const day = parseInt(req.params.dayOfWeek, 10);
        if (Number.isNaN(day) || day < 0 || day > 6) {
            return res.status(400).json({ message: 'Invalid day of week' });
        }

        const { isOpen, openTime, closeTime } = req.body;
        const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

        if (typeof isOpen !== 'boolean') {
            return res.status(400).json({ message: 'isOpen must be a boolean' });
        }
        if (!timeRegex.test(openTime) || !timeRegex.test(closeTime)) {
            return res.status(400).json({ message: 'Invalid time format (expected HH:MM)' });
        }

        const updatedSetting = await Setting.findOneAndUpdate(
            { dayOfWeek: day },
            { isOpen, openTime, closeTime },
            { new: true, upsert: true }
        );

        logEvent({
            req,
            action: 'SCHEDULE_UPDATED',
            category: 'settings',
            actor: req.user?.username || 'admin',
            details: `Day ${day}: ${isOpen ? `${openTime}-${closeTime}` : 'Closed'}`
        });

        res.json(updatedSetting);
    } catch (err) {
        console.error('Error updating schedule:', err);
        res.status(500).json({ message: 'Server error updating schedule' });
    }
});

// GET /api/settings/blocked-dates - Get all owner rest/blocked dates (Public)
router.get('/blocked-dates', async (req, res) => {
    try {
        const dates = await BlockedDate.find().sort({ date: 1 }).lean();
        res.json(dates);
    } catch (err) {
        console.error('Error fetching blocked dates:', err);
        res.status(500).json({ message: 'Server error fetching blocked dates' });
    }
});

// POST /api/settings/blocked-dates - Block a specific date (Admin Only)
router.post('/blocked-dates', verifyAdmin, async (req, res) => {
    try {
        const date = String(req.body.date || '').trim();
        const reason = String(req.body.reason || 'Rest day').trim().slice(0, 120) || 'Rest day';

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({ message: 'Invalid date format (expected YYYY-MM-DD)' });
        }

        const blocked = await BlockedDate.findOneAndUpdate(
            { date },
            { date, reason },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        );

        logEvent({
            req,
            action: 'DATE_BLOCKED',
            category: 'settings',
            actor: req.user?.username || 'admin',
            targetId: blocked._id,
            details: `${date} (${reason})`
        });

        res.status(201).json(blocked);
    } catch (err) {
        console.error('Error blocking date:', err);
        res.status(500).json({ message: 'Server error blocking date' });
    }
});

// DELETE /api/settings/blocked-dates/:id - Unblock a date (Admin Only)
router.delete('/blocked-dates/:id', verifyAdmin, async (req, res) => {
    try {
        const deleted = await BlockedDate.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: 'Blocked date not found' });
        }

        logEvent({
            req,
            action: 'DATE_UNBLOCKED',
            category: 'settings',
            actor: req.user?.username || 'admin',
            targetId: deleted._id,
            details: `Unblocked ${deleted.date}`
        });

        res.json({ message: 'Date unblocked', date: deleted.date });
    } catch (err) {
        console.error('Error unblocking date:', err);
        res.status(500).json({ message: 'Server error unblocking date' });
    }
});

module.exports = router;
