const express = require('express');
const CustomerService = require('../services/CustomerService');
const router = express.Router();

router.get('/:phone', async (req, res, next) => {
    try {
        const customer = await CustomerService.getCustomerByPhone(req.params.phone);
        res.json(customer);
    } catch (error) {
        next(error);
    }
});

module.exports = router;