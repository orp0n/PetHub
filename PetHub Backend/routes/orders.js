import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import {
  addNotification,
  asyncHandler,
  findUser,
  money,
  query,
  withTransaction,
} from '../data/store.js';

const router = Router();

function getEmail(req) {
  return String(req.query.email || req.body.email || req.headers['x-user-email'] || '')
    .trim()
    .toLowerCase();
}

function mapOrders(rows) {
  const orders = new Map();
  for (const row of rows) {
    let order = orders.get(String(row.id));
    if (!order) {
      order = {
        id: row.order_number,
        by: row.email,
        items: [],
        total: Number(row.total_amount),
        subtotal: Number(row.subtotal),
        discount: Number(row.discount_amount),
        payment: row.payment_method,
        method: row.delivery_method,
        address: {
          name: row.recipient_name,
          phone: row.recipient_phone,
          addr: row.delivery_address,
          city: row.delivery_city,
        },
        status: row.order_status,
        at: new Date(row.placed_at).getTime(),
      };
      orders.set(String(row.id), order);
    }
    if (row.product_name_snapshot) {
      let colors = row.accent_colors_snapshot;
      if (typeof colors === 'string') {
        try {
          colors = JSON.parse(colors);
        } catch {
          colors = null;
        }
      }
      order.items.push({
        name: row.product_name_snapshot,
        qty: Number(row.quantity),
        price: Number(row.unit_price),
        g: colors || ['#FFE2D2', '#F7B79C'],
      });
    }
  }
  return [...orders.values()];
}

const orderSelect = `
  SELECT o.id, o.order_number, o.user_id, u.email, o.recipient_name,
         o.recipient_phone, o.delivery_address, o.delivery_city,
         o.delivery_method, o.payment_method, o.order_status,
         o.subtotal, o.discount_amount, o.total_amount, o.placed_at,
         oi.product_name_snapshot, oi.unit_price, oi.quantity,
         oi.accent_colors_snapshot
  FROM orders o
  LEFT JOIN users u ON u.id = o.user_id
  LEFT JOIN order_items oi ON oi.order_id = o.id`;

router.get('/', asyncHandler(async (req, res) => {
  const user = await findUser(getEmail(req));
  if (!user) return res.json({ orders: [] });
  const rows = await query(
    `${orderSelect} WHERE o.user_id = ? ORDER BY o.placed_at DESC, o.id DESC, oi.id`,
    [user.id]
  );
  res.json({ orders: mapOrders(rows) });
}));

router.post('/', asyncHandler(async (req, res) => {
  const email = getEmail(req);
  const user = await findUser(email);
  if (!user) return res.status(401).json({ message: 'Sign in before placing an order.' });
  const { name, phone, addr, city, method = 'standard', payment = 'cod' } = req.body;
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ message: 'Enter the recipient name.' });
  }
  if (!/^01[3-9]\d{8}$/.test(String(phone || '').trim())) {
    return res.status(400).json({ message: 'Enter a valid mobile number (01XXXXXXXXX).' });
  }
  if (!addr || String(addr).trim().length < 8) {
    return res.status(400).json({ message: 'Add the full delivery address.' });
  }
  if (!['standard', 'express'].includes(method)) {
    return res.status(400).json({ message: 'Choose a valid delivery method.' });
  }
  if (!['cod', 'bkash', 'nagad', 'card'].includes(payment)) {
    return res.status(400).json({ message: 'Choose a valid payment method.' });
  }

  const orderNumber = `PH${Date.now().toString(36).toUpperCase()}${randomBytes(3).toString('hex').toUpperCase()}`;
  const orderId = await withTransaction(async (connection) => {
    const [cartRows] = await connection.execute(
      'SELECT id, coupon_code FROM carts WHERE user_id = ? FOR UPDATE',
      [user.id]
    );
    if (!cartRows.length) return 'empty';
    const cart = cartRows[0];
    const [items] = await connection.execute(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.accent_colors,
              p.stock_quantity, p.is_active
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = ?
       FOR UPDATE`,
      [cart.id]
    );
    if (!items.length) return 'empty';
    if (items.some((item) => !item.is_active || Number(item.stock_quantity) < Number(item.quantity))) {
      return 'stock';
    }

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );
    const discount = cart.coupon_code === 'PETHUB10' ? Math.round(subtotal * 0.1) : 0;
    const shippingCost = method === 'express' ? 160 : 80;
    const shipping = subtotal >= 2000 && method === 'standard' ? 0 : shippingCost;
    const total = Math.max(0, subtotal - discount + shipping);
    const [orderResult] = await connection.execute(
      `INSERT INTO orders
         (order_number, user_id, recipient_name, recipient_phone, delivery_address,
          delivery_city, delivery_method, payment_method, subtotal,
          discount_amount, shipping_amount, total_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNumber,
        user.id,
        String(name).trim(),
        String(phone).trim(),
        String(addr).trim(),
        String(city || 'Dhaka').trim(),
        method,
        payment,
        subtotal,
        discount,
        shipping,
        total,
      ]
    );
    for (const item of items) {
      const [stockUpdate] = await connection.execute(
        `UPDATE products
         SET stock_quantity = stock_quantity - ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND is_active = TRUE AND stock_quantity >= ?`,
        [item.quantity, item.product_id, item.quantity]
      );
      if (stockUpdate.affectedRows !== 1) throw new Error('Product inventory changed during checkout.');
      await connection.execute(
        `INSERT INTO order_items
           (order_id, product_id, product_name_snapshot, unit_price, quantity, accent_colors_snapshot)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          orderResult.insertId,
          item.product_id,
          item.name,
          item.price,
          item.quantity,
          item.accent_colors ? JSON.stringify(item.accent_colors) : null,
        ]
      );
    }
    await connection.execute('DELETE FROM cart_items WHERE cart_id = ?', [cart.id]);
    await connection.execute(
      'UPDATE carts SET coupon_code = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [cart.id]
    );
    await addNotification(
      user.id,
      'Order placed',
      `Order ${orderNumber} is confirmed — ${money(total)}.`,
      'system',
      connection
    );
    return orderResult.insertId;
  });

  if (orderId === 'empty') return res.status(400).json({ message: 'Your cart is empty.' });
  if (orderId === 'stock') {
    return res.status(409).json({ message: 'One or more items are out of stock. Update your cart.' });
  }
  const rows = await query(`${orderSelect} WHERE o.id = ? ORDER BY oi.id`, [orderId]);
  res.status(201).json({ order: mapOrders(rows)[0] });
}));

router.patch('/:id/cancel', asyncHandler(async (req, res) => {
  const user = await findUser(req.headers['x-user-email']);
  if (!user) return res.status(401).json({ message: 'Sign in to cancel this order.' });
  const result = await withTransaction(async (connection) => {
    const [orders] = await connection.execute(
      `SELECT id, order_status FROM orders
       WHERE order_number = ? AND (user_id = ? OR ? = 'Admin')
       FOR UPDATE`,
      [req.params.id, user.id, user.role]
    );
    if (!orders.length) return null;
    const order = orders[0];
    if (order.order_status !== 'placed') return 'resolved';
    await connection.execute(
      `UPDATE orders SET order_status = 'cancelled', updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [order.id]
    );
    await connection.execute(
      `UPDATE products p
       JOIN order_items oi ON oi.product_id = p.id
       SET stock_quantity = p.stock_quantity + oi.quantity,
           updated_at = CURRENT_TIMESTAMP
       WHERE oi.order_id = ?`,
      [order.id]
    );
    const [ownerRows] = await connection.execute('SELECT user_id FROM orders WHERE id = ?', [order.id]);
    await addNotification(
      ownerRows[0].user_id,
      'Order cancelled',
      `Order ${req.params.id} was cancelled.`,
      'system',
      connection
    );
    return order.id;
  });
  if (result === null) return res.status(404).json({ message: 'Order not found' });
  if (result === 'resolved') return res.status(409).json({ message: 'This order cannot be cancelled.' });
  const rows = await query(`${orderSelect} WHERE o.id = ? ORDER BY oi.id`, [result]);
  res.json({ order: mapOrders(rows)[0] });
}));

export default router;
