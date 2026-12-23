-- Safe incremental migration 016: Add Pink and Red colour options to HR-010 (Pillow Cover)
BEGIN;

UPDATE products
SET color_options = ARRAY['White', 'Green', 'Maroon', 'Blue', 'Pink', 'Red'],
    updated_at = NOW()
WHERE product_code = 'HR-010';

COMMIT;
