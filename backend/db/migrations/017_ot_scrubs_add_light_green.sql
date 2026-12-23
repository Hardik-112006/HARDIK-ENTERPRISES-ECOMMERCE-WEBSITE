-- Safe incremental migration 017: Add Light Green colour option to all 3 OT Scrub (Kurta Pyjama) catalogues
BEGIN;

UPDATE products
SET color_options = array_append(color_options, 'Light Green'),
    updated_at = NOW()
WHERE product_code IN ('HR-004', 'HR-005', 'HR-006')
  AND NOT ('Light Green' = ANY(color_options));

COMMIT;
