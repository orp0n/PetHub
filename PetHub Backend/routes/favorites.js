import { Router } from 'express';
import { asyncHandler, findUser, query, withTransaction } from '../data/store.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const user = await findUser(req.query.email || req.headers['x-user-email']);
  if (!user) return res.json({ favorites: [] });
  const rows = await query(
    'SELECT listing_id FROM user_favorites WHERE user_id = ? ORDER BY created_at DESC',
    [user.id]
  );
  res.json({ favorites: rows.map((row) => String(row.listing_id)) });
}));

router.post('/toggle', asyncHandler(async (req, res) => {
  const user = await findUser(req.headers['x-user-email'] || req.body.email);
  if (!user) return res.status(401).json({ message: 'Sign in to save favourites.' });
  const listingId = String(req.body.petId || '');
  if (!/^\d+$/.test(listingId)) return res.status(400).json({ message: 'petId is required' });

  const added = await withTransaction(async (connection) => {
    const [existing] = await connection.execute(
      'SELECT listing_id FROM user_favorites WHERE user_id = ? AND listing_id = ? FOR UPDATE',
      [user.id, listingId]
    );
    if (existing.length) {
      await connection.execute(
        'DELETE FROM user_favorites WHERE user_id = ? AND listing_id = ?',
        [user.id, listingId]
      );
      return false;
    }

    const [listing] = await connection.execute(
      `SELECT id FROM adoption_listings
       WHERE id = ? AND listing_status = 'published'`,
      [listingId]
    );
    if (!listing.length) return null;
    await connection.execute(
      'INSERT INTO user_favorites (user_id, listing_id) VALUES (?, ?)',
      [user.id, listingId]
    );
    return true;
  });
  if (added === null) return res.status(404).json({ message: 'Pet not found' });

  const rows = await query(
    'SELECT listing_id FROM user_favorites WHERE user_id = ? ORDER BY created_at DESC',
    [user.id]
  );
  res.json({ favorites: rows.map((row) => String(row.listing_id)), added });
}));

export default router;
