# PayFlow Architecture Documentation

PayFlow is a distributed payment orchestration platform demonstrated through the **Threadly** e-commerce application.

```mermaid
graph TD
    Client[Threadly E-Commerce Frontend] -->|REST / JSON| Gateway[API Gateway :3000]
    
    subgraph Core Services
        Gateway --> AuthSvc[Auth Service]
        Gateway --> ProductSvc[Product Service]
        Gateway --> OrderSvc[Order Service]
        Gateway --> PaymentSvc[Payment Service]
        Gateway --> NotifSvc[Notification Service]
        OrderSvc <--> InventorySvc[Inventory Service]
    end

    subgraph Orchestration & Storage
        PaymentSvc -->|Idempotency Lock / Check| Redis[(Redis :6379)]
        PaymentSvc -->|Provider Abstraction| Orchestrator[Payment Orchestrator]
        Orchestrator --> MockProv[Mock Payment Provider]
        Orchestrator -.-> RZP[Razorpay Adapter]
        Orchestrator -.-> Stripe[Stripe Adapter]
        
        PaymentSvc -->|Events| KafkaBus[Kafka Broker :9092]
        
        AuthSvc --> DB[(PostgreSQL :5432)]
        ProductSvc --> DB
        OrderSvc --> DB
        InventorySvc --> DB
        PaymentSvc --> DB
        LedgerSvc[Ledger Service] --> DB
        NotifSvc --> DB
    end

    subgraph Asynchronous Consumers
        KafkaBus -->|payment.success| OrderSvc
        KafkaBus -->|payment.success| LedgerSvc
        KafkaBus -->|payment.success| NotifSvc
        KafkaBus -->|payment.failed| OrderSvc
        KafkaBus -->|payment.failed| InventorySvc
        KafkaBus -->|payment.failed| NotifSvc
    end
```

## Service Responsibilities

1. **API Gateway (`api-gateway`)**:
   - Single point of entry on port 3000 (`/api/*`).
   - CORS, Request Logging with duration, Request ID injection (`X-Request-ID`).
   - Centralized authentication middleware (JWT validation).
   - Uniform error formatting and status translation.

2. **Auth Service (`auth-service`)**:
   - Customer, Admin, and Merchant registration and authentication.
   - Password hashing via `bcrypt`.
   - JWT issuance and verification.
   - User profile endpoints (`/api/auth/me`).

3. **Product Service (`product-service`)**:
   - Catalog management: lists, filters by category, search, sorting.
   - Product details retrieval merged with live inventory state.
   - Enforces integer currency (paise).

4. **Inventory Service (`inventory-service`)**:
   - Stock tracking with strict isolation: `available_quantity`, `reserved_quantity`, `sold_quantity`.
   - Atomic transactions for:
     - `reserveStock()`: Moves stock from `available` to `reserved`. Fails if insufficient stock.
     - `releaseStock()`: Moves stock from `reserved` back to `available`.
     - `confirmStock()`: Moves stock from `reserved` to `sold`.
   - Guarantees stock never falls below zero.

5. **Order Service (`order-service`)**:
   - Coordinates order lifecycle: `PENDING` -> `CONFIRMED` or `PAYMENT_FAILED` / `CANCELLED`.
   - Calculates server-side total amount based on database pricing.
   - Triggers inventory reservation on order placement.
   - Listens to Kafka `payment.success` and `payment.failed` to finalize order status.

6. **Payment Service (`payment-service`)**:
   - The primary orchestration engine.
   - Idempotency enforcement via Redis distributed keys (`idempotency:{key}`).
   - SHA-256 payload digest verification to reject key reuse with modified parameters.
   - Provider abstraction: dynamically delegates to `MockProvider`, `RazorpayProvider`, or `StripeProvider`.
   - Records every transaction attempt in `payment_attempts`.
   - Publishes payment lifecycle events to Kafka topics (`payment.created`, `payment.success`, `payment.failed`).

7. **Ledger Service (`ledger-service`)**:
   - Immutable financial record-keeping.
   - Creates double-entry-ready `ledger_entries` on every payment capture and refund.
   - Consumes Kafka events asynchronously to decouple financial book-keeping from checkout critical path.

8. **Notification Service (`notification-service`)**:
   - Consumes Kafka events (`payment.success`, `payment.failed`, `order.confirmed`).
   - Persists user notifications in Postgres (`notifications` table).
   - Serves notification feeds via `GET /api/notifications`.
