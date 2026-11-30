# PostgreSQL Infrastructure

- **Container:** `payflow_postgres`
- **Port:** `5432`
- **Database:** `payflow`
- **User:** `postgres`
- **Schema Management:** Prisma ORM (`prisma/schema.prisma`)
- **Key Characteristics:**
  - Relational integrity with UUID primary keys
  - Integer paise storage for currency precision (no floating points)
  - Non-negative constraints on inventory stock
