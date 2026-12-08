-- User list.
SELECT u.full_name, u.email, r.name AS role, u.account_status
FROM users u JOIN roles r ON r.id = u.role_id
ORDER BY u.created_at DESC;

-- Listing overview.
SELECT l.id, l.listing_status, l.city, l.area, p.name AS pet_name,
       p.species, u.email AS publisher_email
FROM adoption_listings l
JOIN pets p ON p.id = l.pet_id
JOIN users u ON u.id = l.publisher_user_id
ORDER BY l.created_at DESC;

-- Pending requests and order totals.
SELECT COUNT(*) AS pending_count
FROM adoption_applications
WHERE application_status = 'pending';

SELECT order_status, COUNT(*) AS count, SUM(total_amount) AS total
FROM orders
GROUP BY order_status;
