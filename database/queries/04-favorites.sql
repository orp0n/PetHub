-- List saved published listings.
SELECT l.id AS listing_id, p.name, p.species, p.breed, l.city, l.area, f.created_at
FROM user_favorites f
JOIN adoption_listings l ON l.id = f.listing_id
JOIN pets p ON p.id = l.pet_id
WHERE f.user_id = ? AND l.listing_status = 'published'
ORDER BY f.created_at DESC;

-- Add a favorite.
INSERT IGNORE INTO user_favorites (user_id, listing_id)
SELECT ?, id FROM adoption_listings
WHERE id = ? AND listing_status = 'published';

-- Remove a favorite.
DELETE FROM user_favorites WHERE user_id = ? AND listing_id = ?;
