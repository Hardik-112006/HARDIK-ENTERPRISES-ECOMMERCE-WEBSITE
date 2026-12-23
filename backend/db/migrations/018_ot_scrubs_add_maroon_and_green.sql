-- Safe incremental migration 018: Add Maroon to HR-004 and Green to HR-005 & HR-006 with matching images
BEGIN;

UPDATE products
SET color_options = array_append(color_options, 'Maroon'),
    updated_at = NOW()
WHERE product_code = 'HR-004'
  AND NOT ('Maroon' = ANY(color_options));

UPDATE products
SET color_options = array_append(color_options, 'Green'),
    updated_at = NOW()
WHERE product_code IN ('HR-005', 'HR-006')
  AND NOT ('Green' = ANY(color_options));

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
VALUES (
  (SELECT product_id FROM products WHERE product_code = 'HR-004'),
  '/images/products/maroon-scrub-kurta-pyjama-hardik-enterprises.webp',
  'Maroon OT Scrub (Kurta Pyjama) by Hardik Enterprises',
  'colour_variant',
  'Maroon',
  FALSE,
  4,
  'Hardik Enterprises Catalogue Upload',
  'Proprietary / Authorised'
)
ON CONFLICT (product_id, image_url) DO NOTHING;

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
VALUES (
  (SELECT product_id FROM products WHERE product_code = 'HR-005'),
  '/images/products/green-scrub-kurta-pyjama-hardik-enterprises.webp',
  'Green Standard Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises',
  'colour_variant',
  'Green',
  FALSE,
  4,
  'Hardik Enterprises Catalogue Upload',
  'Proprietary / Authorised'
)
ON CONFLICT (product_id, image_url) DO NOTHING;

INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
VALUES (
  (SELECT product_id FROM products WHERE product_code = 'HR-006'),
  '/images/products/green-scrub-kurta-pyjama-hardik-enterprises.webp',
  'Green Elastic Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises',
  'colour_variant',
  'Green',
  FALSE,
  4,
  'Hardik Enterprises Catalogue Upload',
  'Proprietary / Authorised'
)
ON CONFLICT (product_id, image_url) DO NOTHING;

COMMIT;
