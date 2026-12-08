import { Router } from 'express';
import { asyncHandler, query } from '../data/store.js';

const router = Router();

function mapProduct(row) {
  let colors = row.accent_colors;
  if (typeof colors === 'string') {
    try {
      colors = JSON.parse(colors);
    } catch {
      colors = null;
    }
  }
  return {
    id: String(row.id),
    name: row.name,
    desc: row.description || '',
    price: Number(row.price),
    compareAtPrice: row.compare_at_price === null ? null : Number(row.compare_at_price),
    old: row.compare_at_price === null ? null : Number(row.compare_at_price),
    image: row.image_url || '',
    g: colors || ['#FFE2D2', '#F7B79C'],
    brand: row.brand,
    cat: row.category,
    rating: Number(row.average_rating),
    reviews: Number(row.review_count),
    stock: Number(row.stock_quantity),
  };
}

const productSelect = `
  SELECT p.id, p.category_id, p.name, p.description, p.price, p.compare_at_price,
         p.image_url, p.accent_colors, p.average_rating, p.review_count,
         p.stock_quantity, c.name AS category, b.name AS brand
  FROM products p
  JOIN product_categories c ON c.id = p.category_id
  JOIN product_brands b ON b.id = p.brand_id`;

router.get('/', asyncHandler(async (req, res) => {
  const category = String(req.query.cat || 'All');
  const search = String(req.query.q || '').trim();
  const sort = String(req.query.sort || 'popular');
  const orderBy = {
    low: 'p.price ASC',
    high: 'p.price DESC',
    rating: 'p.average_rating DESC, p.review_count DESC',
    popular: 'p.review_count DESC',
  }[sort] || 'p.review_count DESC';
  const conditions = ['p.is_active = TRUE'];
  const params = [];
  if (category !== 'All') {
    conditions.push('c.name = ?');
    params.push(category);
  }
  if (search) {
    conditions.push("CONCAT_WS(' ', p.name, b.name, c.name) LIKE ?");
    params.push(`%${search}%`);
  }
  const rows = await query(
    `${productSelect}
     WHERE ${conditions.join(' AND ')}
     ORDER BY ${orderBy}, p.id DESC`,
    params
  );
  res.json({ products: rows.map(mapProduct) });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ message: 'Product not found' });
  const rows = await query(
    `${productSelect} WHERE p.id = ? AND p.is_active = TRUE LIMIT 1`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ message: 'Product not found' });
  const product = mapProduct(rows[0]);
  const relatedRows = await query(
    `${productSelect}
     WHERE p.category_id = ? AND p.id <> ? AND p.is_active = TRUE
     ORDER BY p.id DESC LIMIT 4`,
    [rows[0].category_id, req.params.id]
  );
  res.json({ product, related: relatedRows.map(mapProduct) });
}));

export default router;
