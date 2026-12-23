-- Migration 024:
-- Set HR-002 (Apron Terrycot) default/primary catalogue image to White Full Sleeve
-- so HR-002 displays its own Full Sleeve image on catalogue listings while keeping Half/Full Sleeve switching intact.

BEGIN;

UPDATE product_images
SET is_primary = FALSE,
    display_order = 2
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-002')
  AND image_url = '/images/products/white-half-sleeve-medical-apron-v2.webp';

UPDATE product_images
SET is_primary = TRUE,
    display_order = 1
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-002')
  AND image_url = '/images/products/white-full-sleeve-medical-apron-v2.webp';

COMMIT;
