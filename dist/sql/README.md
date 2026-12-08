# PetHub feature query examples

These parameterized MySQL/MariaDB examples target the normalized tables in
`database/schema.sql`. The API uses the same tables but may combine statements
inside transactions and reshape results to match its response format.

The `?` markers are prepared-statement parameters. Run `npm run build` to copy
these source files into `dist/sql/`; the build script does not copy or delete
any other files in `dist`.

- `01-auth-profile.sql` — accounts and profiles
- `02-adoption-listings.sql` — listing search, detail, publishing
- `03-adoption-applications.sql` — adoption requests and status history
- `04-favorites.sql` — saved listings
- `05-pets-health-care.sql` — personal pets, health records, reminders
- `06-veterinary-clinics.sql` — clinics, services, veterinarians
- `07-ai-assistant.sql` — conversation history and scratch checks
- `08-product-catalog.sql` — product browsing
- `09-cart-coupons.sql` — cart management and coupon
- `10-orders-checkout.sql` — checkout, history, cancellation
- `11-notifications.sql` — user inbox
- `12-newsletter.sql` — newsletter subscriptions
- `13-admin-dashboard.sql` — admin overview
