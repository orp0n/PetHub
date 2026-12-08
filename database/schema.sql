-- PetHub normalized schema for XAMPP MySQL / MariaDB.
-- Select the target database before importing this file through phpMyAdmin.
-- Requires MySQL 8.0.16+ or MariaDB 10.2.7+ for enforced CHECK constraints and JSON.

CREATE TABLE IF NOT EXISTS roles (
  id SMALLINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(40) NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_roles_name UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS users (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  role_id SMALLINT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(32) NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_data_url MEDIUMTEXT NULL,
  address VARCHAR(500) NULL,
  account_status VARCHAR(24) NOT NULL DEFAULT 'active',
  email_verified_at TIMESTAMP NULL,
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT uq_users_phone UNIQUE (phone),
  CONSTRAINT ck_users_account_status CHECK (account_status IN ('active', 'suspended', 'deletion_pending')),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX ix_users_role_status ON users (role_id, account_status);

CREATE TABLE IF NOT EXISTS pets (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  owner_user_id BIGINT NULL,
  name VARCHAR(100) NOT NULL,
  species VARCHAR(60) NOT NULL,
  breed VARCHAR(100) NOT NULL DEFAULT 'Mixed',
  sex VARCHAR(16) NOT NULL DEFAULT 'unknown',
  approximate_age VARCHAR(40) NULL,
  notes TEXT NULL,
  pet_status VARCHAR(16) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_pets_sex CHECK (sex IN ('female', 'male', 'unknown')),
  CONSTRAINT ck_pets_status CHECK (pet_status IN ('active', 'deceased')),
  CONSTRAINT fk_pets_owner FOREIGN KEY (owner_user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX ix_pets_owner_status ON pets (owner_user_id, pet_status);
CREATE INDEX ix_pets_species ON pets (species);

CREATE TABLE IF NOT EXISTS pet_images (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pet_id BIGINT NOT NULL,
  storage_key VARCHAR(500) NULL,
  image_data_url LONGTEXT NULL,
  mime_type VARCHAR(100) NOT NULL,
  byte_size BIGINT NULL,
  alt_text VARCHAR(255) NULL,
  display_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pet_images_pet FOREIGN KEY (pet_id) REFERENCES pets (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX ix_pet_images_pet_order ON pet_images (pet_id, display_order);

CREATE TABLE IF NOT EXISTS adoption_listings (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pet_id BIGINT NOT NULL,
  publisher_user_id BIGINT NOT NULL,
  city VARCHAR(100) NOT NULL,
  area VARCHAR(120) NULL,
  shelter_name VARCHAR(160) NULL,
  health_summary VARCHAR(500) NULL,
  description TEXT NOT NULL,
  display_gradient JSON NULL,
  listing_status VARCHAR(24) NOT NULL DEFAULT 'published',
  published_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_adoption_listings_pet UNIQUE (pet_id),
  CONSTRAINT ck_adoption_listings_status CHECK (listing_status IN ('pending', 'published', 'paused', 'adopted', 'withdrawn')),
  CONSTRAINT fk_adoption_listings_pet FOREIGN KEY (pet_id) REFERENCES pets (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_adoption_listings_publisher FOREIGN KEY (publisher_user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX ix_adoption_listings_browse ON adoption_listings (listing_status, city, created_at);
CREATE INDEX ix_adoption_listings_publisher ON adoption_listings (publisher_user_id, listing_status);

CREATE TABLE IF NOT EXISTS adoption_applications (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  listing_id BIGINT NOT NULL,
  applicant_user_id BIGINT NOT NULL,
  applicant_name VARCHAR(120) NOT NULL,
  contact_phone VARCHAR(32) NOT NULL,
  contact_address VARCHAR(500) NOT NULL,
  message TEXT NULL,
  application_status VARCHAR(24) NOT NULL DEFAULT 'pending',
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_adoption_applications_status CHECK (application_status IN ('pending', 'approved', 'rejected', 'withdrawn')),
  CONSTRAINT fk_adoption_applications_listing FOREIGN KEY (listing_id) REFERENCES adoption_listings (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_adoption_applications_applicant FOREIGN KEY (applicant_user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX ix_adoption_applications_listing_status ON adoption_applications (listing_id, application_status, created_at);
CREATE INDEX ix_adoption_applications_applicant ON adoption_applications (applicant_user_id, created_at);

CREATE TABLE IF NOT EXISTS adoption_application_events (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  application_id BIGINT NOT NULL,
  changed_by_user_id BIGINT NULL,
  previous_status VARCHAR(24) NULL,
  new_status VARCHAR(24) NOT NULL,
  note VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_application_events_prev CHECK (previous_status IS NULL OR previous_status IN ('pending', 'approved', 'rejected', 'withdrawn')),
  CONSTRAINT ck_application_events_new CHECK (new_status IN ('pending', 'approved', 'rejected', 'withdrawn')),
  CONSTRAINT fk_application_events_application FOREIGN KEY (application_id) REFERENCES adoption_applications (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_application_events_actor FOREIGN KEY (changed_by_user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
);
CREATE INDEX ix_application_events_history ON adoption_application_events (application_id, created_at);

CREATE TABLE IF NOT EXISTS user_favorites (
  user_id BIGINT NOT NULL,
  listing_id BIGINT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, listing_id),
  CONSTRAINT fk_user_favorites_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_user_favorites_listing FOREIGN KEY (listing_id) REFERENCES adoption_listings (id)
    ON UPDATE CASCADE ON DELETE CASCADE
);
CREATE INDEX ix_user_favorites_listing ON user_favorites (listing_id);

CREATE TABLE IF NOT EXISTS clinics (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  city VARCHAR(100) NOT NULL,
  area VARCHAR(120) NULL,
  address VARCHAR(500) NULL,
  phone VARCHAR(32) NULL,
  opening_hours VARCHAR(160) NULL,
  consultation_fee DECIMAL(10,2) NULL,
  average_rating DECIMAL(2,1) NOT NULL DEFAULT 0,
  review_count INT UNSIGNED NOT NULL DEFAULT 0,
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX ix_clinics_city_area_active ON clinics (city, area, is_active);

CREATE TABLE IF NOT EXISTS clinic_services (
  clinic_id BIGINT NOT NULL,
  service_name VARCHAR(100) NOT NULL,
  PRIMARY KEY (clinic_id, service_name),
  CONSTRAINT fk_clinic_services_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS veterinarians (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  clinic_id BIGINT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  specialty VARCHAR(120) NULL,
  years_experience SMALLINT NULL,
  consultation_fee DECIMAL(10,2) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_veterinarians_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX ix_veterinarians_clinic ON veterinarians (clinic_id);

CREATE TABLE IF NOT EXISTS health_records (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pet_id BIGINT NOT NULL,
  clinic_id BIGINT NULL,
  record_type VARCHAR(24) NOT NULL,
  title VARCHAR(160) NOT NULL,
  recorded_on DATE NOT NULL,
  due_on DATE NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_health_records_type CHECK (record_type IN ('vaccination', 'medication', 'visit', 'other')),
  CONSTRAINT fk_health_records_pet FOREIGN KEY (pet_id) REFERENCES pets (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_health_records_clinic FOREIGN KEY (clinic_id) REFERENCES clinics (id)
    ON UPDATE CASCADE ON DELETE SET NULL
);
CREATE INDEX ix_health_records_pet_date ON health_records (pet_id, recorded_on);
CREATE INDEX ix_health_records_due ON health_records (due_on);

CREATE TABLE IF NOT EXISTS care_reminders (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  pet_id BIGINT NOT NULL,
  health_record_id BIGINT NULL,
  reminder_at TIMESTAMP NOT NULL,
  reminder_status VARCHAR(24) NOT NULL DEFAULT 'pending',
  sent_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_care_reminders_status CHECK (reminder_status IN ('pending', 'sent', 'dismissed', 'cancelled')),
  CONSTRAINT fk_care_reminders_pet FOREIGN KEY (pet_id) REFERENCES pets (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_care_reminders_record FOREIGN KEY (health_record_id) REFERENCES health_records (id)
    ON UPDATE CASCADE ON DELETE SET NULL
);
CREATE INDEX ix_care_reminders_queue ON care_reminders (reminder_status, reminder_at);
CREATE INDEX ix_care_reminders_pet ON care_reminders (pet_id, reminder_at);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NULL,
  guest_key VARCHAR(191) NULL,
  provider VARCHAR(24) NOT NULL DEFAULT 'rule_based',
  conversation_status VARCHAR(16) NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_ai_conversations_user UNIQUE (user_id),
  CONSTRAINT uq_ai_conversations_guest UNIQUE (guest_key),
  CONSTRAINT ck_ai_conversations_provider CHECK (provider IN ('gemini', 'rule_based')),
  CONSTRAINT ck_ai_conversations_status CHECK (conversation_status IN ('open', 'closed')),
  CONSTRAINT chk_ai_conversation_owner CHECK (
    (user_id IS NOT NULL AND guest_key IS NULL) OR
    (user_id IS NULL AND guest_key IS NOT NULL)
  ),
  CONSTRAINT fk_ai_conversations_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  conversation_id BIGINT NOT NULL,
  speaker VARCHAR(16) NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_ai_messages_speaker CHECK (speaker IN ('user', 'assistant')),
  CONSTRAINT fk_ai_messages_conversation FOREIGN KEY (conversation_id) REFERENCES ai_conversations (id)
    ON UPDATE CASCADE ON DELETE CASCADE
);
CREATE INDEX ix_ai_messages_history ON ai_messages (conversation_id, created_at);

CREATE TABLE IF NOT EXISTS scratch_checks (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NULL,
  pet_id BIGINT NULL,
  score DECIMAL(3,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_scratch_checks_score CHECK (score >= 0 AND score <= 1),
  CONSTRAINT fk_scratch_checks_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_scratch_checks_pet FOREIGN KEY (pet_id) REFERENCES pets (id)
    ON UPDATE CASCADE ON DELETE SET NULL
);
CREATE INDEX ix_scratch_checks_user_date ON scratch_checks (user_id, created_at);
CREATE INDEX ix_scratch_checks_pet_date ON scratch_checks (pet_id, created_at);

CREATE TABLE IF NOT EXISTS product_categories (
  id SMALLINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  CONSTRAINT uq_product_categories_name UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS product_brands (
  id SMALLINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  CONSTRAINT uq_product_brands_name UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS products (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  category_id SMALLINT NOT NULL,
  brand_id SMALLINT NOT NULL,
  name VARCHAR(180) NOT NULL,
  description TEXT NULL,
  price DECIMAL(10,2) NOT NULL,
  compare_at_price DECIMAL(10,2) NULL,
  image_url TEXT NULL,
  accent_colors JSON NULL,
  average_rating DECIMAL(2,1) NOT NULL DEFAULT 0,
  review_count INT UNSIGNED NOT NULL DEFAULT 0,
  stock_quantity INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_products_price CHECK (price >= 0),
  CONSTRAINT chk_products_compare_price CHECK (compare_at_price IS NULL OR compare_at_price >= price),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES product_categories (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_products_brand FOREIGN KEY (brand_id) REFERENCES product_brands (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX ix_products_category_active_price ON products (category_id, is_active, price);
CREATE INDEX ix_products_brand ON products (brand_id);

CREATE TABLE IF NOT EXISTS carts (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NULL,
  guest_key VARCHAR(191) NULL,
  coupon_code VARCHAR(40) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_carts_user UNIQUE (user_id),
  CONSTRAINT uq_carts_guest UNIQUE (guest_key),
  CONSTRAINT chk_cart_owner CHECK (
    (user_id IS NOT NULL AND guest_key IS NULL) OR
    (user_id IS NULL AND guest_key IS NOT NULL)
  ),
  CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cart_items (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cart_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity SMALLINT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_cart_items_product UNIQUE (cart_id, product_id),
  CONSTRAINT chk_cart_item_quantity CHECK (quantity BETWEEN 1 AND 99),
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX ix_cart_items_product ON cart_items (product_id);

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL,
  user_id BIGINT NULL,
  recipient_name VARCHAR(120) NOT NULL,
  recipient_phone VARCHAR(32) NOT NULL,
  delivery_address VARCHAR(500) NOT NULL,
  delivery_city VARCHAR(100) NOT NULL,
  delivery_method VARCHAR(16) NOT NULL DEFAULT 'standard',
  payment_method VARCHAR(16) NOT NULL DEFAULT 'cod',
  order_status VARCHAR(16) NOT NULL DEFAULT 'placed',
  subtotal DECIMAL(10,2) NOT NULL,
  discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  shipping_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  placed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_orders_order_number UNIQUE (order_number),
  CONSTRAINT ck_orders_method CHECK (delivery_method IN ('standard', 'express')),
  CONSTRAINT ck_orders_payment CHECK (payment_method IN ('cod', 'bkash', 'nagad', 'card')),
  CONSTRAINT ck_orders_status CHECK (order_status IN ('placed', 'cancelled')),
  CONSTRAINT chk_orders_amounts CHECK (
    subtotal >= 0 AND discount_amount >= 0 AND shipping_amount >= 0 AND total_amount >= 0
  ),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
);
CREATE INDEX ix_orders_user_date ON orders (user_id, placed_at);
CREATE INDEX ix_orders_status_date ON orders (order_status, placed_at);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  product_id BIGINT NULL,
  product_name_snapshot VARCHAR(180) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  quantity SMALLINT NOT NULL,
  accent_colors_snapshot JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_order_items_values CHECK (unit_price >= 0 AND quantity > 0),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id)
    ON UPDATE CASCADE ON DELETE SET NULL
);
CREATE INDEX ix_order_items_order ON order_items (order_id);
CREATE INDEX ix_order_items_product ON order_items (product_id);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  recipient_user_id BIGINT NULL,
  notification_type VARCHAR(24) NOT NULL DEFAULT 'system',
  title VARCHAR(180) NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_notifications_type CHECK (notification_type IN ('adoption', 'health', 'system')),
  CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
);
CREATE INDEX ix_notifications_inbox ON notifications (recipient_user_id, read_at, created_at);

CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL,
  subscription_status VARCHAR(16) NOT NULL DEFAULT 'active',
  subscribed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_newsletter_email UNIQUE (email),
  CONSTRAINT ck_newsletter_status CHECK (subscription_status IN ('active', 'unsubscribed'))
);
CREATE INDEX ix_newsletter_status ON newsletter_subscriptions (subscription_status);

-- Migration ledger lets the backend apply its SQL migrations exactly once.
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(191) NOT NULL PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO schema_migrations (version) VALUES ('000_normalized_schema');