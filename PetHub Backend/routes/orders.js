import { Router } from 'express';
import { addNotification, money, readDB, writeDB } from '../data/store.js';

const router = Router();

function getEmail(req) {
  return String(req.query.email || req.body.email || req.headers['x-user-email'] || '')
    .trim()
    .toLowerCase();
}

router.get('/', (req, res) => {
  const email = getEmail(req);
  const db = readDB();
  const orders = email ? db.orders.filter((o) => o.by === email || !o.by) : db.orders;
  res.json({ orders });
});

router.post('/', (req, res) => {
  const email = getEmail(req);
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

  const db = readDB();
  const cartState = db.carts[email || 'guest'] || { items: [], discount: 0 };
  if (!cartState.items.length) {
    return res.status(400).json({ message: 'Your cart is empty.' });
  }

  const sub = cartState.items.reduce((n, i) => n + i.price * i.qty, 0);
  const disc = Math.round(sub * (cartState.discount || 0));
  const shipCost = method === 'express' ? 160 : 80;
  const freeShip = sub >= 2000 && method === 'standard';
  const ship = freeShip ? 0 : shipCost;
  const total = Math.max(0, sub - disc + ship);

  const order = {
    id: 'PH' + String(Date.now()).slice(-6),
    by: email || undefined,
    items: cartState.items.map((l) => ({ name: l.name, qty: l.qty, price: l.price, g: l.g })),
    total,
    subtotal: sub,
    discount: disc,
    payment,
    method,
    address: {
      name: String(name).trim(),
      phone: String(phone).trim(),
      addr: String(addr).trim(),
      city: city || 'Dhaka',
    },
    status: 'placed',
    at: Date.now(),
  };

  db.orders.unshift(order);
  db.carts[email || 'guest'] = { items: [], discount: 0 };
  addNotification(db, 'Order placed', `Order ${order.id} is confirmed — ${money(total)}.`, 'system');
  writeDB(db);
  res.status(201).json({ order });
});

router.patch('/:id/cancel', (req, res) => {
  const db = readDB();
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ message: 'Order not found' });
  o.status = 'cancelled';
  addNotification(db, 'Order cancelled', `Order ${o.id} was cancelled.`, 'system');
  writeDB(db);
  res.json({ order: o });
});

export default router;
