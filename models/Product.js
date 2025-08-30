const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    category: {
        type: String,
        required: true,
        enum: ['main', 'drinks', 'desserts', 'sides', 'appetizers', 'combos']
    },
    availableCurries: [{
        curry: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Curry'
        },
        additionalPrice: { type: Number, default: 0 }
    }],
    availableAddOns: [{
        addOn: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'AddOn'
        },
        additionalPrice: { type: Number, default: 0 }
    }],
    available: { type: Boolean, default: true },
    imageUrl: { type: String, trim: true },
    preparationTime: { type: Number, default: 10 },
    ingredients: [String],
    allergens: [String],
    calories: Number,
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    minCurries: Number,
    maxCurries: Number,
    minAddOns: Number,
    maxAddOns: Number,
});

module.exports = mongoose.model('Product', productSchema)