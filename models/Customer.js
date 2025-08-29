const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true },
    totalOrders: { type: Number, default: 0 },
    monthlyOrders: { type: Number, default: 0 },
    dailyOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    complaints: [{
        complaint: String,
        date: { type: Date, default: Date.now },
        orderId: String,
        resolved: { type: Boolean, default: false }
    }],
    preferences: {
        favoriteItems: [String],
        dietaryRestrictions: [String],
        spiceLevel: { type: String, enum: ['mild', 'medium', 'hot', 'extra_hot'] }
    },
    lastOrderDate: Date,
    isFrequent: { type: Boolean, default: false },
    loyaltyPoints: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Customer', customerSchema);