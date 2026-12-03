import { Router } from 'express';
import { readDB, writeDB } from '../data/store.js';

const router = Router();

function getEmail(req) {
  return String(req.query.email || req.body.email || req.headers['x-user-email'] || 'guest')
    .trim()
    .toLowerCase();
}

router.get('/', (req, res) => {
  const email = getEmail(req);
  const db = readDB();
  res.json({ favorites: db.favorites[email] || [] });
});

router.post('/toggle', (req, res) => {
  const email = getEmail(req);
  const { petId } = req.body;
  if (!petId) return res.status(400).json({ message: 'petId is required' });

  const db = readDB();
  const list = db.favorites[email] || [];
  const idx = list.indexOf(petId);
  let added = false;
  if (idx > -1) {
    list.splice(idx, 1);
  } else {
    list.push(petId);
    added = true;
  }
  db.favorites[email] = list;
  writeDB(db);
  res.json({ favorites: list, added });
});

export default router;
