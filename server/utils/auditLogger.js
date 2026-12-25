const AuditLog = require('../models/AuditLog');

/**
 * Non-blocking audit logger for Law 18-07 security & traceability.
 * Never throws so logging issues never break user-facing requests.
 */
async function logEvent({ req, action, category = 'system', actor = 'system', targetId = '', details = '', status = 'success' }) {
    try {
        const ip = req
            ? (req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '')
            : '';

        await AuditLog.create({
            action,
            category,
            actor,
            targetId: targetId ? String(targetId) : '',
            details,
            status,
            ip
        });
    } catch (err) {
        console.error('AuditLog write error:', err.message);
    }
}

module.exports = { logEvent };
