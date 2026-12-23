-- Migration 022:
-- 1. HR-001 (Apron Cotton): Add Navy Blue Half Sleeve & Full Sleeve images
-- 2. HR-003 (Apron Terrycot Black Trim): Reuse Cotton Apron White Half/Full Sleeve images
-- 3. HR-009 (Mask): Map updated Blue/Green mask images and add Mask Type (String ₹10 / Elastic ₹14)
-- 4. HR-017 (Plainsheet / Drawsheet / Towel): Map updated Drawsheet / Towel image

BEGIN;

-- 1. HR-001: Add Navy Blue Half Sleeve and Full Sleeve images
INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/navy-blue-half-sleeve-medical-apron-v2.webp',
       'Apron Cotton Navy Blue Half Sleeve — Hardik Enterprises',
       'variant',
       'Navy Blue',
       FALSE,
       5,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-001'
  AND NOT EXISTS (
    SELECT 1 FROM product_images pi
    WHERE pi.product_id = p.product_id
      AND pi.image_url = '/images/products/navy-blue-half-sleeve-medical-apron-v2.webp'
  );

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/navy-blue-full-sleeve-medical-apron-v2.webp',
       'Apron Cotton Navy Blue Full Sleeve — Hardik Enterprises',
       'variant',
       'Navy Blue',
       FALSE,
       6,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-001'
  AND NOT EXISTS (
    SELECT 1 FROM product_images pi
    WHERE pi.product_id = p.product_id
      AND pi.image_url = '/images/products/navy-blue-full-sleeve-medical-apron-v2.webp'
  );

-- 2. HR-003: Reuse Cotton Apron White images (Half Sleeve primary, Full Sleeve secondary)
DELETE FROM product_images
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-003');

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/white-half-sleeve-medical-apron-v2.webp',
       'Apron Terrycot Black Trim White Half Sleeve — Hardik Enterprises',
       'primary',
       'White',
       TRUE,
       1,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-003';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/white-full-sleeve-medical-apron-v2.webp',
       'Apron Terrycot Black Trim White Full Sleeve — Hardik Enterprises',
       'variant',
       'White',
       FALSE,
       2,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-003';

-- 3. HR-009: Mask images + Mask Type configuration (String = ₹10, Elastic = ₹14)
DELETE FROM product_images
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-009');

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/green-surgical-mask-v2.webp',
       'Surgical Mask Green — Hardik Enterprises',
       'primary',
       'Green',
       TRUE,
       1,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-009';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/blue-surgical-mask-v2.webp',
       'Surgical Mask Blue — Hardik Enterprises',
       'variant',
       'Blue',
       FALSE,
       2,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-009';

UPDATE products
SET length_options = ARRAY['String', 'Elastic']::text[],
    option_label = 'Mask Type',
    size_pricing = '{"String": 10, "Elastic": 14}'::jsonb,
    updated_at = NOW()
WHERE product_code = 'HR-009';

-- 4. HR-017: Plainsheet / Drawsheet / Towel updated image
DELETE FROM product_images
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-017');

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/green-hospital-plain-sheet-v2.webp',
       'Plainsheet / Drawsheet / Towel Green — Hardik Enterprises',
       'primary',
       'Green',
       TRUE,
       1,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-017';

COMMIT;
