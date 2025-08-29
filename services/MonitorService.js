const Monitor = require('../models/Monitor');
const express = require("express");

class MonitorService {
    static async getAllMonitors() {
        return await Monitor.find().sort({ monitorId: 1 });
    }

    static async getActiveMonitors() {
        return await Monitor.find({ isActive: true }).sort({ monitorId: 1 });
    }

    static async createOrUpdateMonitor(monitorId, data) {
        return await Monitor.findOneAndUpdate(
            { monitorId },
            {
                monitorId,
                name: data.name || `Customer Monitor ${monitorId}`,
                location: data.location,
                lastHeartbeat: new Date(),
                isActive: true
            },
            { upsert: true, new: true }
        );
    }

    static async createMonitor(monitorData) {
        const { monitorId, name, location } = monitorData;

        const monitor = new Monitor({
            monitorId,
            name: name || `Monitor ${monitorId}`,
            location,
            isActive: true,
            lastHeartbeat: new Date()
        });

        return await monitor.save();
    }

    static async updateHeartbeat(monitorId) {
        return await Monitor.findOneAndUpdate(
            { monitorId },
            { lastHeartbeat: new Date(), isActive: true },
            { new: true }
        );
    }

    static async deleteMonitor(monitorId) {
        return await Monitor.findOneAndDelete({ monitorId });
    }

    static async deactivateInactiveMonitors() {
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        await Monitor.updateMany(
            { lastHeartbeat: { $lt: fiveMinutesAgo } },
            { isActive: false }
        );
    }
}

module.exports = MonitorService;