-- Migration 027:
-- 1. HR-005: Add 'Soft Terrycot (Elastic Waist)' to fabric_options alongside 'Terrycot'
-- 2. HR-020: Map Red Kitchen Apron image (/images/products/kitchen-apron-red-v2.webp)

BEGIN;

UPDATE products
SET fabric_options = ARRAY['Soft Terrycot (Elastic Waist)', 'Terrycot']::text[],
    trim_detail = 'Elastic Waist',
    updated_at = NOW()
WHERE product_code = 'HR-005';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT p.product_id,
       '/images/products/kitchen-apron-red-v2.webp',
       'Kitchen Apron Red — Hardik Enterprises',
       'variant',
       'Red',
       FALSE,
       3,
       'local-upload-v2',
       'proprietary'
FROM products p
WHERE p.product_code = 'HR-020'
  AND NOT EXISTS (
    SELECT 1 FROM product_images pi
    WHERE pi.product_id = p.product_id
      AND pi.image_url = '/images/products/kitchen-apron-red-v2.webp'
  );

COMMIT;
