const express = require('express');
const Product = require('../models/Product');
const MonitorService = require('../services/MonitorService');
const router = express.Router();

router.get('/', async (req, res, next) => {
    try {
        const activeMonitors = await MonitorService.getActiveMonitors();
        res.render('index', {
            title: 'Restaurant Ordering System',
            monitors: activeMonitors
        });
    } catch (error) {
        next(error);
    }
});

router.get('/front-desk', async (req, res, next) => {
    try {
        const products = await Product.find({ available: true }).sort({ category: 1, name: 1 });
        res.render('front-desk', {
            title: 'Front Desk - Order Management',
            products: products
        });
    } catch (error) {
        next(error);
    }
});

router.get('/kitchen', (req, res) => {
    res.render('kitchen', { title: 'Kitchen Display System' });
});

router.get('/products', async (req, res, next) => {
    try {
        const products = await Product.find().sort({ category: 1, name: 1 });
        res.render('products', {
            title: 'Product Management',
            products: products
        });
    } catch (error) {
        next(error);
    }
});

router.get('/monitor/:id', async (req, res, next) => {
    try {
        const monitorId = req.params.id;
        await MonitorService.createOrUpdateMonitor(monitorId, {
            name: `Customer Monitor ${monitorId}`
        });

        res.render('customer-monitor', {
            title: `Customer Monitor ${monitorId}`,
            monitorId: monitorId
        });
    } catch (error) {
        next(error);
    }
});

router.get('/monitors', async (req, res, next) => {
    try {
        const monitors = await MonitorService.getAllMonitors();
        res.render('monitors', {
            title: 'Monitor Management',
            monitors: monitors
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;