-- Idempotent 30% Shop Catalogue Price Reduction Migration
-- Records old & new prices in product_price_audit and prevents duplicate execution via price_adjustment_batches.

BEGIN;

DO $$
DECLARE
  v_batch_key CONSTANT VARCHAR(80) := 'shop_catalogue_minus_30pct_2026_12_23';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM price_adjustment_batches WHERE batch_key = v_batch_key) THEN
    INSERT INTO price_adjustment_batches (batch_key, description, multiplier)
    VALUES (v_batch_key, 'Decrease Shop Catalogue product prices by 30%', 0.7000);

    INSERT INTO product_price_audit (batch_key, product_id, product_code, old_price_inr, new_price_inr)
    SELECT
      v_batch_key,
      p.product_id,
      p.product_code,
      p.price_inr,
      ROUND(p.price_inr * 0.70, 2)
    FROM products p
    WHERE p.is_active = TRUE
    ORDER BY p.product_id;

    UPDATE products
    SET price_inr = ROUND(price_inr * 0.70, 2),
        updated_at = NOW()
    WHERE is_active = TRUE;
  END IF;
END $$;

COMMIT;
