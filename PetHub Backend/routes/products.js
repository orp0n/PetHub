import { Router } from 'express';
import { readDB } from '../data/store.js';

const router = Router();

router.get('/', (req, res) => {
  const { cat = 'All', q = '', sort = 'popular' } = req.query;
  const db = readDB();
  const list = db.products.filter((p) => {
    if (cat !== 'All' && p.cat !== cat) return false;
    if (q && !(p.name + ' ' + p.brand + ' ' + p.cat).toLowerCase().includes(String(q).toLowerCase())) {
      return false;
    }
    return true;
  });
  if (sort === 'low') list.sort((a, b) => a.price - b.price);
  if (sort === 'high') list.sort((a, b) => b.price - a.price);
  if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  if (sort === 'popular') list.sort((a, b) => b.reviews - a.reviews);
  res.json({ products: list });
});

router.get('/:id', (req, res) => {
  const db = readDB();
  const product = db.products.find((x) => x.id === req.params.id) || db.products[0];
  if (!product) return res.status(404).json({ message: 'Product not found' });
  const related = db.products
    .filter((x) => x.cat === product.cat && x.id !== product.id)
    .slice(0, 4);
  res.json({ product, related });
});

export default router;
