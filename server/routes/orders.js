const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const Joi = require('joi');
const rateLimit = require('express-rate-limit');
const { logEvent } = require('../utils/auditLogger');
const verifyAdmin = require('../middleware/verifyAdmin');

// Rate limiter: maximum 5 orders per hour per IP
const orderLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: 'Too many orders created from this IP, please try again after an hour'
});

// Joi validation schema
const orderSchema = Joi.object({
    customerName: Joi.string().min(2).max(50).required(),

    phone: Joi.string().pattern(/^(?:\+213|0)[567]\d{8}$/).required().messages({
        'string.pattern.base': 'Please provide a valid Algerian phone number (+213 or 0 followed by 5, 6, or 7 and 8 digits)'
    }),
    address: Joi.string().min(5).max(200).required(),
    items: Joi.array().items(
        Joi.object({
            product: Joi.string().hex().length(24).required(), // MongoDB ObjectId
            quantity: Joi.number().integer().min(1).max(50).default(1)
        })
    ).min(1).max(30).required(),
    totalAmount: Joi.number().min(0).optional() // Ignored server-side; recomputed from DB
});

// POST /api/orders - Create a new order (Server recalculates totalAmount from DB)
router.post('/', orderLimiter, async (req, res) => {
    try {
        const { error, value } = orderSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        // Fetch authoritative product prices from MongoDB
        const productIds = value.items.map((item) => item.product);
        const dbProducts = await Product.find({ _id: { $in: productIds } }).lean();
        const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

        let serverTotal = 0;
        const verifiedItems = [];

        for (const item of value.items) {
            const dbProduct = productMap.get(String(item.product));
            if (!dbProduct) {
                return res.status(400).json({ message: 'One or more products no longer exist.' });
            }
            if (!dbProduct.inStock) {
                return res.status(400).json({ message: `"${dbProduct.name}" is currently out of stock.` });
            }
            serverTotal += Number(dbProduct.price) * item.quantity;
            verifiedItems.push({ product: dbProduct._id, quantity: item.quantity });
        }

        const newOrder = new Order({
            customerName: value.customerName,
            phone: value.phone,
            address: value.address,
            items: verifiedItems,
            totalAmount: Number(serverTotal.toFixed(2))
        });
        const savedOrder = await newOrder.save();

        logEvent({
            req,
            action: 'ORDER_CREATED',
            category: 'order',
            actor: value.customerName || 'customer',
            targetId: savedOrder._id,
            details: `Verified Total: ${savedOrder.totalAmount} DZD (${verifiedItems.length} item(s))`
        });

        res.status(201).json(savedOrder);
    } catch (err) {
        console.error('Error creating order:', err);
        res.status(500).json({ message: 'Server error while creating order' });
    }
});

// Rate limiter for tracking lookups
const trackLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 25,
    message: 'Too many lookup requests, please try again shortly'
});

// GET /api/orders/track?phone=... - Public guest lookup by phone (returns status summary only)
router.get('/track', trackLimiter, async (req, res) => {
    try {
        const rawPhone = String(req.query.phone || '').trim();
        const digits = rawPhone.replace(/\D/g, '');
        if (!/^\d{8,15}$/.test(digits)) {
            return res.status(400).json({ message: 'Please provide a valid phone number' });
        }
        const suffix = digits.slice(-9);
        const orders = await Order.find({ phone: { $regex: `${suffix}$` } })
            .populate('items.product', 'name image price')
            .sort({ createdAt: -1 })
            .limit(10)
            .select('_id status totalAmount items createdAt');
        res.json(orders);
    } catch (err) {
        console.error('Error tracking orders:', err);
        res.status(500).json({ message: 'Server error while tracking orders' });
    }
});

// GET /api/orders - Get all orders (Admin only)
router.get('/', verifyAdmin, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('items.product', 'name image price')
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        console.error('Error fetching orders:', err);
        res.status(500).json({ message: 'Server error fetching orders' });
    }
});

// PUT /api/orders/:id/status - Update order status (Admin only)
router.put('/:id/status', verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        if (!['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        logEvent({
            req,
            action: 'ORDER_STATUS_UPDATED',
            category: 'order',
            actor: req.user?.username || 'admin',
            targetId: order._id,
            details: `Status changed to ${status}`
        });

        res.json(order);
    } catch (err) {
        console.error('Error updating order status:', err);
        res.status(500).json({ message: 'Server error updating order' });
    }
});

module.exports = router;
