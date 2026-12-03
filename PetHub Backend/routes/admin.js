import { Router } from 'express';
import { readDB } from '../data/store.js';

const router = Router();

router.get('/overview', (req, res) => {
  const email = String(req.query.email || req.headers['x-user-email'] || '').trim().toLowerCase();
  const db = readDB();
  const caller = db.users.find((u) => u.email === email);
  if (!caller || caller.role !== 'Admin') {
    return res.status(403).json({ message: 'Admins only' });
  }

  const users = db.users.map((u) => ({ name: u.name, email: u.email, role: u.role || 'Customer' }));
  const pendingCount = db.requests.filter((r) => r.status === 'pending').length;

  res.json({
    users,
    listings: db.listings,
    orders: db.orders,
    pendingCount,
  });
});

export default router;
