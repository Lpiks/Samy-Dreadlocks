const router = require('express').Router();
const AuditLog = require('../models/AuditLog');
const verifyAdmin = require('../middleware/verifyAdmin');

// GET /api/logs - Admin-only audit logs with optional category filter & limit
router.get('/', verifyAdmin, async (req, res) => {
    try {
        const { category, limit = 100 } = req.query;
        const query = {};
        if (category && category !== 'all') {
            query.category = category;
        }
        const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);
        const logs = await AuditLog.find(query)
            .sort({ createdAt: -1 })
            .limit(safeLimit)
            .lean();
        res.json(logs);
    } catch (err) {
        console.error('Error fetching audit logs:', err);
        res.status(500).json({ message: 'Failed to load audit logs' });
    }
});

module.exports = router;
