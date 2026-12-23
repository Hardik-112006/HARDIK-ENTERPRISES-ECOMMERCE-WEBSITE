-- Safe incremental migration 021: Update product_images with newly uploaded verified assets
-- Strictly excludes HR-013 (Patient Male Dress), HR-014 (Patient Female Dress), HR-015 (Patient Gown), and HR-020 (Kitchen Apron).

BEGIN;

-- Clear and re-map only the updated non-excluded products (preserving HR-003, HR-009, HR-013, HR-014, HR-015, HR-017, HR-020)
DELETE FROM product_images
WHERE product_id IN (
  SELECT product_id FROM products
  WHERE product_code IN ('HR-001','HR-002','HR-004','HR-005','HR-006','HR-007','HR-008','HR-010','HR-011','HR-012','HR-016','HR-018','HR-019')
);

WITH mappings(code, url, alt, img_type, colour, is_primary, ord) AS (
  VALUES
  -- HR-001: Apron Cotton (White, Sky Blue; Navy Blue pending photo)
  ('HR-001', '/images/products/white-half-sleeve-medical-apron-v2.webp', 'White Half Sleeve Cotton Medical Apron by Hardik Enterprises', 'primary', 'White', TRUE, 1),
  ('HR-001', '/images/products/white-full-sleeve-medical-apron-v2.webp', 'White Full Sleeve Cotton Medical Apron by Hardik Enterprises', 'gallery', 'White', FALSE, 2),
  ('HR-001', '/images/products/sky-blue-half-sleeve-medical-apron-v2.webp', 'Sky Blue Half Sleeve Cotton Medical Apron by Hardik Enterprises', 'colour_variant', 'Sky Blue', FALSE, 3),
  ('HR-001', '/images/products/sky-blue-full-sleeve-medical-apron-v2.webp', 'Sky Blue Full Sleeve Cotton Medical Apron by Hardik Enterprises', 'gallery', 'Sky Blue', FALSE, 4),

  -- HR-002: Apron Terrycot (White, Green, Blue, Maroon)
  ('HR-002', '/images/products/white-half-sleeve-medical-apron-v2.webp', 'White Half Sleeve Terrycot Medical Apron by Hardik Enterprises', 'primary', 'White', TRUE, 1),
  ('HR-002', '/images/products/white-full-sleeve-medical-apron-v2.webp', 'White Full Sleeve Terrycot Medical Apron by Hardik Enterprises', 'gallery', 'White', FALSE, 2),
  ('HR-002', '/images/products/green-half-sleeve-medical-apron-v2.webp', 'Green Half Sleeve Terrycot Medical Apron by Hardik Enterprises', 'colour_variant', 'Green', FALSE, 3),
  ('HR-002', '/images/products/green-full-sleeve-medical-apron-v2.webp', 'Green Full Sleeve Terrycot Medical Apron by Hardik Enterprises', 'gallery', 'Green', FALSE, 4),
  ('HR-002', '/images/products/sky-blue-half-sleeve-medical-apron-v2.webp', 'Blue Half Sleeve Terrycot Medical Apron by Hardik Enterprises', 'colour_variant', 'Blue', FALSE, 5),
  ('HR-002', '/images/products/sky-blue-full-sleeve-medical-apron-v2.webp', 'Blue Full Sleeve Terrycot Medical Apron by Hardik Enterprises', 'gallery', 'Blue', FALSE, 6),
  ('HR-002', '/images/products/maroon-half-sleeve-medical-apron-v2.webp', 'Maroon Half Sleeve Terrycot Medical Apron by Hardik Enterprises', 'colour_variant', 'Maroon', FALSE, 7),
  ('HR-002', '/images/products/maroon-full-sleeve-medical-apron-v2.webp', 'Maroon Full Sleeve Terrycot Medical Apron by Hardik Enterprises', 'gallery', 'Maroon', FALSE, 8),

  -- HR-004: OT Scrub ₹260 (Light Blue, Dark Blue, Green, Light Green, Maroon)
  ('HR-004', '/images/products/sky-blue-ot-scrub-v2.webp', 'Light Blue OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'primary', 'Light Blue', TRUE, 1),
  ('HR-004', '/images/products/navy-blue-ot-scrub-v2.webp', 'Dark Blue OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Dark Blue', FALSE, 2),
  ('HR-004', '/images/products/green-ot-scrub-v2.webp', 'Green OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Green', FALSE, 3),
  ('HR-004', '/images/products/light-green-ot-scrub-v2.webp', 'Light Green OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Light Green', FALSE, 4),
  ('HR-004', '/images/products/maroon-ot-scrub-v2.webp', 'Maroon OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Maroon', FALSE, 5),

  -- HR-005: OT Scrub ₹360 (Sky Blue, Navy Blue, Maroon, Light Green, Green)
  ('HR-005', '/images/products/sky-blue-ot-scrub-v2.webp', 'Sky Blue Standard Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'primary', 'Sky Blue', TRUE, 1),
  ('HR-005', '/images/products/navy-blue-ot-scrub-v2.webp', 'Navy Blue Standard Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Navy Blue', FALSE, 2),
  ('HR-005', '/images/products/maroon-ot-scrub-v2.webp', 'Maroon Standard Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Maroon', FALSE, 3),
  ('HR-005', '/images/products/light-green-ot-scrub-v2.webp', 'Light Green Standard Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Light Green', FALSE, 4),
  ('HR-005', '/images/products/green-ot-scrub-v2.webp', 'Green Standard Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Green', FALSE, 5),

  -- HR-006: OT Scrub ₹460 (Sky Blue, Navy Blue, Maroon, Light Green, Green)
  ('HR-006', '/images/products/sky-blue-ot-scrub-v2.webp', 'Sky Blue Elastic Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'primary', 'Sky Blue', TRUE, 1),
  ('HR-006', '/images/products/navy-blue-ot-scrub-v2.webp', 'Navy Blue Elastic Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Navy Blue', FALSE, 2),
  ('HR-006', '/images/products/maroon-ot-scrub-v2.webp', 'Maroon Elastic Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Maroon', FALSE, 3),
  ('HR-006', '/images/products/light-green-ot-scrub-v2.webp', 'Light Green Elastic Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Light Green', FALSE, 4),
  ('HR-006', '/images/products/green-ot-scrub-v2.webp', 'Green Elastic Waist OT Scrub (Kurta Pyjama) by Hardik Enterprises', 'colour_variant', 'Green', FALSE, 5),

  -- HR-007: Doctor OT Gown (Green, Blue)
  ('HR-007', '/images/products/green-doctor-ot-gown-v2.webp', 'Green Doctor OT Gown by Hardik Enterprises', 'primary', 'Green', TRUE, 1),
  ('HR-007', '/images/products/blue-doctor-ot-gown-v2.webp', 'Blue Doctor OT Gown by Hardik Enterprises', 'colour_variant', 'Blue', FALSE, 2),

  -- HR-008: Cap (Green, Sky Blue)
  ('HR-008', '/images/products/green-surgical-cap-v2.webp', 'Green Surgical Cap by Hardik Enterprises', 'primary', 'Green', TRUE, 1),
  ('HR-008', '/images/products/sky-blue-surgical-cap-v2.webp', 'Sky Blue Surgical Cap by Hardik Enterprises', 'colour_variant', 'Sky Blue', FALSE, 2),

  -- HR-010: Pillow Cover (White, Green, Maroon, Blue, Pink, Red)
  ('HR-010', '/images/products/white-pillow-cover-v2.webp', 'White Hospital Pillow Cover by Hardik Enterprises', 'primary', 'White', TRUE, 1),
  ('HR-010', '/images/products/green-pillow-cover-v2.webp', 'Green Hospital Pillow Cover by Hardik Enterprises', 'colour_variant', 'Green', FALSE, 2),
  ('HR-010', '/images/products/maroon-pillow-cover-v2.webp', 'Maroon Hospital Pillow Cover by Hardik Enterprises', 'colour_variant', 'Maroon', FALSE, 3),
  ('HR-010', '/images/products/blue-pillow-cover-v2.webp', 'Blue Hospital Pillow Cover by Hardik Enterprises', 'colour_variant', 'Blue', FALSE, 4),
  ('HR-010', '/images/products/pink-pillow-cover-v2.webp', 'Pink Hospital Pillow Cover by Hardik Enterprises', 'colour_variant', 'Pink', FALSE, 5),
  ('HR-010', '/images/products/red-pillow-cover-v2.webp', 'Red Hospital Pillow Cover by Hardik Enterprises', 'colour_variant', 'Red', FALSE, 6),

  -- HR-011: Bedsheet (Blue, Green, White, Maroon, Pink, Red)
  ('HR-011', '/images/products/blue-hospital-bedsheet-v2.webp', 'Blue Hospital Bedsheet by Hardik Enterprises', 'primary', 'Blue', TRUE, 1),
  ('HR-011', '/images/products/green-hospital-bedsheet-v2.webp', 'Green Hospital Bedsheet by Hardik Enterprises', 'colour_variant', 'Green', FALSE, 2),
  ('HR-011', '/images/products/white-hospital-bedsheet-v2.webp', 'White Hospital Bedsheet by Hardik Enterprises', 'colour_variant', 'White', FALSE, 3),
  ('HR-011', '/images/products/maroon-hospital-bedsheet-v2.webp', 'Maroon Hospital Bedsheet by Hardik Enterprises', 'colour_variant', 'Maroon', FALSE, 4),
  ('HR-011', '/images/products/pink-hospital-bedsheet-v2.webp', 'Pink Hospital Bedsheet by Hardik Enterprises', 'colour_variant', 'Pink', FALSE, 5),
  ('HR-011', '/images/products/red-hospital-bedsheet-v2.webp', 'Red Hospital Bedsheet by Hardik Enterprises', 'colour_variant', 'Red', FALSE, 6),

  -- HR-012: Blanket (Red, Maroon)
  ('HR-012', '/images/products/red-hospital-blanket-v2.webp', 'Red Hospital Blanket by Hardik Enterprises', 'primary', 'Red', TRUE, 1),
  ('HR-012', '/images/products/maroon-hospital-blanket-v2.webp', 'Maroon Hospital Blanket by Hardik Enterprises', 'colour_variant', 'Maroon', FALSE, 2),

  -- HR-016: Maxi (Sky Blue)
  ('HR-016', '/images/products/sky-blue-maxi-v2.webp', 'Sky Blue Hospital Maxi by Hardik Enterprises', 'primary', 'Sky Blue', TRUE, 1),

  -- HR-018: Curtain (Green: 3-Fold primary + Track Curtain gallery)
  ('HR-018', '/images/products/green-three-fold-curtain-v2.webp', 'Green 3-Fold Hospital Bedside Curtain by Hardik Enterprises', 'primary', 'Green', TRUE, 1),
  ('HR-018', '/images/products/green-track-curtain-v2.webp', 'Green Hospital Track Curtain by Hardik Enterprises', 'gallery', 'Green', FALSE, 2),

  -- HR-019: Cut Sheet (Green)
  ('HR-019', '/images/products/green-cut-sheet-v2.webp', 'Green Hospital Cut Sheet by Hardik Enterprises', 'primary', 'Green', TRUE, 1)
)
INSERT INTO product_images (product_id, image_url, image_alt, image_type, colour, is_primary, display_order, image_source, usage_license)
SELECT
  p.product_id, m.url, m.alt, m.img_type, m.colour, m.is_primary, m.ord,
  'Hardik Enterprises Catalogue Upload', 'Proprietary / Authorised'
FROM mappings m
JOIN products p ON p.product_code = m.code
ON CONFLICT (product_id, image_url) DO UPDATE SET
  image_alt = EXCLUDED.image_alt,
  image_type = EXCLUDED.image_type,
  colour = EXCLUDED.colour,
  is_primary = EXCLUDED.is_primary,
  display_order = EXCLUDED.display_order;

COMMIT;
