-- Safe incremental migration 009: Enable Half Sleeve & Full Sleeve options on all 3 Apron catalogues
BEGIN;

UPDATE products
SET
  sleeve_type = 'Half Sleeve, Full Sleeve',
  sleeve_options = ARRAY['Half Sleeve', 'Full Sleeve'],
  updated_at = NOW()
WHERE product_code IN ('HE-APR-001', 'HE-APR-002', 'HE-APR-003')
  AND is_active = TRUE;

COMMIT;
