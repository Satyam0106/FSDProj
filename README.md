# PayFlow x Threadly — Payment Orchestration Platform & High-Fashion Storefront

PayFlow is a high-velocity **payment orchestration platform** demonstrated through **Threadly**, an editorial luxury e-commerce application.

```text
E-Commerce Frontend (React + Vite :5173)
                   ↓
      API Gateway (Express :3000)
                   ↓
      PayFlow Core Services
   (Auth, Products, Orders, Inventory)
                   ↓
      Payment Orchestrator
   (Redis Idempotency + Attempts)
                   ↓
        Mock Payment Provider
                   ↓
           Kafka Event Bus
                   ↓
      ┌────────────┼────────────┐
      ▼            ▼            ▼
Order Service  Ledger Service  Notification Service
```

## Highlights
1. **True Payment Orchestration**: Abstracts payment providers and manages attempts, states, and double-entry ledger records.
2. **Deterministic Redis Idempotency**: `Idempotency-Key` header with SHA-256 payload digest verification preventing duplicate charges.
3. **No Floating Point Money**: All prices and transactions stored strictly as 64-bit integer paise (`₹1,899.00 = 189900 paise`).
4. **Interactive Dev Console**: In-checkout split view with live telemetry, gateway latency, payload inspector, and instant outcome simulation (`SUCCESS`, `FAILED`, `TIMEOUT`).
5. **Event-Driven Architecture**: Kafka topics (`payment.success`, `payment.failed`, `order.confirmed`, `inventory.released`) decoupling critical path operations.

## Directory Structure
```text
.
├── backend/
│   ├── api-gateway/            # Unified entry point on :3000
│   ├── services/
│   │   ├── auth-service/       # JWT auth & user roles
│   │   ├── product-service/    # Catalog & search
│   │   ├── order-service/      # Order creation & state machine
│   │   ├── inventory-service/  # Atomic reserve/release/confirm stock
│   │   ├── payment-service/    # Orchestrator & provider adapters
│   │   ├── ledger-service/     # Double-entry financial records
│   │   └── notification-service/# Kafka-driven alerts
│   ├── shared/                 # Database, Redis, Kafka, types, errors, middleware
│   ├── infrastructure/         # Docker Compose configs for Postgres, Redis, Kafka
│   ├── prisma/                 # Schema & seed script
│   └── tests/                  # 35 automated integration tests
├── frontend/                   # React 18, Vite, TailwindCSS, React Router
├── docs/                       # Architecture, DB schema, API, Payment flow, Contracts
└── docker-compose.yml          # Postgres 16, Redis 7, Apache Kafka 3.7 (KRaft)
```

## Quick Start Instructions

### 1. Start Infrastructure
```bash
docker compose up -d
```

### 2. Setup Database & Seed Data
```bash
cd backend
npm install
npm run prisma:push
npm run seed
```

### 3. Run Backend (Port 3000)
```bash
npm run dev
```

### 4. Run Frontend (Port 5173)
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 5. Run Backend Integration Tests
```bash
cd backend
npm test
```
All 35 end-to-end tests will execute and verify idempotency, stock reservation/release, ledger creation, and failure simulation.

## Demo Credentials
- **Customer**: `rahul.sharma@payflowtest.dev` | `Password123!`
- **Merchant**: `merchant@threadly.dev` | `Password123!`
- **Admin**: `admin@payflow.dev` | `Admin123!`
