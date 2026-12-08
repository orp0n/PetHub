import { Router } from 'express';
import { asyncHandler, findUser, query } from '../data/store.js';

const router = Router();

router.get('/overview', asyncHandler(async (req, res) => {
  const user = await findUser(req.query.email || req.headers['x-user-email']);
  if (!user || user.role !== 'Admin') {
    return res.status(403).json({ message: 'Admins only' });
  }

  const [users, listingRows, orderRows, pendingRows] = await Promise.all([
    query(
      `SELECT u.full_name AS name, u.email, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       ORDER BY u.created_at DESC`
    ),
    query(
      `SELECT l.id, l.city, l.area, l.shelter_name, l.health_summary, l.description,
              l.listing_status, l.published_at, l.created_at, p.name, p.species,
              p.breed, p.sex, p.approximate_age, u.email AS owner
       FROM adoption_listings l
       JOIN pets p ON p.id = l.pet_id
       JOIN users u ON u.id = l.publisher_user_id
       ORDER BY l.created_at DESC`
    ),
    query(
      `SELECT o.*, u.email, oi.product_name_snapshot, oi.unit_price, oi.quantity,
              oi.accent_colors_snapshot
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       ORDER BY o.placed_at DESC, o.id DESC, oi.id`
    ),
    query("SELECT COUNT(*) AS count FROM adoption_applications WHERE application_status = 'pending'"),
  ]);
  const listings = listingRows.map((row) => ({
    id: String(row.id),
    name: row.name,
    species: row.species,
    breed: row.breed,
    age: row.approximate_age || '—',
    gender: row.sex === 'male' ? 'Male' : row.sex === 'female' ? 'Female' : 'Unknown',
    place: [row.area, row.city].filter(Boolean).join(', '),
    shelter: row.shelter_name || '',
    health: row.health_summary || 'Not specified',
    desc: row.description,
    owner: row.owner,
    status: row.listing_status,
    at: row.published_at
      ? new Date(row.published_at).toISOString().slice(0, 10)
      : new Date(row.created_at).toISOString().slice(0, 10),
  }));
  const orderMap = new Map();
  for (const row of orderRows) {
    let order = orderMap.get(String(row.id));
    if (!order) {
      order = {
        id: row.order_number,
        by: row.email || undefined,
        items: [],
        total: Number(row.total_amount),
        subtotal: Number(row.subtotal),
        discount: Number(row.discount_amount),
        payment: row.payment_method,
        method: row.delivery_method,
        address: {
          name: row.recipient_name,
          phone: row.recipient_phone,
          addr: row.delivery_address,
          city: row.delivery_city,
        },
        status: row.order_status,
        at: new Date(row.placed_at).getTime(),
      };
      orderMap.set(String(row.id), order);
    }
    if (row.product_name_snapshot) {
      let colors = row.accent_colors_snapshot;
      if (typeof colors === 'string') {
        try {
          colors = JSON.parse(colors);
        } catch {
          colors = null;
        }
      }
      order.items.push({
        name: row.product_name_snapshot,
        qty: Number(row.quantity),
        price: Number(row.unit_price),
        g: colors || ['#FFE2D2', '#F7B79C'],
      });
    }
  }
  res.json({
    users,
    listings,
    orders: [...orderMap.values()],
    pendingCount: Number(pendingRows[0].count),
  });
}));

export default router;
