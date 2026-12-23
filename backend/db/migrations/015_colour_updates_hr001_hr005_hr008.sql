-- Safe incremental migration 015: Colour updates for HR-001 (Apron Cotton), HR-005 (OT Scrub ₹360), and HR-008 (Cap ₹12)
BEGIN;

-- 1. HR-001 (Apron Cotton): White, Sky Blue, Navy Blue
UPDATE products
SET color_options = ARRAY['White', 'Sky Blue', 'Navy Blue'],
    updated_at = NOW()
WHERE product_code = 'HR-001';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
VALUES (
  (SELECT product_id FROM products WHERE product_code = 'HR-001'),
  '/images/products/sky-blue-medical-apron-hardik-enterprises.webp',
  'Sky Blue Cotton Apron by Hardik Enterprises',
  'colour_variant',
  'Sky Blue',
  FALSE,
  2,
  'Hardik Enterprises Catalogue Upload',
  'Proprietary / Authorised'
)
ON CONFLICT (product_id, image_url) DO UPDATE SET
  colour = 'Sky Blue',
  display_order = 2;

-- 2. HR-005 (OT Scrub ₹360): Replace Dark Blue with Sky Blue; keep Navy Blue & Maroon
UPDATE products
SET color_options = ARRAY['Sky Blue', 'Navy Blue', 'Maroon'],
    updated_at = NOW()
WHERE product_code = 'HR-005';

UPDATE product_images
SET colour = 'Navy Blue',
    image_alt = 'Navy Blue Standard Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises',
    is_primary = FALSE,
    display_order = 2
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HR-005')
  AND colour = 'Dark Blue';

UPDATE product_images
SET display_order = 3
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HR-005')
  AND colour = 'Maroon';

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
VALUES (
  (SELECT product_id FROM products WHERE product_code = 'HR-005'),
  '/images/products/sky-blue-scrub-kurta-pyjama-hardik-enterprises.webp',
  'Sky Blue Standard Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises',
  'primary',
  'Sky Blue',
  TRUE,
  1,
  'Hardik Enterprises Catalogue Upload',
  'Proprietary / Authorised'
)
ON CONFLICT (product_id, image_url) DO UPDATE SET
  colour = 'Sky Blue',
  is_primary = TRUE,
  display_order = 1;

-- 3. HR-008 (Cap ₹12): Green + Sky Blue
UPDATE products
SET color_options = ARRAY['Green', 'Sky Blue'],
    updated_at = NOW()
WHERE product_code = 'HR-008';

COMMIT;
