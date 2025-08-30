const mongoose = require('mongoose');

const addOnSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    basePrice: { type: Number, required: true, min: 0 },
    category: {
        type: String,
        enum: ['topping', 'sauce', 'side', 'protein', 'vegetable', 'other'],
        required: true
    },
    available: { type: Boolean, default: true },
    imageUrl: { type: String, trim: true },
    calories: Number,

    // Reference to products that can have this add-on
    compatibleProducts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product'
    }],

    maxQuantity: { type: Number, default: 1, min: 1 },

    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

addOnSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('AddOn', addOnSchema);