# PetHub Entity Relationship Diagram

```mermaid
erDiagram
  ROLES {
    SMALLINT id PK
    VARCHAR name UK
  }
  USERS {
    BIGINT id PK
    SMALLINT role_id FK
    VARCHAR email UK
    VARCHAR password_hash
    VARCHAR account_status
  }
  PETS {
    BIGINT id PK
    BIGINT owner_user_id FK
    VARCHAR name
    VARCHAR species
    VARCHAR breed
  }
  PET_IMAGES {
    BIGINT id PK
    BIGINT pet_id FK
    VARCHAR storage_key
    VARCHAR mime_type
  }
  ADOPTION_LISTINGS {
    BIGINT id PK
    BIGINT pet_id FK_UK
    BIGINT publisher_user_id FK
    VARCHAR listing_status
    VARCHAR city
  }
  ADOPTION_APPLICATIONS {
    BIGINT id PK
    BIGINT listing_id FK
    BIGINT applicant_user_id FK
    VARCHAR application_status
  }
  ADOPTION_APPLICATION_EVENTS {
    BIGINT id PK
    BIGINT application_id FK
    BIGINT changed_by_user_id FK
    VARCHAR new_status
  }
  USER_FAVORITES {
    BIGINT user_id PK_FK
    BIGINT listing_id PK_FK
  }
  CLINICS {
    BIGINT id PK
    VARCHAR name
    VARCHAR city
  }
  CLINIC_SERVICES {
    BIGINT clinic_id PK_FK
    VARCHAR service_name PK
  }
  VETERINARIANS {
    BIGINT id PK
    BIGINT clinic_id FK
    VARCHAR full_name
    VARCHAR specialty
  }
  HEALTH_RECORDS {
    BIGINT id PK
    BIGINT pet_id FK
    BIGINT clinic_id FK
    VARCHAR record_type
    DATE due_on
  }
  CARE_REMINDERS {
    BIGINT id PK
    BIGINT pet_id FK
    BIGINT health_record_id FK
    DATETIME reminder_at
  }
  AI_CONVERSATIONS {
    BIGINT id PK
    BIGINT user_id FK_UK
    VARCHAR guest_key UK
    VARCHAR provider
  }
  AI_MESSAGES {
    BIGINT id PK
    BIGINT conversation_id FK
    VARCHAR speaker
    TEXT message_text
  }
  SCRATCH_CHECKS {
    BIGINT id PK
    BIGINT user_id FK
    BIGINT pet_id FK
    DECIMAL score
  }
  PRODUCT_CATEGORIES {
    SMALLINT id PK
    VARCHAR name UK
  }
  PRODUCT_BRANDS {
    SMALLINT id PK
    VARCHAR name UK
  }
  PRODUCTS {
    BIGINT id PK
    SMALLINT category_id FK
    SMALLINT brand_id FK
    DECIMAL price
    INT stock_quantity
  }
  CARTS {
    BIGINT id PK
    BIGINT user_id FK_UK
    VARCHAR guest_key UK
  }
  CART_ITEMS {
    BIGINT id PK
    BIGINT cart_id FK
    BIGINT product_id FK
    SMALLINT quantity
  }
  ORDERS {
    BIGINT id PK
    BIGINT user_id FK
    VARCHAR order_number UK
    DECIMAL total_amount
  }
  ORDER_ITEMS {
    BIGINT id PK
    BIGINT order_id FK
    BIGINT product_id FK
    VARCHAR product_name_snapshot
    DECIMAL unit_price
  }
  NOTIFICATIONS {
    BIGINT id PK
    BIGINT recipient_user_id FK
    VARCHAR notification_type
    DATETIME read_at
  }
  NEWSLETTER_SUBSCRIPTIONS {
    BIGINT id PK
    VARCHAR email UK
    VARCHAR subscription_status
  }

  ROLES ||--o{ USERS : assigns
  USERS ||--o{ PETS : owns
  PETS ||--o{ PET_IMAGES : has
  PETS ||--o| ADOPTION_LISTINGS : listed_as
  USERS ||--o{ ADOPTION_LISTINGS : publishes
  ADOPTION_LISTINGS ||--o{ ADOPTION_APPLICATIONS : receives
  USERS ||--o{ ADOPTION_APPLICATIONS : submits
  ADOPTION_APPLICATIONS ||--o{ ADOPTION_APPLICATION_EVENTS : records
  USERS o|--o{ ADOPTION_APPLICATION_EVENTS : changes
  USERS ||--o{ USER_FAVORITES : saves
  ADOPTION_LISTINGS ||--o{ USER_FAVORITES : saved_by
  CLINICS ||--o{ CLINIC_SERVICES : offers
  CLINICS ||--o{ VETERINARIANS : employs
  PETS ||--o{ HEALTH_RECORDS : has
  CLINICS o|--o{ HEALTH_RECORDS : records
  PETS ||--o{ CARE_REMINDERS : needs
  HEALTH_RECORDS o|--o{ CARE_REMINDERS : schedules
  USERS o|--o| AI_CONVERSATIONS : owns
  AI_CONVERSATIONS ||--o{ AI_MESSAGES : contains
  USERS o|--o{ SCRATCH_CHECKS : requests
  PETS o|--o{ SCRATCH_CHECKS : concerns
  PRODUCT_CATEGORIES ||--o{ PRODUCTS : classifies
  PRODUCT_BRANDS ||--o{ PRODUCTS : brands
  USERS o|--o| CARTS : owns
  CARTS ||--o{ CART_ITEMS : contains
  PRODUCTS ||--o{ CART_ITEMS : selected_in
  USERS o|--o{ ORDERS : places
  ORDERS ||--|{ ORDER_ITEMS : contains
  PRODUCTS o|--o{ ORDER_ITEMS : snapshot_of
  USERS o|--o{ NOTIFICATIONS : receives
```

`USER_FAVORITES` is the junction table for the many-to-many user/listing relationship. `CLINIC_SERVICES` is a clinic-to-service junction; service names are kept as row values because the current app has no separate service catalog. Nullable user references on carts, orders, conversations, checks, and notifications support guest or system-generated records. Deletion behavior and constraints are defined in [schema.sql](schema.sql).