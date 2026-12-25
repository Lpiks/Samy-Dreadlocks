const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    action: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        enum: ['auth', 'appointment', 'order', 'product', 'service', 'message', 'settings', 'system'],
        default: 'system'
    },
    actor: {
        type: String,
        default: 'system'
    },
    targetId: {
        type: String,
        default: ''
    },
    details: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['success', 'warning', 'error'],
        default: 'success'
    },
    ip: {
        type: String,
        default: ''
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 60 * 60 * 24 * 180 // Auto-expire logs after 180 days (data retention)
    }
});

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
