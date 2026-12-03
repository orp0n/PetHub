import { Router } from 'express';
import { readDB, writeDB } from '../data/store.js';

const router = Router();

function getEmail(req) {
  return String(req.query.email || req.body.email || req.headers['x-user-email'] || 'guest')
    .trim()
    .toLowerCase();
}

function getCartState(db, email) {
  if (!db.carts[email]) db.carts[email] = { items: [], discount: 0 };
  return db.carts[email];
}

router.get('/', (req, res) => {
  const email = getEmail(req);
  const db = readDB();
  const cart = getCartState(db, email);
  const count = cart.items.reduce((n, i) => n + i.qty, 0);
  res.json({ ...cart, count });
});

router.post('/add', (req, res) => {
  const email = getEmail(req);
  const { productId, qty = 1 } = req.body;
  const db = readDB();
  const p = db.products.find((x) => x.id === productId);
  if (!p) return res.status(404).json({ message: 'Product not found' });

  const cart = getCartState(db, email);
  const line = cart.items.find((x) => x.id === productId);
  const addQty = Math.max(1, Number(qty) || 1);
  if (line) line.qty = Math.min(99, line.qty + addQty);
  else cart.items.push({ id: p.id, name: p.name, price: p.price, qty: addQty, g: p.g, brand: p.brand });

  writeDB(db);
  const count = cart.items.reduce((n, i) => n + i.qty, 0);
  res.json({ ...cart, count });
});

router.patch('/item', (req, res) => {
  const email = getEmail(req);
  const { productId, delta } = req.body;
  const db = readDB();
  const cart = getCartState(db, email);
  const line = cart.items.find((x) => x.id === productId);
  if (line) {
    line.qty += Number(delta || 0);
    cart.items = cart.items.filter((x) => x.qty > 0);
    writeDB(db);
  }
  const count = cart.items.reduce((n, i) => n + i.qty, 0);
  res.json({ ...cart, count });
});

router.delete('/item/:productId', (req, res) => {
  const email = getEmail(req);
  const db = readDB();
  const cart = getCartState(db, email);
  cart.items = cart.items.filter((x) => x.id !== req.params.productId);
  writeDB(db);
  const count = cart.items.reduce((n, i) => n + i.qty, 0);
  res.json({ ...cart, count });
});

router.post('/coupon', (req, res) => {
  const email = getEmail(req);
  const code = String(req.body.code || '').trim().toUpperCase();
  const db = readDB();
  const cart = getCartState(db, email);

  if (code === 'PETHUB10') {
    cart.discount = 0.1;
    writeDB(db);
    return res.json({ ...cart, message: 'Coupon applied — 10% off' });
  }
  if (code === '') {
    cart.discount = 0;
    writeDB(db);
    return res.json({ ...cart, message: '' });
  }
  return res.status(400).json({ message: 'That coupon code is not valid.' });
});

export default router;
