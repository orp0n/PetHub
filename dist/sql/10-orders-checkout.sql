-- Checkout must run transactionally. Verify stock-update row counts or roll back.
START TRANSACTION;
SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock_quantity
FROM cart_items ci
JOIN products p ON p.id = ci.product_id
WHERE ci.cart_id = ?
FOR UPDATE;

UPDATE products p
JOIN cart_items ci ON ci.product_id = p.id
SET stock_quantity = p.stock_quantity - ci.quantity
WHERE ci.cart_id = ? AND p.stock_quantity >= ci.quantity;

INSERT INTO orders
  (order_number, user_id, recipient_name, recipient_phone, delivery_address,
   delivery_city, delivery_method, payment_method, subtotal, discount_amount,
   shipping_amount, total_amount)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
SET @order_id = LAST_INSERT_ID();

INSERT INTO order_items
  (order_id, product_id, product_name_snapshot, unit_price, quantity, accent_colors_snapshot)
SELECT @order_id, p.id, p.name, p.price, ci.quantity, p.accent_colors
FROM cart_items ci JOIN products p ON p.id = ci.product_id
WHERE ci.cart_id = ?;

DELETE FROM cart_items WHERE cart_id = ?;
COMMIT;

-- Order history.
SELECT o.*, oi.product_name_snapshot, oi.unit_price, oi.quantity
FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
WHERE o.user_id = ?
ORDER BY o.placed_at DESC, oi.id;
