-- Fetch cart lines.
SELECT c.id AS cart_id, c.coupon_code, ci.product_id, ci.quantity,
       p.name, p.price, p.accent_colors, p.stock_quantity, b.name AS brand
FROM carts c
LEFT JOIN cart_items ci ON ci.cart_id = c.id
LEFT JOIN products p ON p.id = ci.product_id
LEFT JOIN product_brands b ON b.id = p.brand_id
WHERE c.user_id = ?;

-- Add or increment an item (quantity is capped at 99).
INSERT INTO cart_items (cart_id, product_id, quantity)
VALUES (?, ?, ?)
ON DUPLICATE KEY UPDATE
  quantity = LEAST(99, quantity + VALUES(quantity)),
  updated_at = CURRENT_TIMESTAMP;

-- Remove an item or update coupon.
DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?;
UPDATE carts SET coupon_code = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;
