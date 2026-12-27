-- Additive, idempotent migration. No existing tables or records are modified.
CREATE TABLE IF NOT EXISTS "restaurant_hours" (
  "id" TEXT NOT NULL,
  "config" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "restaurant_hours_pkey" PRIMARY KEY ("id")
);
