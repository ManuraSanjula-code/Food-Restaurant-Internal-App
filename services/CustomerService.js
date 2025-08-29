const Customer = require('../models/Customer');

class CustomerService {
    static async getCustomerByPhone(phone) {
        return await Customer.findOne({ phone }) || {};
    }

    static async resetDailyOrders() {
        const today = new Date();
        const yesterday = new Date(today.getTime() - (24 * 60 * 60 * 1000));

        await Customer.updateMany(
            { lastOrderDate: { $lt: yesterday } },
            { $set: { dailyOrders: 0 } }
        );
    }
}

module.exports = CustomerService;