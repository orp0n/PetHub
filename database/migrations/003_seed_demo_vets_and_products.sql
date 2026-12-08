INSERT INTO clinics (
  name, city, area, opening_hours, consultation_fee, is_open, is_active
)
SELECT 'PetHub Demo Clinic - Dhanmondi', 'Dhaka', 'Dhanmondi',
       'Demo listing - hours not verified', NULL, TRUE, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM clinics WHERE name = 'PetHub Demo Clinic - Dhanmondi'
);

INSERT INTO clinics (
  name, city, area, opening_hours, consultation_fee, is_open, is_active
)
SELECT 'PetHub Demo Clinic - Agrabad', 'Chattogram', 'Agrabad',
       'Demo listing - hours not verified', NULL, TRUE, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM clinics WHERE name = 'PetHub Demo Clinic - Agrabad'
);

INSERT INTO clinics (
  name, city, area, opening_hours, consultation_fee, is_open, is_active
)
SELECT 'PetHub Demo Clinic - Zindabazar', 'Sylhet', 'Zindabazar',
       'Demo listing - hours not verified', NULL, TRUE, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM clinics WHERE name = 'PetHub Demo Clinic - Zindabazar'
);

INSERT INTO clinics (
  name, city, area, opening_hours, consultation_fee, is_open, is_active
)
SELECT 'PetHub Demo Clinic - Sonadanga', 'Khulna', 'Sonadanga',
       'Demo listing - hours not verified', NULL, TRUE, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM clinics WHERE name = 'PetHub Demo Clinic - Sonadanga'
);

INSERT IGNORE INTO clinic_services (clinic_id, service_name)
SELECT id, 'General check-up' FROM clinics
WHERE name IN ('PetHub Demo Clinic - Dhanmondi', 'PetHub Demo Clinic - Agrabad',
               'PetHub Demo Clinic - Zindabazar', 'PetHub Demo Clinic - Sonadanga');

INSERT IGNORE INTO clinic_services (clinic_id, service_name)
SELECT id, 'Vaccination' FROM clinics
WHERE name IN ('PetHub Demo Clinic - Dhanmondi', 'PetHub Demo Clinic - Agrabad',
               'PetHub Demo Clinic - Zindabazar', 'PetHub Demo Clinic - Sonadanga');

INSERT IGNORE INTO clinic_services (clinic_id, service_name)
SELECT id, 'Pet wellness advice' FROM clinics
WHERE name IN ('PetHub Demo Clinic - Dhanmondi', 'PetHub Demo Clinic - Agrabad',
               'PetHub Demo Clinic - Zindabazar', 'PetHub Demo Clinic - Sonadanga');

INSERT IGNORE INTO clinic_services (clinic_id, service_name)
SELECT id, 'Dental care' FROM clinics
WHERE name = 'PetHub Demo Clinic - Dhanmondi';

INSERT IGNORE INTO clinic_services (clinic_id, service_name)
SELECT id, 'Basic grooming' FROM clinics
WHERE name = 'PetHub Demo Clinic - Agrabad';

INSERT IGNORE INTO clinic_services (clinic_id, service_name)
SELECT id, 'Diagnostic support' FROM clinics
WHERE name = 'PetHub Demo Clinic - Zindabazar';

INSERT IGNORE INTO product_categories (name)
VALUES ('Food'), ('Toys'), ('Accessories'), ('Grooming'), ('Health');

INSERT IGNORE INTO product_brands (name)
VALUES ('PetHub Demo');

INSERT INTO products (
  category_id, brand_id, name, description, price, compare_at_price,
  accent_colors, average_rating, review_count, stock_quantity, is_active
)
SELECT category.id, brand.id, sample.name, sample.description, sample.price,
       sample.compare_at_price, sample.accent_colors, 0, 0, sample.stock_quantity, TRUE
FROM (
  SELECT 'Food' AS category, 'Adult Cat Food - Chicken & Rice (1 kg)' AS name,
         'A demo dry-food listing for adult cats. Check the package for ingredients and feeding guidance.' AS description,
         890.00 AS price, 990.00 AS compare_at_price,
         JSON_ARRAY('#FFE2D2', '#F7B79C') AS accent_colors, 24 AS stock_quantity
  UNION ALL
  SELECT 'Food', 'Puppy Food - Chicken Recipe (1 kg)',
         'A demo dry-food listing for puppies. Choose food appropriate for your pet with veterinary guidance.',
         950.00, NULL, JSON_ARRAY('#DCEBE0', '#A9CFB7'), 18
  UNION ALL
  SELECT 'Toys', 'Braided Rope Tug Toy',
         'A demo rope toy for supervised play. Inspect regularly and replace if damaged.',
         320.00, NULL, JSON_ARRAY('#FFE9C9', '#F3C27C'), 30
  UNION ALL
  SELECT 'Toys', 'Soft Play Ball Set',
         'A demo set of lightweight play balls. Select a size suitable for your pet.',
         250.00, 300.00, JSON_ARRAY('#E4E2FF', '#B9B4F0'), 20
  UNION ALL
  SELECT 'Accessories', 'Adjustable Everyday Collar',
         'A demo adjustable collar. Check fit regularly and leave room for comfortable movement.',
         450.00, NULL, JSON_ARRAY('#FFE1E6', '#F3A8B4'), 16
  UNION ALL
  SELECT 'Accessories', 'Stainless Steel Feeding Bowl',
         'A demo easy-clean feeding bowl for everyday use.',
         380.00, NULL, JSON_ARRAY('#E3F3F7', '#A9D6E2'), 22
  UNION ALL
  SELECT 'Grooming', 'Gentle Pet Grooming Brush',
         'A demo grooming brush for routine coat care. Use gently and stop if your pet shows discomfort.',
         520.00, NULL, JSON_ARRAY('#DCEBE0', '#A9CFB7'), 14
  UNION ALL
  SELECT 'Health', 'Pet First Aid Kit',
         'A demo first-aid kit listing. It is not a substitute for veterinary diagnosis or treatment.',
         1250.00, 1390.00, JSON_ARRAY('#FFE1E6', '#F3A8B4'), 10
) AS sample
JOIN product_categories AS category ON category.name = sample.category
JOIN product_brands AS brand ON brand.name = 'PetHub Demo'
WHERE NOT EXISTS (
  SELECT 1 FROM products WHERE name = sample.name
);
