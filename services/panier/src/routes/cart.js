const express = require('express');
const catalogue = require('../catalogueClient');

const router = express.Router();
const carts = new Map();

function formatCart(userId) {
  const items = carts.has(userId) ? [...carts.get(userId).values()] : [];
  const totalAmount = items.reduce((total, item) => total + item.quantity * item.unitPrice, 0);

  return {
    userId,
    items,
    totalAmount: Math.round(totalAmount * 100) / 100,
  };
}

function isValidUserId(userId) {
  return typeof userId === 'string' && userId.trim().length > 0;
}

router.get('/:userId', (req, res) => {
  if (!isValidUserId(req.params.userId)) {
    return res.status(400).json({ error: 'userId is required' });
  }

  return res.status(200).json(formatCart(req.params.userId));
});

router.delete('/:userId', (req, res) => {
  if (!isValidUserId(req.params.userId)) {
    return res.status(400).json({ error: 'userId is required' });
  }

  carts.delete(req.params.userId);
  return res.status(200).json(formatCart(req.params.userId));
});

router.post('/:userId/add', async (req, res) => {
  const { userId } = req.params;
  const { productId, quantity = 1 } = req.body || {};

  if (!isValidUserId(userId)) {
    return res.status(400).json({ error: 'userId is required' });
  }

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'productId must be a positive integer' });
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'quantity must be a positive integer' });
  }

  try {
    const product = await catalogue.getProduct(productId);

    if (!product) {
      return res.status(404).json({ error: `Product ${productId} not found` });
    }

    if (!carts.has(userId)) {
      carts.set(userId, new Map());
    }

    const cart = carts.get(userId);
    const key = String(productId);
    const currentItem = cart.get(key);

    if (currentItem) {
      currentItem.quantity += quantity;
    } else {
      cart.set(key, {
        productId: product.id,
        name: product.name,
        quantity,
        unitPrice: Number(product.price),
      });
    }

    return res.status(200).json(formatCart(userId));
  } catch (error) {
    console.error('Unable to add product to cart:', error.message);
    return res.status(502).json({ error: 'Catalogue service unavailable' });
  }
});

router.delete('/:userId/remove/:productId', (req, res) => {
  const { userId, productId } = req.params;
  const cart = carts.get(userId);

  if (!cart || !cart.delete(String(productId))) {
    return res.status(404).json({ error: `Product ${productId} not found in cart` });
  }

  return res.status(200).json(formatCart(userId));
});

function resetCarts() {
  carts.clear();
}

module.exports = { router, resetCarts };
