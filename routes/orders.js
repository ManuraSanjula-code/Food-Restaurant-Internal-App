const express = require('express');
const OrderService = require('../services/OrderService');
const router = express.Router();
const Product = require('../models/Product');
const Curry = require('../models/Curry');
const AddOn = require('../models/AddOn');

router.get('/', async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const validLimit = Math.min(Math.max(limit, 5), 100);

        const result = await OrderService.getActiveOrders(page, validLimit);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

router.get('/latest', async (req, res, next) => {
    try {
        const orders = await OrderService.getLatestOrders(req.query.since);
        res.json(orders);
    } catch (error) {
        next(error);
    }
});

router.get('/all', async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const status = req.query.status || 'all';

        // Validate pagination parameters
        const validPage = Math.max(page, 1);
        const validLimit = Math.min(Math.max(limit, 5), 100);

        let result;
        if (status === 'all') {
            result = await OrderService.getAllOrders(validPage, validLimit);
        } else {
            result = await OrderService.getOrdersByStatus(status, validPage, validLimit);
        }

        // Redirect to last valid page if requested page is too high
        if (validPage > result.pagination.totalPages && result.pagination.totalPages > 0) {
            return res.redirect(`?page=${result.pagination.totalPages}&status=${status}&limit=${validLimit}`);
        }

        res.render('orders/all', {
            title: 'All Orders',
            orders: result.orders,
            pagination: {
                ...result.pagination,
                limit: validLimit
            },
            currentStatus: status,
            statuses: ['all', 'pending', 'preparing', 'ready', 'completed', 'cancelled']
        });
    } catch (error) {
        next(error);
    }
});

router.get('/:orderId', async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const order = await OrderService.getOrderById(orderId);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        res.json(order);
    } catch (error) {
        next(error);
    }
});

router.get('/edit/:orderId', async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const order = await OrderService.getOrderById(orderId);

        if (!order) {
            return res.status(404).render('error', { message: 'Order not found' });
        }

        const products = await Product.find({ available: true });
        const curries = await Curry.find();
        const addons = await AddOn.find();

        res.render('orders/edit', {
            title: 'Edit Order',
            order,
            products,
            curries,
            addons
        });
    } catch (error) {
        next(error);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const order = await OrderService.createOrder(req.body);

        req.io.emit('newOrder', order);
        req.io.emit('orderUpdate', {
            orderId: order.orderId,
            status: 'pending',
            order,
            type: 'new'
        });

        res.json({
            success: true,
            orderId: order.orderId,
            order,
            message: `Order ${order.orderId} created successfully`,
            estimatedTime: order.estimatedPrepTime
        });
    } catch (error) {
        next(error);
    }
});

router.put('/:orderId/status', async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const { status, completedBy } = req.body;

        const order = await OrderService.updateOrderStatus(orderId, status, completedBy);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        req.io.emit('orderUpdate', { orderId, status, order });
        res.json({ success: true, order });
    } catch (error) {
        next(error);
    }
});

router.put('/:orderId', async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const { editedBy, ...updateData } = req.body;

        const order = await OrderService.updateOrder(orderId, updateData, editedBy);

        if (!order) {
            return res.status(404).json({
                success: false,
                error: 'Order not found'
            });
        }

        req.io.emit('orderUpdate', { orderId, order, type: 'edited' });

        res.json({
            success: true,
            order,
            message: `Order ${orderId} updated successfully`
        });
    } catch (error) {
        console.error('Error updating order:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Internal server error'
        });
    }
});

router.post('/:orderId/complaint', async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const { complaint } = req.body;

        const order = await OrderService.addComplaint(orderId, complaint);
        req.io.emit('orderUpdate', { orderId, order, type: 'complaint' });

        res.json({ success: true, order });
    } catch (error) {
        next(error);
    }
});

router.post('/:orderId/note', async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const { note, addedBy } = req.body;

        const order = await OrderService.addNote(orderId, note, addedBy);
        req.io.emit('orderUpdate', { orderId, order, type: 'note_added' });

        res.json({ success: true, order });
    } catch (error) {
        next(error);
    }
});

router.post('/bulk/status-update', async (req, res, next) => {
    try {
        const { orderIds, newStatus, updatedBy } = req.body;

        if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
            return res.status(400).json({ error: 'Order IDs are required' });
        }

        const results = await OrderService.bulkUpdateStatus(orderIds, newStatus, updatedBy);

        results.forEach(order => {
            req.io.emit('orderUpdate', {
                orderId: order.orderId,
                status: newStatus,
                order,
                type: 'bulk_update'
            });
        });

        res.json({
            success: true,
            updatedCount: results.length,
            message: `${results.length} orders updated successfully`
        });
    } catch (error) {
        next(error);
    }
});

router.get('/analytics/pagination', async (req, res, next) => {
    try {
        const analytics = await OrderService.getPaginationAnalytics();
        res.json(analytics);
    } catch (error) {
        next(error);
    }
});

module.exports = router;