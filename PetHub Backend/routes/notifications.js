import { Router } from 'express';
import { readDB, writeDB } from '../data/store.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = readDB();
  const unreadCount = db.notifications.filter((n) => !n.read).length;
  res.json({ notifications: db.notifications, unreadCount });
});

router.post('/mark-read', (_req, res) => {
  const db = readDB();
  db.notifications = db.notifications.map((n) => ({ ...n, read: true }));
  writeDB(db);
  res.json({ notifications: db.notifications, unreadCount: 0 });
});

export default router;
