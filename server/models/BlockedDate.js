const mongoose = require('mongoose');

const blockedDateSchema = new mongoose.Schema({
    date: {
        type: String,
        required: true,
        unique: true,
        match: /^\d{4}-\d{2}-\d{2}$/
    },
    reason: {
        type: String,
        default: 'Rest day',
        trim: true,
        maxlength: 120
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('BlockedDate', blockedDateSchema);
