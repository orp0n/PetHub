# PetHub Database

## Architecture

This is an additive MySQL 8.0 / InnoDB target schema for the features found in the repository. It uses `utf8mb4`, foreign keys, explicit unique constraints, indexes, fixed-precision BDT amounts, and `created_at` / `updated_at` timestamps on mutable records. The schema contains no `DROP` statements and does not alter the existing JSON store.

The current backend is Express with `PetHub Backend/data/db.json` as its persistence layer. Routes synchronously load and rewrite that file; there is no SQL driver, ORM, SQL connection configuration, or migration runner in the project. The SQL files are therefore a designed target, **not an active backend integration**. Running them will not move or replace current application data. Do not point new SQL-backed routes at production until a reviewed migration/import and backup plan exists.

## Tables

- `roles`, `users`: one role per account; passwords are stored as hashes in the target schema. The current JSON backend instead stores plaintext passwords and accepts a client-supplied email header, so its authentication must be replaced with server-verified sessions/tokens before deployment.
- `pets`, `pet_images`, `adoption_listings`: owned pet profiles, separate image metadata/storage keys, and at most one active listing record per pet. Image bytes do not belong in SQL; store them in private object/file storage and persist an opaque storage key.
- `adoption_applications`, `adoption_application_events`, `user_favorites`: applicant and listing relationships, append-only status history, and the favorites many-to-many junction.
- `health_records`, `care_reminders`: vaccination/medication/visit records and scheduled reminder queue. The app currently stores a vaccination date on a personal pet and derives a due date; scheduled delivery is not implemented.
- `clinics`, `clinic_services`, `veterinarians`: clinics, their service rows, and clinic staff. Seeded ratings/review counts are static display data, not user reviews.
- `ai_conversations`, `ai_messages`, `scratch_checks`: chat transcript history, provider metadata, and the score-only scratch checks currently saved by the backend. No uploaded scratch photo is retained by the existing API.
- `product_categories`, `product_brands`, `products`: product catalog with normalized category/brand labels and inventory quantity.
- `carts`, `cart_items`, `orders`, `order_items`: current cart and order lines. Order lines retain the product name and price at purchase time; delivery address fields are order snapshots. Payment method is recorded only; there is no payment processor.
- `notifications`: supports user-targeted notifications and nullable recipients for system-wide announcements. The current JSON backend stores one global list, so user inbox isolation is a migration requirement.
- `newsletter_subscriptions`: unique subscriber email and subscription state; the current endpoint stores addresses but does not send email.

Not present because the source has no such workflows: community posts/comments, user reports, moderation queues, product/clinic reviews, appointments, or a shelter directory. Admin functionality is an overview plus listing deletion/order cancellation, not content-report moderation.

## Relationships And Integrity

- One-to-many: role to users; user to pets, listings, applications, orders and notifications; pet to images and health records; listing to applications; application to status events; clinic to veterinarians; cart to items; order to items; conversation to messages; category/brand to products.
- One-to-one: pet to adoption listing (a pet may be unlisted); user to their current cart and persisted AI conversation. Guest carts/conversations use a unique guest key instead.
- Many-to-many: users to adoption listings through `user_favorites`; clinics to named services through `clinic_services`.
- Orders snapshot recipient, address, item name and unit price to preserve historical checkout information when a user or catalog item changes.
- Most ownership/history foreign keys use `RESTRICT` to prevent accidental loss. Favorites and cart contents cascade with their owning row; product references in order history become `NULL` while the purchase snapshot remains.
- Sensitive user deletion should normally be a reviewed/anonymization workflow, not a cascade. Uploaded files should be validated, size-limited, stored outside the web root or in private object storage, and served through authorized URLs.

## Initialize A New Development Database

Install MySQL 8.0 and connect using a local account with permission to create the `pethub` database. Run these files in order against a new development database:

```sh
mysql -u YOUR_LOCAL_USER -p < database/schema.sql
mysql -u YOUR_LOCAL_USER -p pethub < database/seed.sql
```

`schema.sql` uses `CREATE DATABASE IF NOT EXISTS` and `CREATE TABLE IF NOT EXISTS`; it does not drop tables. `seed.sql` uses `INSERT IGNORE` with reserved high demo IDs so repeated runs do not update existing rows. It is intended for a clean development database, not production. Demo emails use the reserved `.test` domain and the same example-only password hash; replace these accounts before exposing any seeded database. Never reuse demo passwords or hashes.

## Backend Integration Status

No backend SQL connection or CRUD repository has been added: existing endpoints still read/write `PetHub Backend/data/db.json`. This boundary is intentional so adding files cannot silently migrate, overwrite, or strand the user's current data. Before switching storage, configure credentials outside source control, add a maintained MySQL driver and connection pool, implement parameterized repositories/transactions for each route group, and test the existing response contracts. In particular:

- Replace email-based identity (`x-user-email`, query/body email) with authenticated server-side identity and authorize ownership/admin actions.
- Hash passwords on registration and verify hashes on login; restrict role assignment and protect account reset.
- Import existing JSON records with stable ID mapping and validate row counts/references before switching reads.
- Move listing photos out of base64 JSON bodies to private file/object storage and store only `pet_images.storage_key`.
- Scope notifications by recipient, and generate application event rows for each status transition.
- Use transactions for adoption status changes, checkout/order creation, cart clearing and stock updates.
- Add validation for state transitions, quantities, enum values, dates and uploaded file types/sizes.

There is no SQL execution validation in this workspace because no MySQL client/server or database credentials are configured. The generated DDL targets MySQL 8.0; execute it first against a disposable local database before production use.