const express = require('express');
const pool = require('../db');

const router = express.Router();
const VALID_STATUSES = new Set(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']);

function isValidUserId(userId) {
  return typeof userId === 'string' && userId.trim().length > 0;
}

function validateOrder(body) {
  if (!body || !isValidUserId(body.userId)) {
    return 'userId is required';
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return 'items must contain at least one item';
  }

  if (typeof body.totalAmount !== 'number' || !Number.isFinite(body.totalAmount) || body.totalAmount < 0) {
    return 'totalAmount must be a non-negative number';
  }

  for (const item of body.items) {
    if (!Number.isInteger(item.productId) || item.productId <= 0) {
      return 'each productId must be a positive integer';
    }
    if (typeof item.name !== 'string' || item.name.trim().length === 0) {
      return 'each item name is required';
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      return 'each quantity must be a positive integer';
    }
    if (typeof item.unitPrice !== 'number' || !Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
      return 'each unitPrice must be a non-negative number';
    }
  }

  const itemsTotal = body.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  if (Math.abs(itemsTotal - body.totalAmount) >= 0.01) {
    return 'totalAmount does not match the sum of order items';
  }

  return null;
}

router.post('/', async (req, res) => {
  const validationError = validateOrder(req.body);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query('BEGIN');

    const orderResult = await client.query(`
      INSERT INTO orders (user_id, total_amount, status)
      VALUES ($1, $2, 'pending')
      RETURNING id, status, created_at
    `, [req.body.userId.trim(), req.body.totalAmount]);

    const order = orderResult.rows[0];

    for (const item of req.body.items) {
      await client.query(`
        INSERT INTO order_items (order_id, product_id, name, quantity, unit_price)
        VALUES ($1, $2, $3, $4, $5)
      `, [order.id, item.productId, item.name.trim(), item.quantity, item.unitPrice]);
    }

    await client.query('COMMIT');

    return res.status(201).json({
      orderId: Number(order.id),
      status: order.status,
      createdAt: order.created_at,
    });
  } catch (error) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch (_) { /* preserve original error */ }
    }
    console.error('Unable to create order:', error.message);
    return res.status(500).json({ error: 'Unable to create order' });
  } finally {
    client?.release();
  }
});

router.get('/:userId', async (req, res) => {
  const userId = req.params.userId;

  if (!isValidUserId(userId)) {
    return res.status(400).json({ error: 'userId is required' });
  }

  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ error: 'page must be >= 1 and limit must be between 1 and 100' });
  }
  const offset = (page - 1) * limit;

  try {
    const result = await pool.query(`
      SELECT
        o.id AS order_id,
        o.total_amount,
        o.status,
        o.created_at,
        oi.product_id,
        oi.name,
        oi.quantity,
        oi.unit_price
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      WHERE o.user_id = $1 AND o.id IN (
        SELECT id FROM orders WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3
      )
      ORDER BY o.created_at DESC, o.id DESC, oi.id ASC
    `, [userId.trim(), limit, offset]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No orders found for this user' });
    }

    const orders = new Map();

    for (const row of result.rows) {
      if (!orders.has(row.order_id)) {
        orders.set(row.order_id, {
          orderId: Number(row.order_id),
          items: [],
          totalAmount: Number(row.total_amount),
          status: row.status,
          createdAt: row.created_at,
        });
      }

      if (row.product_id !== null) {
        orders.get(row.order_id).items.push({
          productId: Number(row.product_id),
          name: row.name,
          quantity: row.quantity,
          unitPrice: Number(row.unit_price),
        });
      }
    }

    return res.status(200).json([...orders.values()]);
  } catch (error) {
    console.error('Unable to fetch order history:', error.message);
    return res.status(500).json({ error: 'Unable to retrieve order history' });
  }
});

module.exports = { router, validateOrder, VALID_STATUSES };
