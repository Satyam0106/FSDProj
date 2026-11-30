# PayFlow Backend — Distributed Payment Orchestrator

The high-velocity payment orchestration backend powering **Threadly E-Commerce**.

## Architecture & Technology Stack
- **Runtime:** Node.js (TypeScript strictly)
- **API Framework:** Express.js
- **Database:** PostgreSQL with Prisma ORM
- **In-Memory Store & Idempotency:** Redis
- **Event Bus:** Apache Kafka (KRaft mode) & asynchronous event listeners
- **Containerization:** Docker & Docker Compose
- **Validation & Auth:** Zod, JWT, bcrypt

## Microservice Responsibilities
- **API Gateway (`api-gateway/`)**: Single public entry on `:3000`, CORS, request logging, request IDs, error formatting.
- **Auth Service (`services/auth-service/`)**: JWT tokens, bcrypt password hashing, customer/merchant/admin roles.
- **Product Service (`services/product-service/`)**: Catalog with filters, search, integer paise pricing.
- **Inventory Service (`services/inventory-service/`)**: Stock isolation (`available`, `reserved`, `sold`), atomic reserve/release/confirm methods.
- **Payment Service (`services/payment-service/`)**: Provider abstraction (`MockProvider`, `RazorpayProvider`, `StripeProvider`), Redis idempotency check (`idempotency:{key}`), payment attempts logging.
- **Ledger Service (`services/ledger-service/`)**: Immutable financial record-keeping (`PAYMENT_CAPTURED`, `REFUND`), Kafka consumer.
- **Notification Service (`services/notification-service/`)**: User notification alerts on payment events, unread count badge.

## Quick Start
```bash
# 1. Start Docker Infrastructure (Postgres, Redis, Kafka)
docker compose up -d

# 2. Install dependencies & initialize database
npm install
npm run prisma:push
npm run seed

# 3. Run Backend Server
npm run dev

# 4. Run Test Suite
npm test
```
