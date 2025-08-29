const express = require('express');
const ProductService = require('../services/ProductService');
const router = express.Router();
const Product = require('../models/Product');

router.get('/', async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const result = await ProductService.getProducts(req.query, page, limit);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

router.get('/all-available', async (req, res, next) => {
    try {
        const products = await Product.find({ available: true })
            .sort({ category: 1, name: 1 });

        res.json(products);
    } catch (error) {
        next(error);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const product = await ProductService.createProduct(req.body);
        req.io.emit('productUpdate', { type: 'created', product });
        res.json({ success: true, product });
    } catch (error) {
        next(error);
    }
});

router.put('/:id', async (req, res, next) => {
    try {
        const product = await ProductService.updateProduct(req.params.id, req.body);

        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        req.io.emit('productUpdate', { type: 'updated', product });
        res.json({ success: true, product });
    } catch (error) {
        next(error);
    }
});

router.delete('/:id', async (req, res, next) => {
    try {
        const product = await ProductService.deleteProduct(req.params.id);

        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        req.io.emit('productUpdate', { type: 'deleted', productId: req.params.id });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

module.exports = router;