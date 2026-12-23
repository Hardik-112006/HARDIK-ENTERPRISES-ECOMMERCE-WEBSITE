-- Safe incremental migration 008: Consolidate 9 Apron catalogues into 3 with size-wise pricing & sleeve options
-- Preserves all non-Apron products (including HE-SCR-010 Kurta Pajama Scrub) and keeps historical product IDs intact.

BEGIN;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS size_pricing JSONB,
  ADD COLUMN IF NOT EXISTS sleeve_options TEXT[];

-- 1. Apron Cotton (Half Sleeve & Full Sleeve, Sizes 32-48)
UPDATE products
SET
  product_name = 'Apron Cotton',
  material = 'Cotton',
  sleeve_type = 'Half Sleeve, Full Sleeve',
  sleeve_options = ARRAY['Half Sleeve', 'Full Sleeve'],
  trim_detail = NULL,
  size_options = ARRAY[32, 34, 36, 38, 40, 42, 44, 46, 48],
  color_options = ARRAY['White'],
  price_inr = 400.00,
  size_pricing = '{"32":400,"34":400,"36":400,"38":400,"40":400,"42":450,"44":450,"46":500,"48":500}'::jsonb,
  is_active = TRUE,
  updated_at = NOW()
WHERE product_code = 'HE-APR-001';

-- 2. Apron Terycot (All existing colours, Sizes 32-48)
UPDATE products
SET
  product_name = 'Apron Terycot',
  material = 'T/C (Terycot)',
  sleeve_type = NULL,
  sleeve_options = NULL,
  trim_detail = NULL,
  size_options = ARRAY[32, 34, 36, 38, 40, 42, 44, 46, 48],
  color_options = ARRAY['White', 'Green', 'Blue', 'Maroon'],
  price_inr = 350.00,
  size_pricing = '{"32":350,"34":350,"36":350,"38":350,"40":350,"42":400,"44":400,"46":450,"48":450}'::jsonb,
  is_active = TRUE,
  updated_at = NOW()
WHERE product_code = 'HE-APR-002';

-- 3. Apron Terycot Black Trim (Black Trim appearance, Sizes 32-48)
UPDATE products
SET
  product_name = 'Apron Terycot Black Trim',
  material = 'T/C (Terycot)',
  sleeve_type = NULL,
  sleeve_options = NULL,
  trim_detail = 'Black Trim',
  size_options = ARRAY[32, 34, 36, 38, 40, 42, 44, 46, 48],
  color_options = ARRAY['White'],
  price_inr = 250.00,
  size_pricing = '{"32":250,"34":250,"36":250,"38":250,"40":250,"42":300,"44":300,"46":350,"48":350}'::jsonb,
  is_active = TRUE,
  updated_at = NOW()
WHERE product_code = 'HE-APR-003';

-- Deactivate the remaining 6 duplicate Apron entries without deleting historical references
UPDATE products
SET is_active = FALSE, updated_at = NOW()
WHERE product_code IN ('HE-APR-004', 'HE-APR-005', 'HE-APR-006', 'HE-APR-007', 'HE-APR-008', 'HE-APR-009');

COMMIT;
