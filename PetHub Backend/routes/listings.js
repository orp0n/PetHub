import { Router } from 'express';
import { readDB, writeDB } from '../data/store.js';

const router = Router();

router.get('/', (req, res) => {
  const { type = 'All', q = '', loc = 'Anywhere in Bangladesh', maxAge = 'any', gender = 'Any' } =
    req.query;
  const db = readDB();
  const items = db.listings.filter((p) => {
    if (type !== 'All' && p.species !== type) return false;
    if (gender !== 'Any' && p.gender !== gender) return false;
    if (q) {
      const t = (p.name + ' ' + p.breed + ' ' + p.shelter + ' ' + p.place).toLowerCase();
      if (!t.includes(String(q).toLowerCase())) return false;
    }
    if (loc && loc !== 'Anywhere in Bangladesh') {
      if (!p.place.toLowerCase().includes(String(loc).toLowerCase())) return false;
    }
    if (maxAge === 'young' && !/mo/.test(p.age)) return false;
    if (maxAge === 'adult' && /mo/.test(p.age)) return false;
    return true;
  });
  res.json({ listings: items });
});

router.get('/:id', (req, res) => {
  const db = readDB();
  const pet = db.listings.find((x) => x.id === req.params.id) || db.listings[0];
  if (!pet) return res.status(404).json({ message: 'Pet not found' });
  const similar = db.listings
    .filter((x) => x.id !== pet.id && x.species === pet.species)
    .slice(0, 4);
  res.json({ listing: pet, similar });
});

router.post('/', (req, res) => {
  const { name, species, breed, age, gender, place, shelter, health, desc, g, img, owner } =
    req.body;

  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ message: 'Give the pet a name.' });
  }
  if (!breed || !String(breed).trim()) {
    return res.status(400).json({ message: 'Add the breed (write "Local" if mixed).' });
  }
  if (!age || !String(age).trim()) {
    return res.status(400).json({ message: 'Add the age, for example "8 mo" or "2 yr".' });
  }
  if (!desc || String(desc).trim().length < 20) {
    return res.status(400).json({ message: 'Write at least a sentence about the pet.' });
  }

  const db = readDB();
  const listing = {
    id: 'l' + Date.now(),
    name: String(name).trim(),
    species: species || 'Dogs',
    breed: String(breed).trim(),
    age: String(age).trim(),
    gender: gender || 'Female',
    place,
    shelter,
    health: health && String(health).trim() ? String(health).trim() : 'Not specified',
    desc: String(desc).trim(),
    g: g || ['#FFE2D2', '#F7B79C'],
    img: img || null,
    owner,
    at: new Date().toISOString().slice(0, 10),
  };
  db.listings.unshift(listing);
  writeDB(db);
  res.status(201).json({ listing });
});

router.delete('/:id', (req, res) => {
  const db = readDB();
  db.listings = db.listings.filter((x) => x.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

export default router;
