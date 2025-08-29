const express = require('express');
const MonitorService = require('../services/MonitorService');
const router = express.Router();

router.get('/', async (req, res, next) => {
    try {
        const monitors = await MonitorService.getAllMonitors();
        res.json(monitors);
    } catch (error) {
        next(error);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const monitor = await MonitorService.createMonitor(req.body);
        req.io.emit('monitorUpdate', { type: 'created', monitor });
        res.json({ success: true, monitor });
    } catch (error) {
        next(error);
    }
});

router.put('/:id/heartbeat', async (req, res, next) => {
    try {
        const monitor = await MonitorService.updateHeartbeat(req.params.id);
        res.json({ success: true, monitor });
    } catch (error) {
        next(error);
    }
});

router.delete('/:id', async (req, res, next) => {
    try {
        const monitor = await MonitorService.deleteMonitor(req.params.id);

        if (!monitor) {
            return res.status(404).json({ error: 'Monitor not found' });
        }

        req.io.emit('monitorUpdate', { type: 'deleted', monitorId: req.params.id });
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
});

module.exports = router;