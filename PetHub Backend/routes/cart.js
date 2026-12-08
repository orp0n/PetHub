import { Router } from 'express';
import {
  asyncHandler,
  getCartItems,
  getOrCreateCart,
  query,
  withTransaction,
} from '../data/store.js';

const router = Router();

function getEmail(req) {
  return String(req.query.email || req.body.email || req.headers['x-user-email'] || 'guest')
    .trim()
    .toLowerCase();
}

async function cartResponse(email) {
  const { cartId } = await getOrCreateCart(email);
  const [cartRows, items] = await Promise.all([
    query('SELECT coupon_code FROM carts WHERE id = ?', [cartId]),
    getCartItems(cartId),
  ]);
  const discount = cartRows[0]?.coupon_code === 'PETHUB10' ? 0.1 : 0;
  return {
    items,
    discount,
    count: items.reduce((count, item) => count + item.qty, 0),
  };
}

router.get('/', asyncHandler(async (req, res) => {
  res.json(await cartResponse(getEmail(req)));
}));

router.post('/add', asyncHandler(async (req, res) => {
  const email = getEmail(req);
  const productId = String(req.body.productId || '');
  const addQty = Number(req.body.qty ?? 1);
  if (!/^\d+$/.test(productId)) return res.status(400).json({ message: 'Choose a valid product.' });
  if (!Number.isInteger(addQty) || addQty < 1 || addQty > 99) {
    return res.status(400).json({ message: 'Quantity must be between 1 and 99.' });
  }

  const added = await withTransaction(async (connection) => {
    const [products] = await connection.execute(
      'SELECT id FROM products WHERE id = ? AND is_active = TRUE FOR UPDATE',
      [productId]
    );
    if (!products.length) return false;
    const { cartId } = await getOrCreateCart(email, connection);
    await connection.execute(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         quantity = LEAST(99, quantity + VALUES(quantity)),
         updated_at = CURRENT_TIMESTAMP`,
      [cartId, productId, addQty]
    );
    return true;
  });
  if (!added) return res.status(404).json({ message: 'Product not found' });
  res.json(await cartResponse(email));
}));

router.patch('/item', asyncHandler(async (req, res) => {
  const email = getEmail(req);
  const productId = String(req.body.productId || '');
  const delta = Number(req.body.delta || 0);
  if (!/^\d+$/.test(productId) || !Number.isInteger(delta)) {
    return res.status(400).json({ message: 'Choose a valid item quantity.' });
  }
  const { cartId } = await getOrCreateCart(email);
  const updated = await withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      'SELECT quantity FROM cart_items WHERE cart_id = ? AND product_id = ? FOR UPDATE',
      [cartId, productId]
    );
    if (!rows.length) return 'missing';
    const quantity = Number(rows[0].quantity) + delta;
    if (quantity <= 0) {
      await connection.execute(
        'DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?',
        [cartId, productId]
      );
      return 'removed';
    } else if (quantity <= 99) {
      await connection.execute(
        `UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP
         WHERE cart_id = ? AND product_id = ?`,
        [quantity, cartId, productId]
      );
      return 'updated';
    }
    return 'limit';
  });
  if (updated === 'limit') {
    return res.status(400).json({ message: 'A cart item cannot exceed 99 units.' });
  }
  res.json(await cartResponse(email));
}));

router.delete('/item/:productId', asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(req.params.productId)) {
    return res.status(400).json({ message: 'Choose a valid product.' });
  }
  const { cartId } = await getOrCreateCart(getEmail(req));
  await query('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?', [
    cartId,
    req.params.productId,
  ]);
  res.json(await cartResponse(getEmail(req)));
}));

router.post('/coupon', asyncHandler(async (req, res) => {
  const email = getEmail(req);
  const code = String(req.body.code || '').trim().toUpperCase();
  if (code && code !== 'PETHUB10') {
    return res.status(400).json({ message: 'That coupon code is not valid.' });
  }
  const { cartId } = await getOrCreateCart(email);
  await query('UPDATE carts SET coupon_code = ? WHERE id = ?', [code || null, cartId]);
  const cart = await cartResponse(email);
  res.json({ ...cart, message: code ? 'Coupon applied — 10% off' : '' });
}));

export default router;
