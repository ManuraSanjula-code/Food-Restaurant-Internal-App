const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    orderId: { type: String, required: true, unique: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, trim: true },
    customerEmail: { type: String, trim: true },
    items: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        category: String,
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true },
        totalPrice: Number,
        notes: String,
        customizations: [{
            type: { type: String, enum: ['curry', 'addon'], required: true },
            id: { type: mongoose.Schema.Types.ObjectId, required: true },
            name: { type: String, required: true },
            price: { type: Number, required: true, min: 0 }
        }],
    }],
    totalAmount: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    finalAmount: Number,
    status: {
        type: String,
        enum: ['pending', 'preparing', 'ready', 'completed', 'cancelled'],
        default: 'pending'
    },
    priority: {
        type: String,
        enum: ['normal', 'immediate', 'scheduled'],
        default: 'normal'
    },
    scheduledTime: Date,
    isFrequentCustomer: { type: Boolean, default: false },
    orderTime: { type: Date, default: Date.now },
    prepStartTime: Date,
    completedTime: Date,
    estimatedPrepTime: { type: Number, default: 15 },
    actualPrepTime: Number,
    paymentMethod: {
        type: String,
        enum: ['cash', 'card', 'digital', 'loyalty_points'],
        default: 'cash'
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'refunded'],
        default: 'pending'
    },
    orderType: {
        type: String,
        enum: ['dine_in', 'takeaway', 'delivery'],
        default: 'takeaway'
    },
    tableNumber: Number,
    complaints: [{
        complaint: String,
        date: { type: Date, default: Date.now },
        resolved: { type: Boolean, default: false },
        resolution: String
    }],
    notes: [{
        note: String,
        addedBy: String,
        addedAt: { type: Date, default: Date.now }
    }],
    editHistory: [{
        editedBy: String,
        editTime: { type: Date, default: Date.now },
        changes: String,
        previousData: Object
    }],
    assignedTo: String,
    qualityRating: { type: Number, min: 1, max: 5 }
});

module.exports = mongoose.model('Order', orderSchema);