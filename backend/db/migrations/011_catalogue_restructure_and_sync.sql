-- Safe incremental migration 011: Catalogue restructuring, Terrycot spelling fix, new Scrub/Patient products, and Linen consolidation
BEGIN;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS length_options TEXT[],
  ADD COLUMN IF NOT EXISTS option_label VARCHAR(40);

-- 1. Correct Terycot -> Terrycot spelling on Apron catalogues & product_images alt text
UPDATE products
SET product_name = 'Apron Terrycot',
    material = 'T/C (Terrycot)',
    updated_at = NOW()
WHERE product_code = 'HE-APR-002';

UPDATE products
SET product_name = 'Apron Terrycot Black Trim',
    material = 'T/C (Terrycot)',
    updated_at = NOW()
WHERE product_code = 'HE-APR-003';

UPDATE products
SET material = 'T/C (Terrycot)',
    updated_at = NOW()
WHERE material = 'T/C (Terycot)';

UPDATE product_images
SET image_alt = REPLACE(image_alt, 'Terycot', 'Terrycot')
WHERE image_alt LIKE '%Terycot%';

-- 2. Rename existing Scrub Kurta Pajama (HE-SCR-011) -> OT Scrub (Kurta Pyjama)
UPDATE products
SET product_name = 'OT Scrub (Kurta Pyjama)',
    updated_at = NOW()
WHERE product_code = 'HE-SCR-011';

UPDATE product_images
SET image_alt = REPLACE(image_alt, 'Scrub Kurta Pajama', 'OT Scrub (Kurta Pyjama)')
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HE-SCR-011');

-- 3. Add new separate OT Scrub (Kurta Pyjama) at ₹360 (HE-SCR-012)
INSERT INTO products
  (product_code, category_id, product_name, trim_detail, size_options, color_options, price_inr, source_note, is_active)
SELECT
  'HE-SCR-012',
  category_id,
  'OT Scrub (Kurta Pyjama)',
  'Standard Waist',
  ARRAY[32, 34, 36, 38, 40, 42, 44],
  ARRAY['Dark Blue', 'Navy Blue', 'Maroon'],
  360.00,
  'OT Scrub (Kurta Pyjama) standard edition.',
  TRUE
FROM product_categories
WHERE category_name = 'Scrubs & Uniforms'
ON CONFLICT (product_code) DO UPDATE SET
  product_name = EXCLUDED.product_name,
  trim_detail = EXCLUDED.trim_detail,
  size_options = EXCLUDED.size_options,
  color_options = EXCLUDED.color_options,
  price_inr = EXCLUDED.price_inr,
  is_active = TRUE,
  updated_at = NOW();

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT
  (SELECT product_id FROM products WHERE product_code = 'HE-SCR-012'),
  pi.image_url,
  REPLACE(pi.image_alt, 'Elastic Waist', 'Standard Waist'),
  pi.image_type,
  pi.colour,
  pi.is_primary,
  pi.display_order,
  pi.image_source,
  pi.usage_license
FROM product_images pi
WHERE pi.product_id = (SELECT product_id FROM products WHERE product_code = 'HE-SCR-011')
ON CONFLICT (product_id, image_url) DO NOTHING;

-- 4A. Rename Maxi / Patient Gown (HE-UNI-013) -> Patient Gown (Blue, Regular Size, ₹240)
UPDATE products
SET product_name = 'Patient Gown',
    color_options = ARRAY['Blue'],
    size_label = 'Regular Size',
    updated_at = NOW()
WHERE product_code = 'HE-UNI-013';

UPDATE product_images
SET image_alt = REPLACE(image_alt, 'Maxi / Patient Gown', 'Patient Gown')
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HE-UNI-013');

-- 4B. Add separate Maxi catalogue (HE-UNI-014, ₹225, Sky Blue, Regular Size)
INSERT INTO products
  (product_code, category_id, product_name, size_options, color_options, size_label, price_inr, is_active)
SELECT
  'HE-UNI-014',
  category_id,
  'Maxi',
  ARRAY[]::INTEGER[],
  ARRAY['Sky Blue'],
  'Regular Size',
  225.00,
  TRUE
FROM product_categories
WHERE category_name = 'Scrubs & Uniforms'
ON CONFLICT (product_code) DO UPDATE SET
  product_name = EXCLUDED.product_name,
  color_options = EXCLUDED.color_options,
  size_label = EXCLUDED.size_label,
  price_inr = EXCLUDED.price_inr,
  is_active = TRUE,
  updated_at = NOW();

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
VALUES (
  (SELECT product_id FROM products WHERE product_code = 'HE-UNI-014'),
  '/images/products/sky-blue-doctor-gown-hardik-enterprises.webp',
  'Sky Blue Regular Size Maxi by Hardik Enterprises',
  'primary',
  'Sky Blue',
  TRUE,
  1,
  'Hardik Enterprises Catalogue Upload',
  'Proprietary / Authorised'
)
ON CONFLICT (product_id, image_url) DO NOTHING;

-- 5A. Add Patient Male Dress (HE-UNI-015, ₹240, Blue Check, Regular Size)
INSERT INTO products
  (product_code, category_id, product_name, size_options, color_options, size_label, price_inr, is_active)
SELECT
  'HE-UNI-015',
  category_id,
  'Patient Male Dress',
  ARRAY[]::INTEGER[],
  ARRAY['Blue Check'],
  'Regular Size',
  240.00,
  TRUE
FROM product_categories
WHERE category_name = 'Scrubs & Uniforms'
ON CONFLICT (product_code) DO UPDATE SET
  product_name = EXCLUDED.product_name,
  color_options = EXCLUDED.color_options,
  size_label = EXCLUDED.size_label,
  price_inr = EXCLUDED.price_inr,
  is_active = TRUE,
  updated_at = NOW();

-- 5B. Add Patient Female Dress (HE-UNI-016, ₹240, Pink Check, Regular Size)
INSERT INTO products
  (product_code, category_id, product_name, size_options, color_options, size_label, price_inr, is_active)
SELECT
  'HE-UNI-016',
  category_id,
  'Patient Female Dress',
  ARRAY[]::INTEGER[],
  ARRAY['Pink Check'],
  'Regular Size',
  240.00,
  TRUE
FROM product_categories
WHERE category_name = 'Scrubs & Uniforms'
ON CONFLICT (product_code) DO UPDATE SET
  product_name = EXCLUDED.product_name,
  color_options = EXCLUDED.color_options,
  size_label = EXCLUDED.size_label,
  price_inr = EXCLUDED.price_inr,
  is_active = TRUE,
  updated_at = NOW();

-- 6. Consolidate Cut Sheet (HE-LIN-016 active with 1.5 Metre ₹100 / 2 Metre ₹130; HE-LIN-017 deactivated)
UPDATE products
SET product_name = 'Cut Sheet',
    length_m = NULL,
    option_label = 'Length',
    length_options = ARRAY['1.5 Metre', '2 Metre'],
    size_pricing = '{"1.5 Metre": 100, "2 Metre": 130}'::jsonb,
    price_inr = 100.00,
    is_active = TRUE,
    updated_at = NOW()
WHERE product_code = 'HE-LIN-016';

UPDATE products
SET is_active = FALSE, updated_at = NOW()
WHERE product_code = 'HE-LIN-017';

-- 7. Consolidate Plain Sheet (HE-LIN-018 active with 1.5 Metre ₹95 / 2 Metre ₹120; HE-LIN-019 deactivated)
UPDATE products
SET product_name = 'Plain Sheet',
    length_m = NULL,
    option_label = 'Length',
    length_options = ARRAY['1.5 Metre', '2 Metre'],
    size_pricing = '{"1.5 Metre": 95, "2 Metre": 120}'::jsonb,
    price_inr = 95.00,
    is_active = TRUE,
    updated_at = NOW()
WHERE product_code = 'HE-LIN-018';

UPDATE products
SET is_active = FALSE, updated_at = NOW()
WHERE product_code = 'HE-LIN-019';

-- 8. Consolidate Blanket (HE-LIN-022 active with 1.5 Metre ₹450 / 2 Metre ₹490; HE-LIN-024 deactivated)
UPDATE products
SET product_name = 'Blanket',
    weight_kg = NULL,
    color_options = ARRAY['Red', 'Maroon'],
    option_label = 'Length',
    length_options = ARRAY['1.5 Metre', '2 Metre'],
    size_pricing = '{"1.5 Metre": 450, "2 Metre": 490}'::jsonb,
    price_inr = 450.00,
    is_active = TRUE,
    updated_at = NOW()
WHERE product_code = 'HE-LIN-022';

UPDATE products
SET is_active = FALSE, updated_at = NOW()
WHERE product_code = 'HE-LIN-024';

COMMIT;
