const express = require('express');
const router = express.Router();
const productService = require('../services/ProductService');
const Product = require('../models/Product');


router.get('/', async (req, res) => {
    try {
        const filters = req.query;
        const pagination = {
            page: req.query.page,
            limit: req.query.limit
        };

        delete filters.page;
        delete filters.limit;

        const result = await productService.getAllProducts(filters, pagination);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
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

router.get('/:id', async (req, res) => {
    try {
        const product = await productService.getProductById(req.params.id);
        res.json(product);
    } catch (error) {
        res.status(404).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    try {
        const product = await productService.createProduct(req.body);
        res.status(201).json(product);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const product = await productService.updateProduct(req.params.id, req.body);
        res.json(product);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const result = await productService.deleteProduct(req.params.id);
        res.json(result);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.post('/:productId/curries/:curryId', async (req, res) => {
    try {
        const { additionalPrice } = req.body;
        const product = await productService.addCurryToProduct(
            req.params.productId,
            req.params.curryId,
            additionalPrice
        );
        res.json(product);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.post('/:productId/addons/:addOnId', async (req, res) => {
    try {
        const { additionalPrice } = req.body;
        const product = await productService.addAddOnToProduct(
            req.params.productId,
            req.params.addOnId,
            additionalPrice
        );
        res.json(product);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;