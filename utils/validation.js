const { body, param, query } = require('express-validator');
const { PRODUCT_CATEGORIES, ORDER_STATUS, ORDER_PRIORITY, PAYMENT_METHOD, ORDER_TYPE } = require('../config/constants');

const orderValidation = {
    createOrder: [
        body('customerName')
            .trim()
            .notEmpty()
            .withMessage('Customer name is required')
            .isLength({ min: 2, max: 100 })
            .withMessage('Customer name must be between 2 and 100 characters'),

        body('customerPhone')
            .optional()
            .trim()
            .isMobilePhone()
            .withMessage('Please provide a valid phone number'),

        body('customerEmail')
            .optional()
            .trim()
            .isEmail()
            .withMessage('Please provide a valid email address'),

        body('items')
            .isArray({ min: 1 })
            .withMessage('At least one item is required'),

        body('items.*.productId')
            .isMongoId()
            .withMessage('Invalid product ID'),

        body('items.*.quantity')
            .isInt({ min: 1 })
            .withMessage('Quantity must be at least 1'),

        body('priority')
            .optional()
            .isIn(Object.values(ORDER_PRIORITY))
            .withMessage('Invalid priority level'),

        body('orderType')
            .optional()
            .isIn(Object.values(ORDER_TYPE))
            .withMessage('Invalid order type'),

        body('paymentMethod')
            .optional()
            .isIn(Object.values(PAYMENT_METHOD))
            .withMessage('Invalid payment method'),

        body('tableNumber')
            .optional()
            .isInt({ min: 1 })
            .withMessage('Table number must be a positive integer')
    ],

    updateOrderStatus: [
        param('orderId')
            .notEmpty()
            .withMessage('Order ID is required'),

        body('status')
            .isIn(Object.values(ORDER_STATUS))
            .withMessage('Invalid order status')
    ]
};

const productValidation = {
    createProduct: [
        body('name')
            .trim()
            .notEmpty()
            .withMessage('Product name is required')
            .isLength({ min: 2, max: 100 })
            .withMessage('Product name must be between 2 and 100 characters'),

        body('price')
            .isFloat({ min: 0 })
            .withMessage('Price must be a positive number'),

        body('category')
            .isIn(PRODUCT_CATEGORIES)
            .withMessage('Invalid product category'),

        body('preparationTime')
            .optional()
            .isInt({ min: 1 })
            .withMessage('Preparation time must be a positive integer'),

        body('calories')
            .optional()
            .isInt({ min: 0 })
            .withMessage('Calories must be a non-negative integer')
    ]
};

const monitorValidation = {
    createMonitor: [
        body('monitorId')
            .trim()
            .notEmpty()
            .withMessage('Monitor ID is required')
            .isAlphanumeric()
            .withMessage('Monitor ID must be alphanumeric'),

        body('name')
            .optional()
            .trim()
            .isLength({ min: 2, max: 50 })
            .withMessage('Monitor name must be between 2 and 50 characters')
    ]
};

module.exports = {
    orderValidation,
    productValidation,
    monitorValidation
};