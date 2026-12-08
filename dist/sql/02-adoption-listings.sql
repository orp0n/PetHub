-- Published listing search; pass NULL to skip an optional filter.
SELECT l.id AS listing_id, p.id AS pet_id, p.name, p.species, p.breed, p.sex,
       p.approximate_age, l.city, l.area, l.shelter_name, l.health_summary,
       l.description, l.display_gradient, l.published_at, u.email AS owner
FROM adoption_listings l
JOIN pets p ON p.id = l.pet_id
JOIN users u ON u.id = l.publisher_user_id
WHERE l.listing_status = 'published'
  AND p.pet_status = 'active'
  AND (? IS NULL OR p.species = ?)
  AND (? IS NULL OR l.city = ?)
  AND (? IS NULL OR CONCAT_WS(' ', p.name, p.breed, l.city, l.area) LIKE CONCAT('%', ?, '%'))
ORDER BY l.published_at DESC, l.id DESC;

-- Listing image data or storage keys.
SELECT image_data_url, storage_key, mime_type, display_order
FROM pet_images
WHERE pet_id = ?
ORDER BY display_order, id;

-- Create a listing after inserting its pet record.
INSERT INTO adoption_listings
  (pet_id, publisher_user_id, city, area, shelter_name, health_summary,
   description, display_gradient, listing_status, published_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', CURRENT_TIMESTAMP);

-- Withdraw a listing rather than deleting its application history.
UPDATE adoption_listings
SET listing_status = 'withdrawn', updated_at = CURRENT_TIMESTAMP
WHERE id = ? AND publisher_user_id = ?;
