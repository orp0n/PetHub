-- Browse catalog by category and search term.
SELECT p.id, p.name, p.description, p.price, p.compare_at_price, p.image_url,
       p.accent_colors, p.average_rating, p.review_count, p.stock_quantity,
       c.name AS category, b.name AS brand
FROM products p
JOIN product_categories c ON c.id = p.category_id
JOIN product_brands b ON b.id = p.brand_id
WHERE p.is_active = TRUE
  AND (? IS NULL OR c.name = ?)
  AND (? IS NULL OR CONCAT_WS(' ', p.name, b.name, c.name) LIKE CONCAT('%', ?, '%'))
ORDER BY p.review_count DESC, p.id DESC;

-- Product details.
SELECT p.*, c.name AS category, b.name AS brand
FROM products p
JOIN product_categories c ON c.id = p.category_id
JOIN product_brands b ON b.id = p.brand_id
WHERE p.id = ? AND p.is_active = TRUE;
