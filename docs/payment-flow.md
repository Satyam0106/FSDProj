# PayFlow Payment Flow & Idempotency Specification

This document details the exact sequence of events during payment creation, orchestration, failure handling, and idempotent replays.

## 1. End-to-End Payment Flow (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Browser)
    participant UI as Threadly Frontend
    participant GW as API Gateway (:3000)
    participant OrdSvc as Order Service
    participant InvSvc as Inventory Service
    participant PaySvc as Payment Service
    participant Redis as Redis Cache (:6379)
    participant Orch as Payment Orchestrator
    participant Mock as Mock Payment Provider
    participant Kafka as Kafka Bus (:9092)
    participant Ledger as Ledger Service
    participant Notif as Notification Service

    User->>UI: Clicks "Pay ₹2,499"
    UI->>GW: POST /api/orders (items, address)
    GW->>OrdSvc: createOrder()
    OrdSvc->>InvSvc: reserveStock(items)
    InvSvc-->>OrdSvc: Stock Reserved (available -> reserved)
    OrdSvc-->>UI: Order Created (Status: PENDING)

    UI->>GW: POST /api/payments [Header: Idempotency-Key]
    GW->>PaySvc: processPayment()

    Note over PaySvc,Redis: Step A: Idempotency Validation
    PaySvc->>Redis: GET idempotency:{key}
    alt Key already exists & payload hash matches
        Redis-->>PaySvc: Return cached payment response
        PaySvc-->>UI: Return Idempotent Replay (200 OK)
    else Key exists with DIFFERENT payload hash
        PaySvc-->>UI: 409 Conflict (Idempotency Key Conflict)
    else Key does not exist
        PaySvc->>Redis: SET idempotency:{key} PENDING (NX, EX 300)
    end

    Note over PaySvc,Mock: Step B: Orchestration & Attempt
    PaySvc->>PaySvc: Create Payment Record (Status: CREATED)
    PaySvc->>PaySvc: Create Attempt Record (Attempt #1, INITIATED)
    PaySvc->>Orch: execute(request)
    Orch->>Mock: createPayment(request)
    Mock-->>Mock: Artificial Delay (350ms)

    alt Provider Returns SUCCESS
        Mock-->>Orch: { status: "SUCCESS", providerPaymentId: "mock_pay_123" }
        Orch-->>PaySvc: Success Response
        PaySvc->>PaySvc: Update Payment Status = CAPTURED
        PaySvc->>PaySvc: Update Attempt #1 = SUCCESS
        PaySvc->>Kafka: Publish "payment.success"
        PaySvc->>Redis: SET idempotency:{key} FINAL_RESPONSE (EX 86400)
        PaySvc-->>UI: HTTP 200 OK (status: CAPTURED)
        
        par Async Kafka Consumers
            Kafka->>OrdSvc: payment.success -> Update Order = CONFIRMED
            OrdSvc->>InvSvc: confirmStock() -> (reserved -> sold)
            Kafka->>Ledger: payment.success -> Create Ledger Entry (PAYMENT_CAPTURED)
            Kafka->>Notif: payment.success -> Create Notification (PAYMENT_SUCCESS)
        end

        UI-->>User: Display Emerald Checkmark & Receipt

    else Provider Returns FAILED
        Mock-->>Orch: { status: "FAILED", errorCode: "INSUFFICIENT_FUNDS_OR_DECLINED" }
        Orch-->>PaySvc: Failure Response
        PaySvc->>PaySvc: Update Payment Status = FAILED
        PaySvc->>PaySvc: Update Attempt #1 = FAILED
        PaySvc->>Kafka: Publish "payment.failed"
        PaySvc->>Redis: SET idempotency:{key} FINAL_RESPONSE (EX 86400)
        PaySvc-->>UI: HTTP 402 FAILED (status: FAILED)

        par Async Kafka Consumers
            Kafka->>OrdSvc: payment.failed -> Update Order = PAYMENT_FAILED
            OrdSvc->>InvSvc: releaseStock() -> (reserved -> available)
            Kafka->>Notif: payment.failed -> Create Notification (PAYMENT_FAILED)
        end

        UI-->>User: Display Crimson Error & "Try Again"
    end
```

## 2. Redis Idempotency Strategy

- **Key Pattern:** `idempotency:{key}`
- **Value Structure:**
  ```json
  {
    "status": "COMPLETED",
    "payloadHash": "sha256_hex_digest_of_json_body",
    "statusCode": 200,
    "response": { ... }
  }
  ```
- **Rules:**
  1. If request arrives with an in-progress key, the server rejects with `409 Conflict: Concurrent request in progress`.
  2. If request arrives with a completed key and identical hash, the server bypasses execution and returns the stored `response` with header `X-Cache-Lookup: HIT-IDEMPOTENT`.
  3. If request arrives with a completed key but mismatched payload hash, the server rejects with `422 Unprocessable Entity: Idempotency Key reused with different payload`.
