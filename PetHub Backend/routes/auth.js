import { Router } from 'express';
import { createInitialData, readDB, writeDB } from '../data/store.js';

const router = Router();

function safeUser(u) {
  return {
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    address: u.address || '',
    role: u.role || 'Customer',
  };
}

router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    return res.status(400).json({ message: 'Enter your email and password.' });
  }
  const db = readDB();
  const u = db.users.find((x) => (x.email === email || x.phone === email) && x.password === password);
  if (!u) {
    const known = db.users.some((x) => x.email === email || x.phone === email);
    return res.status(401).json({
      message: known
        ? 'That password is not right. Please try again.'
        : 'No account with that email. Create one first — it takes a minute.',
    });
  }
  res.json({ user: safeUser(u) });
});

router.post('/register', (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');
  const role = req.body.role || 'Customer';

  if (name.length < 2) return res.status(400).json({ message: 'Please enter your full name.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'That email address does not look right.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Use at least 6 characters for your password.' });
  }

  const db = readDB();
  if (db.users.some((u) => u.email === email)) {
    return res
      .status(409)
      .json({ message: 'An account with this email already exists — sign in instead.' });
  }

  const newUser = { name, email, phone, password, role, address: '' };
  db.users.push(newUser);
  writeDB(db);
  res.status(201).json({ user: safeUser(newUser) });
});

router.get('/profile', (req, res) => {
  const email = String(req.query.email || req.headers['x-user-email'] || '').trim().toLowerCase();
  const db = readDB();
  const u = db.users.find((x) => x.email === email);
  if (!u) return res.status(404).json({ message: 'User not found' });
  res.json({ user: safeUser(u) });
});

router.put('/profile', (req, res) => {
  const currentEmail = String(req.body.currentEmail || req.headers['x-user-email'] || '')
    .trim()
    .toLowerCase();
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const address = String(req.body.address || '').trim();

  if (name.length < 2) return res.status(400).json({ message: 'Enter your full name.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'That email does not look right.' });
  }

  const db = readDB();
  const u = db.users.find((x) => x.email === currentEmail);
  if (!u) return res.status(404).json({ message: 'User not found.' });

  if (email !== currentEmail && db.users.some((x) => x.email === email)) {
    return res.status(409).json({ message: 'Another account already uses that email.' });
  }

  u.name = name;
  u.email = email;
  u.phone = phone;
  u.address = address;

  if (email !== currentEmail) {
    ['favorites', 'myPets', 'carts', 'chats', 'scans'].forEach((bucket) => {
      if (db[bucket]?.[currentEmail] !== undefined) {
        db[bucket][email] = db[bucket][currentEmail];
        delete db[bucket][currentEmail];
      }
    });
    db.listings.forEach((l) => {
      if (l.owner === currentEmail) l.owner = email;
    });
    db.requests.forEach((r) => {
      if (r.from === currentEmail) r.from = email;
      if (r.owner === currentEmail) r.owner = email;
    });
    db.orders.forEach((o) => {
      if (o.by === currentEmail) o.by = email;
    });
  }

  writeDB(db);
  res.json({ user: safeUser(u) });
});

router.put('/password', (req, res) => {
  const email = String(req.body.email || req.headers['x-user-email'] || '').trim().toLowerCase();
  const cur = String(req.body.currentPassword || '');
  const nw = String(req.body.newPassword || '');

  const db = readDB();
  const u = db.users.find((x) => x.email === email);
  if (!u || u.password !== cur) {
    return res.status(400).json({ message: 'Current password is not right.' });
  }
  if (nw.length < 6) {
    return res.status(400).json({ message: 'New password needs at least 6 characters.' });
  }
  u.password = nw;
  writeDB(db);
  res.json({ ok: true });
});

router.post('/reset', (_req, res) => {
  const fresh = createInitialData();
  writeDB(fresh);
  res.json({ ok: true });
});

export default router;
