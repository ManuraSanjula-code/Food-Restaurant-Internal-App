const mongoose = require('mongoose');

const currySchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    basePrice: { type: Number, required: true, min: 0 },
    spiceLevel: {
        type: String,
        enum: ['mild', 'medium', 'hot', 'extra-hot'],
        default: 'medium'
    },
    curryType: {
        type: String,
        enum: ['red', 'green', 'yellow', 'massaman', 'panang', 'other'],
        required: true
    },
    available: { type: Boolean, default: true },
    ingredients: [String],
    allergens: [String],
    calories: Number,
    imageUrl: { type: String, trim: true },

    // Reference to products that can have this curry
    compatibleProducts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product'
    }],

    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

currySchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Curry', currySchema);