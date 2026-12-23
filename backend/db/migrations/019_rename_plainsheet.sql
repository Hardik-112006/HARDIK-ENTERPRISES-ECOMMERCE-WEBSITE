-- Safe incremental migration 019: Rename HR-017 Plain Sheet -> Plainsheet / Drawsheet / Towel
BEGIN;

UPDATE products
SET product_name = 'Plainsheet / Drawsheet / Towel',
    updated_at = NOW()
WHERE product_code = 'HR-017';

UPDATE product_images
SET image_alt = REPLACE(image_alt, 'Plain Sheet', 'Plainsheet / Drawsheet / Towel')
WHERE product_id = (SELECT product_id FROM products WHERE product_code = 'HR-017');

COMMIT;
