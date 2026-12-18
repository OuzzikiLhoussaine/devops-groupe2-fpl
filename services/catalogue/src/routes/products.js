const express = require('express');
const pool = require('../db');

const router = express.Router();

function serializeProduct(row) {
  return {
    id: Number(row.id),
    name: row.name,
    price: Number(row.price),
    description: row.description,
    stock: row.stock,
    createdAt: row.created_at,
  };
}

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, price, description, stock, created_at
      FROM products
      ORDER BY id ASC
    `);

    return res.status(200).json(result.rows.map(serializeProduct));
  } catch (error) {
    req.log.error({ error }, 'Unable to list products');
    return res.status(500).json({ error: 'Unable to retrieve products' });
  }
});

router.get('/:id', async (req, res) => {
  const productId = Number(req.params.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(404).json({ error: 'Product not found' });
  }

  try {
    const result = await pool.query(`
      SELECT id, name, price, description, stock, created_at
      FROM products
      WHERE id = $1
    `, [productId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    return res.status(200).json(serializeProduct(result.rows[0]));
  } catch (error) {
    req.log.error({ error }, 'Unable to get product');
    return res.status(500).json({ error: 'Unable to retrieve product' });
  }
});

module.exports = router;
