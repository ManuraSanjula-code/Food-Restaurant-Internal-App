module.exports = {
    ORDER_STATUS: {
        PENDING: 'pending',
        PREPARING: 'preparing',
        READY: 'ready',
        COMPLETED: 'completed',
        CANCELLED: 'cancelled'
    },

    ORDER_PRIORITY: {
        NORMAL: 'normal',
        IMMEDIATE: 'immediate',
        SCHEDULED: 'scheduled'
    },

    PAYMENT_METHOD: {
        CASH: 'cash',
        CARD: 'card',
        DIGITAL: 'digital',
        LOYALTY_POINTS: 'loyalty_points'
    },

    PAYMENT_STATUS: {
        PENDING: 'pending',
        PAID: 'paid',
        REFUNDED: 'refunded'
    },

    ORDER_TYPE: {
        DINE_IN: 'dine_in',
        TAKEAWAY: 'takeaway',
        DELIVERY: 'delivery'
    },

    PRODUCT_CATEGORIES: [
        'main',
        'drinks',
        'desserts',
        'sides',
        'appetizers',
        'combos'
    ],

    SPICE_LEVELS: [
        'mild',
        'medium',
        'hot',
        'extra_hot'
    ],

    TAX_RATE: 0.1,
    FREQUENT_CUSTOMER_THRESHOLD: {
        MONTHLY_ORDERS: 15,
        DAILY_ORDERS: 3
    },

    DEFAULT_PREP_TIME: 15,
    BASE_PREP_TIME: 5,
    MIN_PREP_TIME: 10,

    MONITOR_HEARTBEAT_TIMEOUT: 5 * 60 * 1000, // 5 minutes
    ORDER_FETCH_INTERVAL: 5 * 60 * 1000 // 5 minutes
};