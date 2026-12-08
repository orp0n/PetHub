import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import { asyncHandler, findUser, query } from '../data/store.js';

const router = Router();
const scrypt = promisify(scryptCallback);

function safeUser(user) {
  return {
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    address: user.address || '',
    role: user.role || 'Customer',
    avatar: user.avatar || '',
  };
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${hash.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  const [algorithm, salt, digest] = String(storedHash || '').split('$');
  if (algorithm !== 'scrypt' || !salt || !digest || !/^[a-f0-9]{128}$/i.test(digest)) {
    return false;
  }
  const actual = await scrypt(password, salt, 64);
  const expected = Buffer.from(digest, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function requestEmail(req) {
  return String(req.query.email || req.body.currentEmail || req.body.email || req.headers['x-user-email'] || '')
    .trim()
    .toLowerCase();
}

router.post('/login', asyncHandler(async (req, res) => {
  const identity = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!identity || !password) {
    return res.status(400).json({ message: 'Enter your email and password.' });
  }

  const rows = await query(
    `SELECT u.id, u.full_name AS name, u.email, u.phone, u.address,
            u.avatar_data_url AS avatar, u.password_hash, u.account_status,
            r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = ? OR u.phone = ?
     LIMIT 1`,
    [identity, identity]
  );
  const user = rows[0];
  if (!user || user.account_status !== 'active' || !(await verifyPassword(password, user.password_hash))) {
    return res.status(401).json({
      message: user
        ? 'That password is not right. Please try again.'
        : 'No account with that email. Create one first — it takes a minute.',
    });
  }

  await query('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
  res.json({ user: safeUser(user) });
}));

router.post('/register', asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');

  if (name.length < 2) return res.status(400).json({ message: 'Please enter your full name.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'That email address does not look right.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Use at least 6 characters for your password.' });
  }

  try {
    const result = await query(
      `INSERT INTO users (role_id, full_name, email, phone, password_hash)
       SELECT id, ?, ?, NULLIF(?, ''), ?
       FROM roles
       WHERE name = 'Customer'`,
      [name, email, phone, await hashPassword(password)]
    );
    if (!result.affectedRows) throw new Error('Customer role is missing; run database migrations.');
    const user = await findUser(email);
    res.status(201).json({ user: safeUser(user) });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'An account with this email or phone already exists — sign in instead.',
      });
    }
    throw error;
  }
}));

router.get('/profile', asyncHandler(async (req, res) => {
  const user = await findUser(requestEmail(req));
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: safeUser(user) });
}));

router.put('/profile', asyncHandler(async (req, res) => {
  const currentEmail = requestEmail(req);
  const hasAvatar = Object.hasOwn(req.body, 'avatar');
  const avatar = req.body.avatar;
  const user = await findUser(currentEmail);
  if (!user) return res.status(404).json({ message: 'User not found.' });

  if (hasAvatar && avatar !== null &&
      (typeof avatar !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar))) {
    return res.status(400).json({ message: 'Choose a valid profile picture.' });
  }
  if (typeof avatar === 'string' && avatar.length > 1_500_000) {
    return res.status(413).json({ message: 'Profile pictures must be smaller than 1.5 MB.' });
  }

  const hasProfileFields = ['name', 'email', 'phone', 'address'].some((field) =>
    Object.hasOwn(req.body, field)
  );
  if (!hasProfileFields && hasAvatar) {
    await query('UPDATE users SET avatar_data_url = ? WHERE id = ?', [avatar || null, user.id]);
    return res.json({ user: safeUser({ ...user, avatar: avatar || '' }) });
  }

  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const address = String(req.body.address || '').trim();
  if (name.length < 2) return res.status(400).json({ message: 'Enter your full name.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'That email does not look right.' });
  }

  try {
    await query(
      `UPDATE users
       SET full_name = ?, email = ?, phone = NULLIF(?, ''), address = ?,
           avatar_data_url = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, email, phone, address, hasAvatar ? avatar || null : user.avatar || null, user.id]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Another account already uses that email or phone.' });
    }
    throw error;
  }
  const updated = await findUser(email);
  res.json({ user: safeUser(updated) });
}));

router.put('/password', asyncHandler(async (req, res) => {
  const user = await findUser(requestEmail(req));
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
    return res.status(400).json({ message: 'Current password is not right.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password needs at least 6 characters.' });
  }
  await query('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
    await hashPassword(newPassword),
    user.id,
  ]);
  res.json({ ok: true });
}));

export default router;
