import { Router } from 'express';
import { readDB } from '../data/store.js';

const router = Router();

router.get('/', (req, res) => {
  const { city = 'All', q = '', openOnly = 'false' } = req.query;
  const db = readDB();
  const list = db.vets.filter((v) => {
    if (city !== 'All' && v.city !== city) return false;
    if (openOnly === 'true' && !v.open) return false;
    if (q && !(v.name + ' ' + v.area + ' ' + v.services.join(' ')).toLowerCase().includes(String(q).toLowerCase())) {
      return false;
    }
    return true;
  });
  res.json({ vets: list });
});

router.get('/:id', (req, res) => {
  const db = readDB();
  const vet = db.vets.find((x) => x.id === req.params.id) || db.vets[0];
  if (!vet) return res.status(404).json({ message: 'Clinic not found' });
  res.json({ vet });
});

export default router;
