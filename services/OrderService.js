// OrderService.js - Add these imports at the top
const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
// ADD THESE TWO MISSING IMPORTS:
const Curry = require('../models/Curry');
const AddOn = require('../models/AddOn');

class OrderService {
    static generateOrderId() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }

    static calculateEstimatedTime(items) {
        const baseTime = 5;
        const itemTime = items.reduce((total, item) => {
            return total + (item.preparationTime || 10) * item.quantity;
        }, 0);
        return Math.max(baseTime + itemTime, 10);
    }

    static async checkFrequentCustomer(phone, name) {
        if (!phone) return false;

        const customer = await Customer.findOne({
            $or: [{ phone }, { name: name.trim() }]
        });

        if (!customer) return false;

        const today = new Date();
        const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));

        const monthlyOrders = await Order.countDocuments({
            customerPhone: phone,
            orderTime: { $gte: thirtyDaysAgo }
        });

        const dailyOrders = await Order.countDocuments({
            customerPhone: phone,
            orderTime: {
                $gte: new Date(today.getFullYear(), today.getMonth(), today.getDate())
            }
        });

        return monthlyOrders >= 15 || dailyOrders >= 3;
    }

    // UPDATED createOrder method to handle customizations
    static async createOrder(orderData) {
        const { customerName, customerPhone, customerEmail, items, priority, orderType, tableNumber, paymentMethod } = orderData;

        const orderId = this.generateOrderId();
        let totalAmount = 0;
        const orderItems = [];

        for (let item of items) {
            const product = await Product.findById(item.productId);
            if (!product) {
                throw new Error(`Product not found: ${item.productId}`);
            }

            if (!product.available) {
                throw new Error(`Product ${product.name} is not available`);
            }

            // Start with base product price
            let itemPrice = product.price;
            const processedCustomizations = [];

            // Process customizations if they exist
            if (item.customizations && item.customizations.length > 0) {
                const curryCount = item.customizations.filter(c => c.type === 'curry').length;
                const addonCount = item.customizations.filter(c => c.type === 'addon').length;

                // Validate curry limits
                if (product.minCurries && curryCount < product.minCurries) {
                    throw new Error(`${product.name} requires at least ${product.minCurries} curry/curries`);
                }
                if (product.maxCurries && curryCount > product.maxCurries) {
                    throw new Error(`${product.name} allows maximum ${product.maxCurries} curry/curries`);
                }

                // Validate add-on limits
                if (product.minAddOns && addonCount < product.minAddOns) {
                    throw new Error(`${product.name} requires at least ${product.minAddOns} add-on(s)`);
                }
                if (product.maxAddOns && addonCount > product.maxAddOns) {
                    throw new Error(`${product.name} allows maximum ${product.maxAddOns} add-on(s)`);
                }

                // Process each customization
                for (const customization of item.customizations) {
                    let customizationData;

                    if (customization.type === 'curry') {
                        customizationData = await Curry.findById(customization.id);
                        if (!customizationData) {
                            throw new Error(`Curry not found: ${customization.id}`);
                        }
                        if (customizationData.available === false) {
                            throw new Error(`Curry ${customizationData.name} is not available`);
                        }
                        itemPrice += customizationData.basePrice;
                    } else if (customization.type === 'addon') {
                        customizationData = await AddOn.findById(customization.id);
                        if (!customizationData) {
                            throw new Error(`Add-on not found: ${customization.id}`);
                        }
                        if (customizationData.available === false) {
                            throw new Error(`Add-on ${customizationData.name} is not available`);
                        }
                        itemPrice += customizationData.basePrice;
                    }

                    processedCustomizations.push({
                        type: customization.type,
                        id: customization.id,
                        name: customizationData.name,
                        price: customizationData.basePrice
                    });
                }
            }

            const itemTotal = itemPrice * item.quantity;
            totalAmount += itemTotal;

            orderItems.push({
                productId: product._id,
                name: product.name,
                category: product.category,
                quantity: item.quantity,
                unitPrice: itemPrice, // This now includes customization prices
                totalPrice: itemTotal,
                customizations: processedCustomizations, // Now stores detailed objects
                notes: item.notes || ''
            });
        }

        const tax = totalAmount * 0.1;
        const finalAmount = totalAmount + tax;
        const isFrequent = await this.checkFrequentCustomer(customerPhone, customerName);
        const estimatedPrepTime = this.calculateEstimatedTime(orderItems);

        const order = new Order({
            orderId,
            customerName: customerName.trim(),
            customerPhone: customerPhone?.trim(),
            customerEmail: customerEmail?.trim(),
            items: orderItems,
            totalAmount,
            tax,
            finalAmount,
            priority: priority || 'normal',
            orderType: orderType || 'takeaway',
            tableNumber,
            paymentMethod: paymentMethod || 'cash',
            isFrequentCustomer: isFrequent,
            estimatedPrepTime
        });

        await order.save();

        if (customerPhone) {
            await Customer.findOneAndUpdate(
                { phone: customerPhone.trim() },
                {
                    $inc: {
                        totalOrders: 1,
                        monthlyOrders: 1,
                        dailyOrders: 1,
                        totalSpent: finalAmount
                    },
                    $set: {
                        name: customerName.trim(),
                        email: customerEmail?.trim(),
                        lastOrderDate: new Date(),
                        isFrequent
                    }
                },
                { upsert: true, new: true }
            );
        }

        return await Order.findOne({ orderId })
            .populate('items.productId', 'name category preparationTime');
    }

    // Keep all your other existing methods unchanged...
    static createPaginationObject(page, limit, totalOrders) {
        const totalPages = Math.ceil(totalOrders / limit);
        const currentPage = Math.min(page, totalPages || 1);

        return {
            currentPage,
            totalPages: totalPages || 0,
            totalOrders,
            limit,
            hasNext: currentPage < totalPages,
            hasPrev: currentPage > 1,
            startIndex: ((currentPage - 1) * limit) + 1,
            endIndex: Math.min(currentPage * limit, totalOrders),
            nextPage: currentPage < totalPages ? currentPage + 1 : null,
            prevPage: currentPage > 1 ? currentPage - 1 : null,
            firstPage: 1,
            lastPage: totalPages || 1
        };
    }

    static async getAllOrders(page = 1, limit = 20) {
        const skip = (page - 1) * limit;

        try {
            const totalOrders = await Order.countDocuments({});
            const pagination = this.createPaginationObject(page, limit, totalOrders);

            const orders = await Order.find({})
                .populate('items.productId', 'name category preparationTime')
                .sort({ orderTime: -1 })
                .skip(skip)
                .limit(limit);

            return {
                orders,
                pagination
            };
        } catch (error) {
            throw new Error(`Error fetching orders: ${error.message}`);
        }
    }

    static async getOrdersByStatus(status, page = 1, limit = 20) {
        const skip = (page - 1) * limit;

        try {
            const totalOrders = await Order.countDocuments({ status });
            const pagination = this.createPaginationObject(page, limit, totalOrders);

            const orders = await Order.find({ status })
                .populate('items.productId', 'name category preparationTime')
                .sort({ orderTime: -1 })
                .skip(skip)
                .limit(limit);

            return {
                orders,
                pagination
            };
        } catch (error) {
            throw new Error(`Error fetching orders by status: ${error.message}`);
        }
    }

    static async getOrderById(orderId) {
        return await Order.findOne({ orderId })
            .populate('items.productId', 'name category preparationTime price');
    }

    static async getActiveOrders(page = 1, limit = 10) {
        const skip = (page - 1) * limit;

        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            const totalOrders = await Order.countDocuments({
                status: { $in: ['pending', 'preparing', 'ready'] },
                orderTime: { $gte: today, $lt: tomorrow }
            });

            const pagination = this.createPaginationObject(page, limit, totalOrders);

            const orders = await Order.find({
                status: { $in: ['pending', 'preparing', 'ready'] },
                orderTime: { $gte: today, $lt: tomorrow }
            })
                .populate('items.productId', 'name category preparationTime')
                .sort({
                    priority: -1,
                    orderTime: -1
                })
                .skip(skip)
                .limit(limit);

            return {
                orders,
                pagination
            };
        } catch (error) {
            throw new Error(`Error fetching active orders: ${error.message}`);
        }
    }

    static async getLatestOrders(since) {
        const sinceDate = since ? new Date(since) : new Date(Date.now() - 5 * 60 * 1000);

        return await Order.find({
            status: { $in: ['pending', 'preparing', 'ready'] },
            orderTime: { $gte: sinceDate }
        })
            .populate('items.productId', 'name category preparationTime')
            .sort({ orderTime: -1 });
    }

    static async updateOrderStatus(orderId, status, completedBy) {
        const updateData = { status };

        if (status === 'preparing' && !await Order.findOne({ orderId, prepStartTime: { $exists: true } })) {
            updateData.prepStartTime = new Date();
        }

        if (status === 'completed' || status === 'ready') {
            const order = await Order.findOne({ orderId });
            if (order && order.prepStartTime) {
                updateData.actualPrepTime = Math.round((new Date() - order.prepStartTime) / 1000 / 60);
            }
            updateData.completedTime = new Date();
        }

        if (completedBy) {
            updateData.assignedTo = completedBy;
        }

        return await Order.findOneAndUpdate(
            { orderId },
            updateData,
            { new: true }
        ).populate('items.productId', 'name category');
    }

    // UPDATED updateOrder method to handle customizations
    static async updateOrder(orderId, updateData, editedBy) {
        const currentOrder = await Order.findOne({ orderId });
        if (!currentOrder) {
            throw new Error('Order not found');
        }

        const updateFields = {};

        if (editedBy) {
            updateFields.$push = {
                editHistory: {
                    editedBy: editedBy,
                    changes: 'Order details updated',
                    editTime: new Date(),
                    previousData: {
                        items: currentOrder.items,
                        customerName: currentOrder.customerName,
                        customerPhone: currentOrder.customerPhone,
                        totalAmount: currentOrder.totalAmount,
                        status: currentOrder.status,
                        priority: currentOrder.priority
                    }
                }
            };
        }

        if (updateData.items && Array.isArray(updateData.items)) {
            let totalAmount = 0;
            const orderItems = [];

            for (let item of updateData.items) {
                const product = await Product.findById(item.productId);
                if (!product) {
                    throw new Error(`Product not found: ${item.productId}`);
                }

                // Start with base product price
                let itemPrice = product.price;
                const processedCustomizations = [];

                // Process customizations if they exist
                if (item.customizations && item.customizations.length > 0) {
                    for (const customization of item.customizations) {
                        let customizationData;

                        if (customization.type === 'curry') {
                            customizationData = await Curry.findById(customization.id);
                            if (customizationData) {
                                itemPrice += customizationData.basePrice;
                                processedCustomizations.push({
                                    type: customization.type,
                                    id: customization.id,
                                    name: customizationData.name,
                                    price: customizationData.basePrice
                                });
                            }
                        } else if (customization.type === 'addon') {
                            customizationData = await AddOn.findById(customization.id);
                            if (customizationData) {
                                itemPrice += customizationData.basePrice;
                                processedCustomizations.push({
                                    type: customization.type,
                                    id: customization.id,
                                    name: customizationData.name,
                                    price: customizationData.basePrice
                                });
                            }
                        }
                    }
                }

                const itemTotal = itemPrice * item.quantity;
                totalAmount += itemTotal;

                orderItems.push({
                    productId: product._id,
                    name: product.name,
                    category: product.category,
                    quantity: item.quantity,
                    unitPrice: itemPrice,
                    totalPrice: itemTotal,
                    customizations: processedCustomizations,
                    notes: item.notes || ''
                });
            }

            const tax = totalAmount * 0.1;
            const finalAmount = totalAmount + tax;

            updateFields.items = orderItems;
            updateFields.totalAmount = totalAmount;
            updateFields.tax = tax;
            updateFields.finalAmount = finalAmount;
            updateFields.estimatedPrepTime = this.calculateEstimatedTime(orderItems);
        }

        if (updateData.customerName) updateFields.customerName = updateData.customerName.trim();
        if (updateData.customerPhone) updateFields.customerPhone = updateData.customerPhone.trim();
        if (updateData.customerEmail) updateFields.customerEmail = updateData.customerEmail.trim();
        if (updateData.orderType) updateFields.orderType = updateData.orderType;
        if (updateData.status) updateFields.status = updateData.status;
        if (updateData.priority) updateFields.priority = updateData.priority;
        if (updateData.paymentMethod) updateFields.paymentMethod = updateData.paymentMethod;
        if (updateData.tableNumber) updateFields.tableNumber = updateData.tableNumber;

        if (updateData.orderNote && updateData.noteAddedBy) {
            if (!updateFields.$push) updateFields.$push = {};
            updateFields.$push.notes = {
                note: updateData.orderNote.trim(),
                addedBy: updateData.noteAddedBy.trim(),
                addedAt: new Date()
            };
        }

        return await Order.findOneAndUpdate(
            { orderId },
            updateFields,
            { new: true }
        ).populate('items.productId', 'name category preparationTime');
    }

    // Keep all your other existing methods (addComplaint, addNote, etc.)...
    static async addComplaint(orderId, complaint) {
        const order = await Order.findOneAndUpdate(
            { orderId },
            {
                $push: {
                    complaints: {
                        complaint,
                        date: new Date(),
                        resolved: false
                    }
                }
            },
            { new: true }
        );

        if (!order) {
            throw new Error('Order not found');
        }

        if (order.customerPhone) {
            await Customer.findOneAndUpdate(
                { phone: order.customerPhone },
                {
                    $push: {
                        complaints: {
                            complaint,
                            orderId,
                            date: new Date(),
                            resolved: false
                        }
                    }
                }
            );
        }

        return order;
    }

    static async addNote(orderId, note, addedBy) {
        if (!note || !note.trim()) {
            throw new Error('Note content is required');
        }

        return await Order.findOneAndUpdate(
            { orderId },
            {
                $push: {
                    notes: {
                        note: note.trim(),
                        addedBy: addedBy || 'Staff',
                        addedAt: new Date()
                    }
                }
            },
            { new: true }
        ).populate('items.productId', 'name category');
    }

    static async bulkUpdateStatus(orderIds, newStatus, updatedBy) {
        const validStatuses = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];
        if (!validStatuses.includes(newStatus)) {
            throw new Error('Invalid status provided');
        }

        const updateData = {
            status: newStatus,
            ...(updatedBy && { assignedTo: updatedBy })
        };

        if (newStatus === 'preparing') {
            updateData.prepStartTime = new Date();
        }

        if (newStatus === 'completed' || newStatus === 'ready') {
            updateData.completedTime = new Date();
        }

        const result = await Order.updateMany(
            { orderId: { $in: orderIds } },
            updateData
        );

        return await Order.find({ orderId: { $in: orderIds } })
            .populate('items.productId', 'name category');
    }

    static async getOrdersWithAdvancedFilters(filters = {}, page = 1, limit = 20) {
        const skip = (page - 1) * limit;
        const query = {};

        // Build query based on filters
        if (filters.status && filters.status !== 'all') {
            query.status = filters.status;
        }

        if (filters.orderType && filters.orderType !== 'all') {
            query.orderType = filters.orderType;
        }

        if (filters.priority && filters.priority !== 'all') {
            query.priority = filters.priority;
        }

        if (filters.dateFrom || filters.dateTo) {
            query.orderTime = {};
            if (filters.dateFrom) {
                query.orderTime.$gte = new Date(filters.dateFrom);
            }
            if (filters.dateTo) {
                const endDate = new Date(filters.dateTo);
                endDate.setHours(23, 59, 59, 999);
                query.orderTime.$lte = endDate;
            }
        }

        if (filters.customerPhone) {
            query.customerPhone = { $regex: filters.customerPhone, $options: 'i' };
        }

        if (filters.customerName) {
            query.customerName = { $regex: filters.customerName, $options: 'i' };
        }

        if (filters.minAmount || filters.maxAmount) {
            query.finalAmount = {};
            if (filters.minAmount) {
                query.finalAmount.$gte = parseFloat(filters.minAmount);
            }
            if (filters.maxAmount) {
                query.finalAmount.$lte = parseFloat(filters.maxAmount);
            }
        }

        if (filters.isFrequentCustomer !== undefined) {
            query.isFrequentCustomer = filters.isFrequentCustomer;
        }

        try {
            const totalOrders = await Order.countDocuments(query);
            const pagination = this.createPaginationObject(page, limit, totalOrders);

            let sortOptions = { orderTime: -1 };
            if (filters.sortBy) {
                sortOptions = {};
                sortOptions[filters.sortBy] = filters.sortOrder === 'asc' ? 1 : -1;
            }

            const orders = await Order.find(query)
                .populate('items.productId', 'name category preparationTime')
                .sort(sortOptions)
                .skip(skip)
                .limit(limit);

            return {
                orders,
                pagination,
                filters
            };
        } catch (error) {
            throw new Error(`Error fetching filtered orders: ${error.message}`);
        }
    }

    static async getPaginationAnalytics() {
        try {
            const totalOrders = await Order.countDocuments({});
            const statusCounts = await Order.aggregate([
                {
                    $group: {
                        _id: '$status',
                        count: { $sum: 1 }
                    }
                }
            ]);

            const orderTypeCounts = await Order.aggregate([
                {
                    $group: {
                        _id: '$orderType',
                        count: { $sum: 1 }
                    }
                }
            ]);

            const dailyOrders = await Order.aggregate([
                {
                    $match: {
                        orderTime: {
                            $gte: new Date(new Date().setHours(0, 0, 0, 0))
                        }
                    }
                },
                {
                    $group: {
                        _id: null,
                        count: { $sum: 1 },
                        totalAmount: { $sum: '$finalAmount' }
                    }
                }
            ]);

            return {
                totalOrders,
                statusDistribution: statusCounts,
                orderTypeDistribution: orderTypeCounts,
                todayStats: dailyOrders[0] || { count: 0, totalAmount: 0 }
            };
        } catch (error) {
            throw new Error(`Error fetching analytics: ${error.message}`);
        }
    }

    static async searchOrders(searchTerm, page = 1, limit = 20) {
        const skip = (page - 1) * limit;

        const searchRegex = new RegExp(searchTerm, 'i');
        const query = {
            $or: [
                { orderId: searchRegex },
                { customerName: searchRegex },
                { customerPhone: searchRegex },
                { customerEmail: searchRegex },
                { 'items.name': searchRegex }
            ]
        };

        try {
            const totalOrders = await Order.countDocuments(query);
            const pagination = this.createPaginationObject(page, limit, totalOrders);

            const orders = await Order.find(query)
                .populate('items.productId', 'name category preparationTime')
                .sort({ orderTime: -1 })
                .skip(skip)
                .limit(limit);

            return {
                orders,
                pagination,
                searchTerm
            };
        } catch (error) {
            throw new Error(`Error searching orders: ${error.message}`);
        }
    }

    static async getOrdersByDateRange(startDate, endDate, page = 1, limit = 20) {
        const skip = (page - 1) * limit;

        const query = {
            orderTime: {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        };

        try {
            const totalOrders = await Order.countDocuments(query);
            const pagination = this.createPaginationObject(page, limit, totalOrders);

            const orders = await Order.find(query)
                .populate('items.productId', 'name category preparationTime')
                .sort({ orderTime: -1 })
                .skip(skip)
                .limit(limit);

            const stats = await Order.aggregate([
                { $match: query },
                {
                    $group: {
                        _id: null,
                        totalAmount: { $sum: '$finalAmount' },
                        averageAmount: { $avg: '$finalAmount' },
                        count: { $sum: 1 }
                    }
                }
            ]);

            return {
                orders,
                pagination,
                dateRange: { startDate, endDate },
                statistics: stats[0] || { totalAmount: 0, averageAmount: 0, count: 0 }
            };
        } catch (error) {
            throw new Error(`Error fetching orders by date range: ${error.message}`);
        }
    }
}

module.exports = OrderService;