-- Safe incremental migration 020: Add HR-020 Kitchen Apron next to HR-019 Cut Sheet
BEGIN;

INSERT INTO products
  (product_code, category_id, product_name, size_options, color_options, size_label, price_inr, display_order, is_active)
SELECT
  'HR-020',
  category_id,
  'Kitchen Apron',
  ARRAY[]::INTEGER[],
  ARRAY['Red', 'Blue Check', 'Pink Check'],
  'Regular',
  200.00,
  20,
  TRUE
FROM product_categories
WHERE category_name = 'Aprons'
ON CONFLICT (product_code) DO UPDATE SET
  product_name = EXCLUDED.product_name,
  color_options = EXCLUDED.color_options,
  size_label = EXCLUDED.size_label,
  price_inr = EXCLUDED.price_inr,
  display_order = EXCLUDED.display_order,
  is_active = TRUE,
  updated_at = NOW();

COMMIT;
