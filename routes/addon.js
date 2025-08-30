const express = require('express');
const router = express.Router();
const addOnService = require('../services/AddOnService');
const AddOn = require("../models/AddOn");

router.get('/', async (req, res) => {
    try {
        const filters = req.query;
        const pagination = {
            page: req.query.page,
            limit: req.query.limit
        };

        // Remove pagination params from filters
        delete filters.page;
        delete filters.limit;

        const result = await addOnService.getAllAddOns(filters, pagination);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/available', async (req, res, next) => {
    try {
        const products = await AddOn.find()
            .sort({ category: 1, name: 1 });

        res.json(products);
    } catch (error) {
        next(error);
    }
});

router.get('/:id', async (req, res) => {
    try {
        const addOn = await addOnService.getAddOnById(req.params.id);
        res.json(addOn);
    } catch (error) {
        res.status(404).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    try {
        const addOn = await addOnService.createAddOn(req.body);
        res.status(201).json(addOn);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const addOn = await addOnService.updateAddOn(req.params.id, req.body);
        res.json(addOn);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const result = await addOnService.deleteAddOn(req.params.id);
        res.json(result);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;