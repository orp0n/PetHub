-- PetHub seed data for PostgreSQL / Neon
-- Run after schema.sql. Uses ON CONFLICT DO NOTHING instead of INSERT IGNORE.

BEGIN;

INSERT INTO roles (id, name, description) VALUES
  (1, 'Customer', 'Pet owner, adopter, or store customer'),
  (2, 'Admin', 'PetHub administrator')
ON CONFLICT DO NOTHING;

-- Example-only bcrypt hash. Replace through the application when creating real accounts.
INSERT INTO users (id, role_id, full_name, email, phone, password_hash, address) VALUES
  (910001, 1, 'Nadia Rahman', 'nadia.owner@example.test', '01711110001', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Dhanmondi, Dhaka'),
  (910002, 1, 'Arif Hasan', 'arif.adopter@example.test', '01711110002', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Uttara, Dhaka'),
  (910003, 2, 'PetHub Demo Admin', 'admin@example.test', NULL, '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO pets (id, owner_user_id, name, species, breed, sex, approximate_age, notes) VALUES
  (910001, 910001, 'Mithu', 'Cats', 'Persian mix', 'female', '1 yr 2 mo', 'Gentle and litter trained; demo record.'),
  (910002, 910001, 'Bruno', 'Dogs', 'German Shepherd', 'male', '2 yr', 'Calm with people; demo record.')
ON CONFLICT DO NOTHING;

INSERT INTO adoption_listings
  (id, pet_id, publisher_user_id, city, area, shelter_name, health_summary, description, listing_status, published_at)
VALUES
  (910001, 910001, 910001, 'Dhaka', 'Dhanmondi', 'Paws Dhaka', 'Vaccinated, spayed', 'Gentle and litter trained. Loves sunny windows and being brushed.', 'published', CURRENT_TIMESTAMP),
  (910002, 910002, 910001, 'Dhaka', 'Uttara', 'Care & Rescue', 'Vaccinated, neutered', 'Calm with people and needs regular walks.', 'published', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

INSERT INTO adoption_applications
  (id, listing_id, applicant_user_id, applicant_name, contact_phone, contact_address, message, application_status)
VALUES
  (910001, 910001, 910002, 'Arif Hasan', '01711110002', 'Uttara, Dhaka', 'I would like to arrange a visit and learn about Mithu.', 'pending')
ON CONFLICT DO NOTHING;

INSERT INTO adoption_application_events
  (id, application_id, changed_by_user_id, previous_status, new_status, note)
VALUES
  (910001, 910001, 910002, NULL, 'pending', 'Application submitted.')
ON CONFLICT DO NOTHING;

INSERT INTO user_favorites (user_id, listing_id) VALUES (910002, 910001)
ON CONFLICT DO NOTHING;

INSERT INTO clinics (id, name, city, area, phone, opening_hours, consultation_fee) VALUES
  (910001, 'Dhaka Pet Hospital', 'Dhaka', 'Dhanmondi', '+8801711000111', '9:00-21:00', 500.00)
ON CONFLICT DO NOTHING;

INSERT INTO clinic_services (clinic_id, service_name) VALUES
  (910001, 'Vaccination'), (910001, 'Surgery'), (910001, 'Emergency')
ON CONFLICT DO NOTHING;

INSERT INTO veterinarians (id, clinic_id, full_name, specialty, years_experience, consultation_fee) VALUES
  (910001, 910001, 'Dr. Farhana Rahman', 'Veterinary surgeon', 12, 800.00)
ON CONFLICT DO NOTHING;

INSERT INTO health_records (id, pet_id, clinic_id, record_type, title, recorded_on, due_on, notes) VALUES
  (910001, 910001, 910001, 'vaccination', 'Annual booster', '2026-11-02', '2027-11-02', 'Sample vaccination record.')
ON CONFLICT DO NOTHING;

INSERT INTO care_reminders (id, pet_id, health_record_id, reminder_at, reminder_status) VALUES
  (910001, 910001, 910001, '2027-10-19 09:00:00', 'pending')
ON CONFLICT DO NOTHING;

INSERT INTO product_categories (id, name) VALUES
  (1, 'Food'), (2, 'Toys'), (3, 'Health')
ON CONFLICT DO NOTHING;

INSERT INTO product_brands (id, name) VALUES
  (1, 'PetNutri'), (2, 'PlayPaws'), (3, 'VetCare')
ON CONFLICT DO NOTHING;

INSERT INTO products (id, category_id, brand_id, name, description, price, compare_at_price, stock_quantity) VALUES
  (910001, 1, 1, 'Adult Chicken Dry Food 3kg', 'Complete daily food for adult dogs.', 2450.00, 2900.00, 24),
  (910002, 2, 2, 'Rope Tug Toy', 'Cotton rope toy for tug and fetch.', 420.00, 520.00, 55),
  (910003, 3, 3, 'Tick & Flea Shampoo 500ml', 'Pet shampoo for dogs and cats over three months.', 650.00, 750.00, 60)
ON CONFLICT DO NOTHING;

INSERT INTO carts (id, user_id, coupon_code) VALUES (910001, 910002, 'PETHUB10')
ON CONFLICT DO NOTHING;
INSERT INTO cart_items (id, cart_id, product_id, quantity) VALUES (910001, 910001, 910002, 1)
ON CONFLICT DO NOTHING;

INSERT INTO orders
  (id, order_number, user_id, recipient_name, recipient_phone, delivery_address, delivery_city,
   delivery_method, payment_method, order_status, subtotal, discount_amount, shipping_amount, total_amount)
VALUES
  (910001, 'PH-DEMO-0001', 910002, 'Arif Hasan', '01711110002', 'Uttara, Dhaka', 'Dhaka',
   'standard', 'cod', 'placed', 420.00, 0.00, 80.00, 500.00)
ON CONFLICT DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, product_name_snapshot, unit_price, quantity)
VALUES (910001, 910001, 910002, 'Rope Tug Toy', 420.00, 1)
ON CONFLICT DO NOTHING;

INSERT INTO notifications (id, recipient_user_id, notification_type, title, body) VALUES
  (910001, 910002, 'adoption', 'Adoption request received', 'Your sample application for Mithu is pending.'),
  (910002, 910001, 'health', 'Vaccination reminder', 'Mithu has a sample booster reminder scheduled.')
ON CONFLICT DO NOTHING;

INSERT INTO ai_conversations (id, user_id, provider) VALUES (910001, 910002, 'rule_based')
ON CONFLICT DO NOTHING;
INSERT INTO ai_messages (id, conversation_id, speaker, message_text) VALUES
  (910001, 910001, 'user', 'How often should I vaccinate my pet?'),
  (910002, 910001, 'assistant', 'Follow your veterinarian''s schedule and keep each vaccination date in the pet health record.')
ON CONFLICT DO NOTHING;

INSERT INTO scratch_checks (id, user_id, pet_id, score) VALUES (910001, 910001, 910001, 0.58)
ON CONFLICT DO NOTHING;

INSERT INTO newsletter_subscriptions (id, email) VALUES (910001, 'petlover@example.test')
ON CONFLICT DO NOTHING;

COMMIT;