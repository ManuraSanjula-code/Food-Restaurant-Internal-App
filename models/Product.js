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
    available: { type: Boolean, default: true },
    imageUrl: { type: String, trim: true },
    preparationTime: { type: Number, default: 10 },
    ingredients: [String],
    allergens: [String],
    calories: Number,
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', productSchema)