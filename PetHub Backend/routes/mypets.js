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
  res.json({ pets: db.myPets[email] || [] });
});

router.post('/', (req, res) => {
  const email = getEmail(req);
  const { name, species = 'Dog', breed = 'Mixed', age = '—', vax = '' } = req.body;
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ message: "Enter your pet's name." });
  }
  const db = readDB();
  const list = db.myPets[email] || [];
  let due;
  if (vax) {
    const d = new Date(vax);
    const next = new Date(d);
    next.setFullYear(d.getFullYear() + 1);
    due = Math.ceil((next - new Date()) / 86400000);
  }
  const pet = {
    id: 'p' + Date.now(),
    name: String(name).trim(),
    species,
    breed: String(breed || '').trim() || 'Mixed',
    age: String(age || '').trim() || '—',
    vax,
    due,
  };
  list.unshift(pet);
  db.myPets[email] = list;
  writeDB(db);
  res.status(201).json({ pet, pets: list });
});

export default router;
