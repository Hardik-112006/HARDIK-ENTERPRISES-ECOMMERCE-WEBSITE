-- Migration 026:
-- 1. Reorder Bedsheet (HR-011) immediately before Pillow Cover (HR-010) and swap HR-010 / HR-011 codes
-- 2. HR-005: Add Terrycot fabric/type option, replace Standard Waist with Elastic Waist + soft and comfortable fabric/waist finish
-- 3. HR-006: Add Terrycot fabric/type option while preserving all existing options and pricing
-- 4. Map verified local WebP images for HR-013, HR-014, HR-015, and HR-020 (Blue Check & Pink Check)

BEGIN;

-- 1. Swap HR-010 (Pillow Cover) and HR-011 (Bedsheet) safely without violating UNIQUE(product_code)
UPDATE products
SET product_code = 'HR-010-TMP',
    updated_at = NOW()
WHERE product_code = 'HR-010';

UPDATE products
SET product_code = 'HR-010',
    display_order = 10,
    updated_at = NOW()
WHERE product_code = 'HR-011';

UPDATE products
SET product_code = 'HR-011',
    display_order = 11,
    updated_at = NOW()
WHERE product_code = 'HR-010-TMP';

-- 2 & 3. Add fabric_options column and update HR-005 & HR-006
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS fabric_options TEXT[];

UPDATE products
SET material = 'Terrycot',
    fabric_options = ARRAY['Terrycot']::text[],
    trim_detail = 'Elastic Waist',
    source_note = 'OT Scrub (Kurta Pyjama) with Elastic Waist and soft and comfortable fabric/waist finish.',
    updated_at = NOW()
WHERE product_code = 'HR-005';

UPDATE products
SET material = 'Terrycot',
    fabric_options = ARRAY['Terrycot']::text[],
    updated_at = NOW()
WHERE product_code = 'HR-006';

-- 4. Map verified images for HR-013, HR-014, HR-015, HR-020
DELETE FROM product_images
WHERE product_id IN (SELECT product_id FROM products WHERE product_code IN ('HR-013', 'HR-014', 'HR-015', 'HR-020'));

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/patient-male-dress-blue-check-v2.webp',
       'Patient Male Dress Blue Check — Hardik Enterprises',
       'primary',
       'Blue Check',
       TRUE,
       1,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-013';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/patient-female-dress-pink-check-v2.webp',
       'Patient Female Dress Pink Check — Hardik Enterprises',
       'primary',
       'Pink Check',
       TRUE,
       1,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-014';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/patient-gown-blue-check-v2.webp',
       'Patient Gown Blue Check — Hardik Enterprises',
       'primary',
       'Blue',
       TRUE,
       1,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-015';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/kitchen-apron-blue-check-v2.webp',
       'Kitchen Apron Blue Check — Hardik Enterprises',
       'primary',
       'Blue Check',
       TRUE,
       1,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-020';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/kitchen-apron-pink-check-v2.webp',
       'Kitchen Apron Pink Check — Hardik Enterprises',
       'variant',
       'Pink Check',
       FALSE,
       2,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-020';

COMMIT;
