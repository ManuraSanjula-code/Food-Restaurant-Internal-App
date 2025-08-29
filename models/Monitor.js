const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema({
    monitorId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    location: String,
    isActive: { type: Boolean, default: true },
    lastHeartbeat: { type: Date, default: Date.now },
    displaySettings: {
        theme: { type: String, default: 'default' },
        showCustomerNames: { type: Boolean, default: true },
        showItemDetails: { type: Boolean, default: false },
        refreshInterval: { type: Number, default: 10000 }
    },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Monitor', monitorSchema);