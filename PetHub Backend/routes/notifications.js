import { Router } from 'express';
import { asyncHandler, findUser, query } from '../data/store.js';

const router = Router();

async function getInbox(userId) {
  const rows = await query(
    `SELECT id, notification_type, title, body, read_at, created_at
     FROM notifications
     WHERE recipient_user_id = ? OR recipient_user_id IS NULL
     ORDER BY created_at DESC, id DESC
     LIMIT 100`,
    [userId]
  );
  const notifications = rows.map((row) => ({
    id: String(row.id),
    type: row.notification_type,
    title: row.title,
    body: row.body,
    read: Boolean(row.read_at),
    at: new Date(row.created_at).toISOString().slice(0, 10),
  }));
  return {
    notifications,
    unreadCount: notifications.filter((notification) => !notification.read).length,
  };
}

router.get('/', asyncHandler(async (req, res) => {
  const user = await findUser(req.query.email || req.headers['x-user-email']);
  if (!user) return res.json({ notifications: [], unreadCount: 0 });
  res.json(await getInbox(user.id));
}));

router.post('/mark-read', asyncHandler(async (req, res) => {
  const user = await findUser(req.headers['x-user-email'] || req.body.email);
  if (!user) return res.status(401).json({ message: 'Sign in to update notifications.' });
  await query(
    `UPDATE notifications
     SET read_at = CURRENT_TIMESTAMP
     WHERE read_at IS NULL
       AND (recipient_user_id = ? OR recipient_user_id IS NULL)`,
    [user.id]
  );
  res.json(await getInbox(user.id));
}));

export default router;
