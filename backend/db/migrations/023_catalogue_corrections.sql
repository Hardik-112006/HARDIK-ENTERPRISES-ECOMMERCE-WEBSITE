-- Migration 023:
-- 1. HR-004: Rename Dark Blue -> Navy Blue (preserve existing image_url)
-- 2. HR-009: Add String Mask (without white) + Elastic Mask images for Green & Blue
-- 3. HR-017: Set product_images.colour = 'Standard' to match Standard variant and clear pending message

BEGIN;

-- 1. HR-004: Rename Dark Blue -> Navy Blue
UPDATE products
SET color_options = ARRAY(
      SELECT CASE WHEN c = 'Dark Blue' THEN 'Navy Blue' ELSE c END
      FROM unnest(color_options) AS c
    ),
    updated_at = NOW()
WHERE product_code = 'HR-004';

UPDATE product_images
SET colour = 'Navy Blue',
    image_alt = 'Navy Blue OT Scrub (Kurta Pyjama) by Hardik Enterprises'
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-004')
  AND colour = 'Dark Blue';

-- 2. HR-009: Map String Mask and Elastic Mask images for Green & Blue
DELETE FROM product_images
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-009');

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/green-string-mask-v2.webp',
       'Surgical Mask Green String — Hardik Enterprises',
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
       '/images/products/blue-string-mask-v2.webp',
       'Surgical Mask Blue String — Hardik Enterprises',
       'variant',
       'Blue',
       FALSE,
       2,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-009';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/green-surgical-mask-v2.webp',
       'Surgical Mask Green Elastic — Hardik Enterprises',
       'variant',
       'Green',
       FALSE,
       3,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-009';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/blue-surgical-mask-v2.webp',
       'Surgical Mask Blue Elastic — Hardik Enterprises',
       'variant',
       'Blue',
       FALSE,
       4,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-009';

-- 3. HR-017: Match Standard variant colour so pending message is not shown
UPDATE product_images
SET colour = 'Standard'
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-017');

COMMIT;
