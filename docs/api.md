# PayFlow API Reference

This document summarizes the REST API endpoints exposed by the **PayFlow API Gateway** on port `3000`.

## Base URL
```text
http://localhost:3000/api
```

## Authentication Endpoints (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register new user (`name`, `email`, `password`, `role`) |
| `POST` | `/api/auth/login` | Public | Authenticate user & return JWT token |
| `GET` | `/api/auth/me` | Bearer Token | Retrieve current authenticated user profile |

## Products Endpoints (`/api/products`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | List products with filters (`category`, `sort`, `search`) |
| `GET` | `/api/products/:id` | Public | Retrieve product details with live stock availability |
| `POST` | `/api/products` | Admin / Merchant | Create a new product |

## Inventory Endpoints (`/api/inventory`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/inventory/:productId` | Public | Check stock count (`available`, `reserved`, `sold`) |
| `POST` | `/api/inventory/check` | Public | Batch stock availability check for cart items |

## Orders Endpoints (`/api/orders`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/orders` | Customer | Create order, calculate price, reserve inventory |
| `GET` | `/api/orders` | Customer | List authenticated user's order history |
| `GET` | `/api/orders/:id` | Customer | Get order details with items, status, payment details |

## Payments Endpoints (`/api/payments`)
| Method | Endpoint | Auth / Headers | Description |
|---|---|---|---|
| `POST` | `/api/payments` | Customer + `Idempotency-Key` | Orchestrate payment, check Redis, call provider, emit Kafka |
| `GET` | `/api/payments/:id` | Customer | Get payment status, provider reference, attempt logs |
| `POST` | `/api/payments/:id/refund` | Admin / Merchant | Process payment refund & record ledger entry |

## Ledger Endpoints (`/api/ledger`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/ledger` | Admin / Merchant | List all immutable ledger entries |
| `GET` | `/api/ledger/payment/:paymentId` | Customer / Admin | Get ledger audit for a specific payment |

## Notifications Endpoints (`/api/notifications`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/notifications` | Customer | Get user's notification list & unread count |
| `PATCH` | `/api/notifications/:id/read` | Customer | Mark notification as read |
