-- Safe incremental migration 013: Connect Navy Blue image to ₹460 OT Scrub (HE-SCR-011) and set exact display_order
BEGIN;

-- 1. Connect existing Navy Blue OT Scrub image to HE-SCR-011 (₹460)
INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
VALUES (
  (SELECT product_id FROM products WHERE product_code = 'HE-SCR-011'),
  '/images/products/navy-blue-scrub-kurta-pyjama-hardik-enterprises.webp',
  'Navy Blue Elastic Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises',
  'colour_variant',
  'Navy Blue',
  FALSE,
  2,
  'Hardik Enterprises Catalogue Upload',
  'Proprietary / Authorised'
)
ON CONFLICT (product_id, image_url) DO UPDATE SET
  colour = 'Navy Blue',
  display_order = 2;

UPDATE product_images
SET display_order = 3
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HE-SCR-011')
  AND colour = 'Maroon';

-- 2. Add display_order column on products and set exact Page 1 & Page 2 sequence
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 999;

UPDATE products SET display_order = 1  WHERE product_code = 'HE-APR-001';
UPDATE products SET display_order = 2  WHERE product_code = 'HE-APR-002';
UPDATE products SET display_order = 3  WHERE product_code = 'HE-APR-003';
UPDATE products SET display_order = 4  WHERE product_code = 'HE-SCR-010';
UPDATE products SET display_order = 5  WHERE product_code = 'HE-SCR-012';
UPDATE products SET display_order = 6  WHERE product_code = 'HE-SCR-011';
UPDATE products SET display_order = 7  WHERE product_code = 'HE-UNI-012';
UPDATE products SET display_order = 8  WHERE product_code = 'HE-ACC-020';
UPDATE products SET display_order = 9  WHERE product_code = 'HE-ACC-021';
UPDATE products SET display_order = 10 WHERE product_code = 'HE-LIN-023';
UPDATE products SET display_order = 11 WHERE product_code = 'HE-LIN-015';
UPDATE products SET display_order = 12 WHERE product_code = 'HE-LIN-022';
UPDATE products SET display_order = 13 WHERE product_code = 'HE-UNI-015';
UPDATE products SET display_order = 14 WHERE product_code = 'HE-UNI-016';
UPDATE products SET display_order = 15 WHERE product_code = 'HE-UNI-013';
UPDATE products SET display_order = 16 WHERE product_code = 'HE-UNI-014';
UPDATE products SET display_order = 17 WHERE product_code = 'HE-LIN-018';
UPDATE products SET display_order = 18 WHERE product_code = 'HE-LIN-014';
UPDATE products SET display_order = 19 WHERE product_code = 'HE-LIN-016';

COMMIT;
