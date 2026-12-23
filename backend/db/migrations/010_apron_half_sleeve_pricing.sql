-- Safe incremental migration 010: Separate Half Sleeve vs Full Sleeve size-wise pricing for all 3 Aprons
BEGIN;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS sleeve_size_pricing JSONB;

-- 1. Apron Cotton (Half Sleeve: 350/400/450 | Full Sleeve: 400/450/500)
UPDATE products
SET
  price_inr = 350.00,
  sleeve_size_pricing = '{
    "Half Sleeve": {"32":350,"34":350,"36":350,"38":350,"40":350,"42":400,"44":400,"46":450,"48":450},
    "Full Sleeve": {"32":400,"34":400,"36":400,"38":400,"40":400,"42":450,"44":450,"46":500,"48":500}
  }'::jsonb,
  updated_at = NOW()
WHERE product_code = 'HE-APR-001';

-- 2. Apron Terycot (Half Sleeve: 320/370/420 | Full Sleeve: 350/400/450)
UPDATE products
SET
  price_inr = 320.00,
  sleeve_size_pricing = '{
    "Half Sleeve": {"32":320,"34":320,"36":320,"38":320,"40":320,"42":370,"44":370,"46":420,"48":420},
    "Full Sleeve": {"32":350,"34":350,"36":350,"38":350,"40":350,"42":400,"44":400,"46":450,"48":450}
  }'::jsonb,
  updated_at = NOW()
WHERE product_code = 'HE-APR-002';

-- 3. Apron Terycot Black Trim (Half Sleeve: 210/260/310 | Full Sleeve: 250/300/350)
UPDATE products
SET
  price_inr = 210.00,
  sleeve_size_pricing = '{
    "Half Sleeve": {"32":210,"34":210,"36":210,"38":210,"40":210,"42":260,"44":260,"46":310,"48":310},
    "Full Sleeve": {"32":250,"34":250,"36":250,"38":250,"40":250,"42":300,"44":300,"46":350,"48":350}
  }'::jsonb,
  updated_at = NOW()
WHERE product_code = 'HE-APR-003';

COMMIT;
