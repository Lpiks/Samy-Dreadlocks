const router = require('express').Router();
const ClientSetting = require('../models/ClientSetting');
const verifyAdmin = require('../middleware/verifyAdmin');
const { logEvent } = require('../utils/auditLogger');

// GET /api/clients/reminders - All per-client reminder preferences (Admin only)
router.get('/reminders', verifyAdmin, async (req, res) => {
    try {
        const settings = await ClientSetting.find().lean();
        res.json(settings);
    } catch (err) {
        console.error('Error fetching client reminders:', err);
        res.status(500).json({ message: 'Failed to load client reminder settings' });
    }
});

// PUT /api/clients/:phoneKey/reminder - Update reminder interval or mark reminded (Admin only)
router.put('/:phoneKey/reminder', verifyAdmin, async (req, res) => {
    try {
        const phoneKey = String(req.params.phoneKey || '').replace(/[^a-zA-Z0-9@._-]/g, '').slice(0, 64);
        if (!phoneKey) {
            return res.status(400).json({ message: 'Invalid client key' });
        }

        const update = { updatedAt: new Date() };
        if (req.body.reminderDays !== undefined) {
            const days = parseInt(req.body.reminderDays, 10);
            if (Number.isNaN(days) || days < 1 || days > 365) {
                return res.status(400).json({ message: 'reminderDays must be between 1 and 365' });
            }
            update.reminderDays = days;
        }
        if (req.body.markReminded === true) {
            update.lastRemindedAt = new Date();
        }
        if (req.body.notes !== undefined) {
            update.notes = String(req.body.notes || '').slice(0, 300);
        }

        const setting = await ClientSetting.findOneAndUpdate(
            { phoneKey },
            { $set: update, $setOnInsert: { phoneKey } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        );

        logEvent({
            req,
            action: req.body.markReminded ? 'WHATSAPP_REMINDER_SENT' : 'CLIENT_REMINDER_UPDATED',
            category: 'system',
            actor: req.user?.username || 'admin',
            targetId: phoneKey,
            details: req.body.markReminded
                ? `WhatsApp reminder opened for ${phoneKey}`
                : `Reminder interval set to ${setting.reminderDays} day(s)`
        });

        res.json(setting);
    } catch (err) {
        console.error('Error updating client reminder:', err);
        res.status(500).json({ message: 'Failed to update client reminder' });
    }
});

module.exports = router;
