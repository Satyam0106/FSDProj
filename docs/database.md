# PayFlow Database Schema Documentation

PayFlow utilizes PostgreSQL as the primary relational datastore with Prisma ORM.

## Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ orders : places
    users ||--o{ notifications : receives
    products ||--|| inventory : tracks
    products ||--o{ order_items : includes
    orders ||--|{ order_items : contains
    orders ||--o{ payments : generates
    payments ||--o{ payment_attempts : logs
    payments ||--o{ ledger_entries : records

    users {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role "CUSTOMER | ADMIN | MERCHANT"
        timestamp created_at
        timestamp updated_at
    }

    products {
        uuid id PK
        string name
        string description
        integer price "in paise (e.g. 199900 = ₹1999.00)"
        string currency "INR"
        string image_url
        string category
        timestamp created_at
        timestamp updated_at
    }

    inventory {
        uuid id PK
        uuid product_id FK,UK
        integer available_quantity
        integer reserved_quantity
        integer sold_quantity
        timestamp updated_at
    }

    orders {
        uuid id PK
        uuid user_id FK
        integer total_amount "in paise"
        string currency "INR"
        enum status "PENDING | PAYMENT_PENDING | CONFIRMED | PAYMENT_FAILED | CANCELLED"
        json shipping_address
        timestamp created_at
        timestamp updated_at
    }

    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        integer quantity
        integer unit_price "in paise"
    }

    payments {
        uuid id PK
        uuid order_id FK
        uuid user_id FK
        integer amount "in paise"
        string currency "INR"
        enum status "CREATED | PROCESSING | AUTHORIZED | CAPTURED | FAILED | REFUNDED"
        string provider "MOCK | RAZORPAY | STRIPE"
        string idempotency_key
        string transaction_hash
        timestamp created_at
        timestamp updated_at
    }

    payment_attempts {
        uuid id PK
        uuid payment_id FK
        string provider
        integer attempt_number
        string status "INITIATED | SUCCESS | FAILED | TIMEOUT"
        string provider_reference
        string error_code
        timestamp created_at
    }

    ledger_entries {
        uuid id PK
        uuid payment_id FK
        enum entry_type "PAYMENT_CAPTURED | REFUND"
        integer amount "in paise"
        string currency "INR"
        string reference
        timestamp created_at
    }

    notifications {
        uuid id PK
        uuid user_id FK
        uuid order_id FK
        enum type "PAYMENT_SUCCESS | PAYMENT_FAILED | ORDER_CONFIRMED | ORDER_CANCELLED"
        string message
        string status "UNREAD | READ"
        timestamp created_at
    }
```

## Key Rules & Constraints
1. **No Floating Point Money**: Prices, totals, amounts, and ledger values are stored as 64-bit integer paise.
2. **UUID Primary Keys**: Every table uses PostgreSQL `uuid_generate_v4()` / `@default(uuid())`.
3. **Inventory Isolation**: `available_quantity`, `reserved_quantity`, and `sold_quantity` are non-negative constraints enforced via PostgreSQL CHECK constraints and Prisma transaction logic.
4. **Foreign Key Integrity**: Cascade deletes are guarded to prevent accidental loss of financial audits or ledger traces.
