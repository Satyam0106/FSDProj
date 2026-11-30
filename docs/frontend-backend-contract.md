# PayFlow x Threadly — Frontend-Backend Contract

This document defines the formal API contract between the **Threadly E-Commerce Frontend** and the **PayFlow Payment Orchestration Backend**.

---

## 1. Architectural Overview & Conventions

### 1.1 Base URL
All client requests route through the centralized API Gateway:
```text
VITE_API_URL=http://localhost:3000/api
```

### 1.2 Currency & Monetary Precision
- **Backend Representation:** All monetary values are represented strictly as 64-bit integers in the smallest currency unit (**paise** for INR: `₹1.00 = 100 paise`). Floating-point numbers are prohibited in arithmetic and database storage.
- **Frontend Representation:** Formatted as standard Indian Rupee currency strings (`₹XX,XXX.XX` or `₹X,XXX`) for UI display.

### 1.3 Standard Response Formats

#### Success Response Envelope (`HTTP 200 / 201`)
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

#### Error Response Envelope (`HTTP 4xx / 5xx`)
```json
{
  "success": false,
  "error": {
    "code": "PAYMENT_FAILED",
    "message": "Payment provider declined the transaction",
    "details": {}
  }
}
```

### 1.4 Standard Headers
| Header | Description | Mandatory On |
|---|---|---|
| `Content-Type` | `application/json` | All mutating requests (`POST`, `PUT`, `PATCH`) |
| `Authorization` | `Bearer <JWT_TOKEN>` | All authenticated routes |
| `Idempotency-Key` | Unique request UUID (`ord_..._pay`) | `POST /api/payments` |
| `X-Request-ID` | Tracing UUID | Injected by Gateway / Client |

---

## 2. Frontend Pages & Interaction Flows

### Page 1: Login (`/login`)
- **UI Components:** Email input, password input, Remember Me toggle, Submit button, Link to Register, Demo Credentials Quick-Fill buttons.
- **API Call:** `POST /api/auth/login`
- **Actions on Success:** Store JWT access token in `localStorage`, set AuthContext user state, redirect to previous URL or `/products`.

### Page 2: Register (`/register`)
- **UI Components:** Name input, email input, password input, role selector (`CUSTOMER`), Submit button, Link to Login.
- **API Call:** `POST /api/auth/register`
- **Actions on Success:** Store JWT, set user state, redirect to `/products`.

### Page 3: Products Catalog / Home (`/` or `/products`)
- **UI Components:**
  - Top Navigation Bar (Logo, Category Tabs: All, Men, Women, New Arrivals).
  - Editorial Hero Banner ("Style That Moves With You - Spring '25 Edit").
  - Filter chips (All, T-Shirts, Hoodies, Jackets, Jeans, Shoes).
  - Sort dropdown (Popular, Price: Low to High, Price: High to Low, Newest).
  - 2-Column Responsive Product Grid with aspect ratio (3:4) cards, item count badge (`12 Items • INR CATALOG`), price, category, stock badge.
  - Quick "Add to Bag" action.
- **API Call:** `GET /api/products?category=...&sort=...&search=...`

### Page 4: Product Details (`/products/:id`)
- **UI Components:**
  - High-res multi-image gallery with snap carousel slider.
  - Badges: `BEST SELLER`, `PAYFLOW FAST`, `SKU: THRD-420-BEI`.
  - Title, rating (`4.8 (184 reviews)`), price (`₹1,999`), MRP (`₹3,499`), discount (`43% OFF`).
  - PayFlow Direct Checkout sandbox indicator.
  - Color selector (Desert Beige, Obsidian Black, etc.).
  - Size picker (S, M, L, XL, XXL).
  - Live inventory stock indicator (`In Stock`, `Only 3 left`, `Out of Stock`).
  - Accordion: Fabric details (420 GSM French Terry), Shipping & Returns.
  - Sticky bottom action bar: "Add to Bag" and "Buy Now with PayFlow".
- **API Call:** `GET /api/products/:id` (returns product info with real-time available inventory).

### Page 5: Shopping Cart (`/cart`)
- **UI Components:**
  - Free Shipping Progress Tracker (`Add ₹502 more for Free Express Delivery`).
  - Cart line items list (product thumbnail, title, color/size attributes, unit price in INR, quantity stepper `+ / -`, remove item `delete` button).
  - Promo Code input (`PAYFLOWTEST` - Pre-applied).
  - Bill breakdown: Subtotal, Insured Express Shipping (`FREE`), Estimated GST, Total Payable.
  - "Proceed to Checkout" primary button.
- **API Calls:**
  - `GET /api/cart` (or client-side synced cart backed by real-time inventory validation)
  - `POST /api/inventory/check-availability`

### Page 6: Checkout + PayFlow Dev Console (`/checkout`)
- **UI Components:**
  - Step progress indicator (1. Address [Done] → 2. Shipping [Done] → 3. Payment [Active]).
  - Customer & Shipping details summary card (`Rahul Sharma`, `rahul.sharma@payflowtest.dev`, Indiranagar Bengaluru).
  - Order summary breakdown with item thumbnails, quantities, subtotal, and total (`₹2,499`).
  - Payment Method Radio Selector:
    1. **PayFlow Instant Wallet** (Fast-track 1-click test checkout)
    2. **UPI** (Google Pay, PhonePe, Paytm, VPA)
    3. **Credit / Debit Cards** (Visa, Mastercard, RuPay, Amex)
    4. **Net Banking** (HDFC, ICICI, SBI, Axis & 40+ banks)
  - Primary CTA Button: `Pay ₹2,499 with PayFlow`.
  - **PayFlow Live Developer Console (Right Column / Dockable Drawer):**
    - Environment indicators: `TEST MODE • v1.0.4`, `Sandbox (Localhost:3000)`.
    - Outcome simulator pills: `Create Payment`, `Processing`, `Success`, `Failed`, `Timeout`, `Cancelled`.
    - Live Tabs: `Request Payload` vs `Response Preview`.
    - Live Telemetry Bar: Gateway Latency (`142ms`), Webhook Status (`Active`), HTTP Status Code (`200 OK`).
- **API Calls:**
  - `POST /api/orders` (Creates order in `PENDING` state, reserves inventory in Postgres transaction).
  - `POST /api/payments` (With `Idempotency-Key` header, calls payment orchestrator).

### Page 7: Payment Modal / Gateway Verification (`/payment/:paymentId` or in-checkout modal)
- **UI Components:**
  - Secure PayFlow Gateway header with 256-bit encryption badge.
  - Order reference banner (`ORD-10291 • PAY-982341`, amount `₹2,499`).
  - Dynamic interactive states:
    1. **Processing View:** Radar pulse animation, spinner, TLS tunnel handshake progress (`120ms • 92%`).
    2. **Success View:** Emerald checkmark badge, Transaction ID (`TXN_PF_...`), order ID, method, amount paid, timestamp, "View Order" & "Download Receipt" buttons.
    3. **Failed View:** Crimson warning badge, failure reason ("Transaction declined by issuing bank sandbox simulator"), error code `INSUFFICIENT_FUNDS_OR_DECLINED`, "Try Again" & "Choose Another Method" buttons.
- **API Calls:**
  - `GET /api/payments/:id` (Polls or fetches verified payment status and ledger confirmation).

### Page 8: Payment Result (`/payment/result?orderId=...&paymentId=...`)
- Standalone verification screen displaying finalized order state, delivery timeline, payment receipt, and ledger trace.

### Page 9: Orders List (`/orders`)
- **UI Components:** List of user's past and active orders with date, order ID, items count, total amount (₹), payment status badge (`CONFIRMED`, `PENDING`, `PAYMENT_FAILED`, `CANCELLED`), and "View Details" button.
- **API Call:** `GET /api/orders`

### Page 10: Order Details (`/orders/:id`)
- **UI Components:** Complete order breakdown, line items, delivery address, payment transaction details, ledger tracking reference, tracking timeline, and invoice download.
- **API Call:** `GET /api/orders/:id`

### User Notifications (`/notifications` & Bell Dropdown)
- **UI Components:** Bell icon with unread count badge, notification list (Payment Success, Order Confirmed, Payment Failed, Refund Processed) with relative timestamps.
- **API Call:** `GET /api/notifications` and `PATCH /api/notifications/:id/read`

---

## 3. Comprehensive API Endpoints Specification

### 3.1 Authentication Service (`/api/auth`)

#### `POST /api/auth/register`
- **Request Body:**
  ```json
  {
    "name": "Rahul Sharma",
    "email": "rahul.sharma@payflowtest.dev",
    "password": "Password123!",
    "role": "CUSTOMER"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "user": {
        "id": "c1f7b09e-715c-4395-88e2-c0cbde262291",
        "name": "Rahul Sharma",
        "email": "rahul.sharma@payflowtest.dev",
        "role": "CUSTOMER",
        "createdAt": "2026-11-02T07:15:00.000Z"
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```

#### `POST /api/auth/login`
- **Request Body:**
  ```json
  {
    "email": "rahul.sharma@payflowtest.dev",
    "password": "Password123!"
  }
  ```
- **Response `200 OK`:** Same structure as register.

#### `GET /api/auth/me`
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:** Returns authenticated user profile.

---

### 3.2 Product & Inventory Service (`/api/products` & `/api/inventory`)

#### `GET /api/products`
- **Query Parameters:**
  - `category` (optional, e.g. `hoodies`, `t-shirts`, `jackets`)
  - `sort` (optional: `popular`, `price-low`, `price-high`, `newest`)
  - `search` (optional keyword)
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "products": [
        {
          "id": "d2a6a678-7517-4ef8-a53c-a50d2bbbb001",
          "name": "Heavyweight Oversized Hoodie",
          "description": "420 GSM French terry cotton with dropped shoulders and architectural hood drape.",
          "price": 189900,
          "currency": "INR",
          "imageUrl": "https://lh3.googleusercontent.com/...",
          "category": "Hoodies",
          "inventory": {
            "availableQuantity": 25,
            "reservedQuantity": 2
          },
          "createdAt": "2026-11-02T00:00:00.000Z"
        }
      ],
      "total": 8
    }
  }
  ```

#### `GET /api/products/:id`
- **Response `200 OK`:** Returns detailed product including available inventory count.

---

### 3.3 Order Service (`/api/orders`)

#### `POST /api/orders`
- **Headers:** `Authorization: Bearer <token>`
- **Request Body:**
  ```json
  {
    "items": [
      {
        "productId": "d2a6a678-7517-4ef8-a53c-a50d2bbbb001",
        "quantity": 1
      },
      {
        "productId": "d2a6a678-7517-4ef8-a53c-a50d2bbbb002",
        "quantity": 1
      }
    ],
    "shippingAddress": {
      "name": "Rahul Sharma",
      "street": "Flat 402, Indiranagar 100ft Road",
      "city": "Bengaluru",
      "state": "Karnataka",
      "postalCode": "560038",
      "country": "IN",
      "phone": "+91 98765 43210"
    }
  }
  ```
- **Business Logic:**
  1. Computes total amount from database product prices (never trusts client amount).
  2. Reserves stock in `inventory` table using database transaction (`available_quantity -= qty`, `reserved_quantity += qty`).
  3. Creates order record in `PENDING` status.
  4. Publishes `order.created` and `inventory.reserved` events.
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "message": "Order created and inventory reserved",
    "data": {
      "order": {
        "id": "e3b8a1c9-8268-4a09-b64d-b61e3cccc001",
        "userId": "c1f7b09e-715c-4395-88e2-c0cbde262291",
        "totalAmount": 249900,
        "currency": "INR",
        "status": "PENDING",
        "items": [
          {
            "id": "f4c9b2da-9379-4b1a-c75e-c72f4dddd001",
            "productId": "d2a6a678-7517-4ef8-a53c-a50d2bbbb001",
            "quantity": 1,
            "unitPrice": 189900,
            "product": {
              "name": "Heavyweight Oversized Hoodie",
              "imageUrl": "https://..."
            }
          }
        ],
        "createdAt": "2026-11-02T07:20:00.000Z"
      }
    }
  }
  ```

#### `GET /api/orders`
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:** Returns array of orders for the authenticated user.

#### `GET /api/orders/:id`
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:** Returns full order details with payment attempts and ledger references.

---

### 3.4 Payment Service (`/api/payments`)

#### `POST /api/payments`
- **Headers:**
  - `Authorization: Bearer <token>`
  - `Idempotency-Key: <unique_client_key>` (e.g., `idemp_ord_10291_1730533200`)
- **Request Body:**
  ```json
  {
    "orderId": "e3b8a1c9-8268-4a09-b64d-b61e3cccc001",
    "paymentMethod": "payflow_wallet",
    "simulatorOutcome": "SUCCESS"
  }
  ```
  *(Note: `simulatorOutcome` can be supplied by the Developer Console for testing `SUCCESS`, `FAILED`, `TIMEOUT` or omitted to adhere to server `PAYMENT_MODE`)*.
- **Orchestration Flow:**
  1. Validate `Idempotency-Key` against Redis (`idempotency:{key}`).
     - If key exists with same SHA-256 payload hash: return previous cached response immediately.
     - If key exists with conflicting payload: return `409 Conflict`.
     - If key does not exist: lock key with pending status.
  2. Validate order status (must be `PENDING` or `PAYMENT_FAILED`).
  3. Create `payments` record with `CREATED` status.
  4. Select payment provider via orchestrator (`MockProvider`).
  5. Record payment attempt in `payment_attempts`.
  6. Execute provider payment with artificial simulation delay (300ms - 500ms).
  7. On Success:
     - Payment status `CAPTURED`.
     - Order status `CONFIRMED`.
     - Inventory `reserved` → `sold`.
     - Create `ledger_entries` (`PAYMENT_CAPTURED`).
     - Create `notifications` (`PAYMENT_SUCCESS`, `ORDER_CONFIRMED`).
     - Publish Kafka `payment.success` event.
  8. On Failure:
     - Payment status `FAILED`.
     - Order status `PAYMENT_FAILED`.
     - Inventory `reserved` → `released`.
     - Create `notifications` (`PAYMENT_FAILED`).
     - Publish Kafka `payment.failed` event.
  9. Cache finalized response in Redis under `idempotency:{key}` with TTL (24 hours).
- **Response `200 OK` (Success):**
  ```json
  {
    "success": true,
    "message": "Payment processed successfully",
    "data": {
      "paymentId": "a1d2e3f4-5678-90ab-cdef-1234567890ab",
      "orderId": "e3b8a1c9-8268-4a09-b64d-b61e3cccc001",
      "amount": 249900,
      "currency": "INR",
      "status": "CAPTURED",
      "paymentMethod": "payflow_wallet",
      "provider": "MOCK",
      "providerPaymentId": "mock_pay_982341872",
      "transactionHash": "0x8f7a819b76c82001",
      "idempotentReplay": false,
      "createdAt": "2026-11-02T07:22:00.000Z"
    }
  }
  ```
- **Response `402 Payment Required` (Failure):**
  ```json
  {
    "success": false,
    "error": {
      "code": "PAYMENT_FAILED",
      "message": "Transaction declined by issuing bank sandbox simulator",
      "details": {
        "paymentId": "a1d2e3f4-5678-90ab-cdef-1234567890ab",
        "orderId": "e3b8a1c9-8268-4a09-b64d-b61e3cccc001",
        "attemptNumber": 1,
        "errorCode": "INSUFFICIENT_FUNDS_OR_DECLINED"
      }
    }
  }
  ```

#### `GET /api/payments/:id`
- **Response `200 OK`:** Returns current payment record, attempt history, and associated ledger entries.

#### `POST /api/payments/:id/refund`
- **Request Body:**
  ```json
  {
    "amount": 249900,
    "reason": "Customer cancellation request"
  }
  ```
- **Response `200 OK`:** Initiates refund, creates `REFUND` ledger entry, and restores inventory.

---

### 3.5 Notification Service (`/api/notifications`)

#### `GET /api/notifications`
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "notifications": [
        {
          "id": "7b8c9d0e-1f2a-3b4c-5d6e-7f8a9b0c1d2e",
          "userId": "c1f7b09e-715c-4395-88e2-c0cbde262291",
          "orderId": "e3b8a1c9-8268-4a09-b64d-b61e3cccc001",
          "type": "PAYMENT_SUCCESS",
          "message": "Payment of ₹2,499 for order ORD-10291 was successful.",
          "status": "UNREAD",
          "createdAt": "2026-11-02T07:22:05.000Z"
        }
      ],
      "unreadCount": 1
    }
  }
  ```

#### `PATCH /api/notifications/:id/read`
- Marks notification as `READ`.

---

## 4. Frontend-Backend Data Mapping Summary

| Frontend Concept | Frontend Field | Backend Field | Transformation / Notes |
|---|---|---|---|
| Monetary Amounts | `₹2,499` / `2499` | `249900` (paise) | Client converts `amountInPaise / 100` for display; Server parses to integer paise |
| Order ID | `ORD-10291` | `orders.id` (UUID) | Short reference mapped or generated |
| Payment ID | `pay_982341` | `payments.id` (UUID) | UUID primary key with provider reference |
| Product SKU | `THRD-420-BEI` | `products.id` / slug | Identifier for catalog and inventory |
| Telemetry Latency | `142ms` | Server execution timer | Embedded in API response metadata / headers |
| Idempotency Key | Generated per checkout | `Idempotency-Key` header | Stored in Redis with SHA-256 payload digest |
