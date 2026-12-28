const mongoose = require('mongoose');

const clientSettingSchema = new mongoose.Schema({
    phoneKey: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    reminderDays: {
        type: Number,
        default: 30,
        min: 1,
        max: 365
    },
    lastRemindedAt: {
        type: Date,
        default: null
    },
    notes: {
        type: String,
        default: '',
        maxlength: 300
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('ClientSetting', clientSettingSchema);
