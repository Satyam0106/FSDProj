# Redis Infrastructure

- **Container:** `payflow_redis`
- **Port:** `6379`
- **Role in PayFlow:**
  - Distributed idempotency lock & result cache (`idempotency:{key}`)
  - SHA-256 payload digest verification
  - 24-hour TTL for finalized payment responses
  - 300-second TTL for pending in-flight locks
