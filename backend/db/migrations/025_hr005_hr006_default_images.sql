-- Migration 025:
-- 1. HR-005: Set Green (/images/products/green-ot-scrub-v2.webp) as primary/default catalogue image
-- 2. HR-006: Set Navy Blue (/images/products/navy-blue-ot-scrub-v2.webp) as primary/default catalogue image

BEGIN;

-- 1. HR-005: Green primary
UPDATE product_images
SET is_primary = FALSE,
    display_order = CASE WHEN colour = 'Sky Blue' THEN 2 ELSE display_order + 1 END
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-005')
  AND colour <> 'Green';

UPDATE product_images
SET is_primary = TRUE,
    display_order = 1
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-005')
  AND colour = 'Green';

-- 2. HR-006: Navy Blue primary
UPDATE product_images
SET is_primary = FALSE,
    display_order = CASE WHEN colour = 'Sky Blue' THEN 2 ELSE display_order + 1 END
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-006')
  AND colour <> 'Navy Blue';

UPDATE product_images
SET is_primary = TRUE,
    display_order = 1
WHERE product_id IN (SELECT product_id FROM products WHERE product_code = 'HR-006')
  AND colour = 'Navy Blue';

COMMIT;
