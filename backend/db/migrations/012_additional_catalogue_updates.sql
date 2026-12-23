-- Safe incremental migration 012: Blanket KG units, ₹260 Scrub rename, Curtain Door (6/3), ₹460 Scrub Sky Blue, Doctor OT Gown
BEGIN;

-- 1. Blanket (HE-LIN-022): 1.5 KG (₹450) & 2 KG (₹490)
UPDATE products
SET option_label = 'Weight',
    length_options = ARRAY['1.5 KG', '2 KG'],
    size_pricing = '{"1.5 KG": 450, "2 KG": 490}'::jsonb,
    price_inr = 450.00,
    updated_at = NOW()
WHERE product_code = 'HE-LIN-022';

-- 2. Existing ₹260 Scrub (HE-SCR-010): Kurta Pajama Scrub -> OT Scrub (Kurta Pyjama)
UPDATE products
SET product_name = 'OT Scrub (Kurta Pyjama)',
    updated_at = NOW()
WHERE product_code = 'HE-SCR-010';

UPDATE product_images
SET image_alt = REPLACE(image_alt, 'Kurta Pajama Scrub', 'OT Scrub (Kurta Pyjama)')
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HE-SCR-010');

-- 3. Curtain (HE-LIN-014): Keep 3-Fold and add Door (6/3) without inventing a separate price
UPDATE products
SET option_label = 'Size',
    length_options = ARRAY['3-Fold', 'Door (6/3)'],
    size_pricing = '{"3-Fold": 240}'::jsonb,
    updated_at = NOW()
WHERE product_code = 'HE-LIN-014';

-- 4. Existing ₹460 Scrub (HE-SCR-011): Dark Blue -> Sky Blue & Sky Blue OT Scrub primary image
UPDATE products
SET color_options = ARRAY['Sky Blue', 'Navy Blue', 'Maroon'],
    updated_at = NOW()
WHERE product_code = 'HE-SCR-011';

UPDATE product_images
SET image_url = '/images/products/sky-blue-scrub-kurta-pyjama-hardik-enterprises.webp',
    image_alt = 'Sky Blue Elastic Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises',
    colour = 'Sky Blue',
    is_primary = TRUE
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HE-SCR-011')
  AND colour = 'Dark Blue';

-- 5. Doctor Gown (HE-UNI-012): Doctor Gown -> Doctor OT Gown
UPDATE products
SET product_name = 'Doctor OT Gown',
    updated_at = NOW()
WHERE product_code = 'HE-UNI-012';

UPDATE product_images
SET image_alt = REPLACE(image_alt, 'Doctor Gown', 'Doctor OT Gown')
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HE-UNI-012');

COMMIT;
