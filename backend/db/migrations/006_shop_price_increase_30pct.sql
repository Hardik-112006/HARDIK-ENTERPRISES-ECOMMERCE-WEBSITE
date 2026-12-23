-- Idempotent 30% Shop Catalogue Price Increase Migration
-- Records old & new prices in product_price_audit and prevents duplicate execution via price_adjustment_batches.

BEGIN;

CREATE TABLE IF NOT EXISTS price_adjustment_batches (
  batch_key VARCHAR(80) PRIMARY KEY,
  description TEXT NOT NULL,
  multiplier NUMERIC(6,4) NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_price_audit (
  id BIGSERIAL PRIMARY KEY,
  batch_key VARCHAR(80) NOT NULL REFERENCES price_adjustment_batches(batch_key) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  product_code VARCHAR(80) NOT NULL,
  old_price_inr NUMERIC(12,2) NOT NULL,
  new_price_inr NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (batch_key, product_id)
);

DO $$
DECLARE
  v_batch_key CONSTANT VARCHAR(80) := 'shop_catalogue_plus_30pct_2026_12_23';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM price_adjustment_batches WHERE batch_key = v_batch_key) THEN
    INSERT INTO price_adjustment_batches (batch_key, description, multiplier)
    VALUES (v_batch_key, 'Increase Shop Catalogue product prices by 30%', 1.3000);

    INSERT INTO product_price_audit (batch_key, product_id, product_code, old_price_inr, new_price_inr)
    SELECT
      v_batch_key,
      p.product_id,
      p.product_code,
      p.price_inr,
      ROUND(p.price_inr * 1.30, 2)
    FROM products p
    WHERE p.is_active = TRUE
    ORDER BY p.product_id;

    UPDATE products
    SET price_inr = ROUND(price_inr * 1.30, 2),
        updated_at = NOW()
    WHERE is_active = TRUE;
  END IF;
END $$;

COMMIT;
