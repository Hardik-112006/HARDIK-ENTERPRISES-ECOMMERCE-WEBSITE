-- Safe incremental migration 005: Persistent Carts, Cart Items, Customer Activity & Cart Lead Enquiries
-- Preserves all existing tables and records.

BEGIN;

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers (phone);
CREATE INDEX IF NOT EXISTS idx_customers_email_lower ON customers (LOWER(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS carts (
  id BIGSERIAL PRIMARY KEY,
  session_id VARCHAR(120) NOT NULL UNIQUE,
  customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'converted', 'abandoned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id BIGSERIAL PRIMARY KEY,
  cart_id BIGINT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  variant_id BIGINT,
  variant_details VARCHAR(160) NOT NULL DEFAULT 'Standard',
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cart_id, product_id, variant_details)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON cart_items(cart_id);

DO $$
DECLARE
  cname text;
BEGIN
  FOR cname IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'enquiries'::regclass
      AND contype = 'c'
      AND (pg_get_constraintdef(oid) LIKE '%status%' OR pg_get_constraintdef(oid) LIKE '%enquiry_type%')
  LOOP
    EXECUTE format('ALTER TABLE enquiries DROP CONSTRAINT %I', cname);
  END LOOP;
END $$;

ALTER TABLE enquiries
  ADD COLUMN IF NOT EXISTS cart_id BIGINT REFERENCES carts(id) ON DELETE SET NULL;

ALTER TABLE enquiries
  ADD CONSTRAINT enquiries_status_check
  CHECK (status IN (
    'cart_added',
    'new',
    'contacted',
    'quotation_created',
    'quotation_sent',
    'negotiation',
    'accepted',
    'confirmed',
    'completed',
    'rejected',
    'cancelled'
  ));

ALTER TABLE enquiries
  ADD CONSTRAINT enquiries_type_check
  CHECK (enquiry_type IN ('standard', 'bulk', 'contact', 'cart_lead'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_enquiries_active_cart_lead
  ON enquiries(cart_id)
  WHERE cart_id IS NOT NULL AND status = 'cart_added';

COMMIT;
