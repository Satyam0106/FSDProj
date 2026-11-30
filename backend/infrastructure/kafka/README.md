# Kafka Infrastructure

- **Container:** `payflow_kafka`
- **Engine:** Apache Kafka 3.7.0 (KRaft mode, no ZooKeeper required)
- **Port:** `9092`
- **Topics:**
  - `payment.created`: Broadcast when a payment record is initiated
  - `payment.success`: Broadcast upon payment capture (triggers order confirmation, inventory sold, ledger entry, customer notification)
  - `payment.failed`: Broadcast upon failure/decline (triggers order marked failed, inventory release back to available, customer notification)
  - `order.created`: Broadcast upon customer checkout
  - `order.confirmed`: Broadcast after payment settlement
  - `inventory.reserved`: Broadcast on stock lock
  - `inventory.released`: Broadcast on cancellation/decline
