-- Deployment-safe, idempotent migration 014:
-- 1) Remove unwanted "Medical Apparel & Healthcare Textile Division, India" location text
-- 2) Assign new Catalogue IDs HR-001 through HR-019 preserving product_id PKs and all foreign keys

BEGIN;

UPDATE site_settings
SET business_address = NULL,
    updated_at = NOW()
WHERE business_address ILIKE '%Medical Apparel & Healthcare Textile Division%';

DO $$
DECLARE
  mapping CONSTANT TEXT[][] := ARRAY[
    ARRAY['HE-APR-001', 'HR-001'],
    ARRAY['HE-APR-002', 'HR-002'],
    ARRAY['HE-APR-003', 'HR-003'],
    ARRAY['HE-SCR-010', 'HR-004'],
    ARRAY['HE-SCR-012', 'HR-005'],
    ARRAY['HE-SCR-011', 'HR-006'],
    ARRAY['HE-UNI-012', 'HR-007'],
    ARRAY['HE-ACC-020', 'HR-008'],
    ARRAY['HE-ACC-021', 'HR-009'],
    ARRAY['HE-LIN-023', 'HR-010'],
    ARRAY['HE-LIN-015', 'HR-011'],
    ARRAY['HE-LIN-022', 'HR-012'],
    ARRAY['HE-UNI-015', 'HR-013'],
    ARRAY['HE-UNI-016', 'HR-014'],
    ARRAY['HE-UNI-013', 'HR-015'],
    ARRAY['HE-UNI-014', 'HR-016'],
    ARRAY['HE-LIN-018', 'HR-017'],
    ARRAY['HE-LIN-014', 'HR-018'],
    ARRAY['HE-LIN-016', 'HR-019']
  ];
  pair TEXT[];
BEGIN
  FOREACH pair SLICE 1 IN ARRAY mapping LOOP
    UPDATE products
    SET product_code = pair[2],
        updated_at = NOW()
    WHERE product_code = pair[1]
      AND NOT EXISTS (SELECT 1 FROM products p2 WHERE p2.product_code = pair[2]);

    UPDATE enquiry_items SET sku_snapshot = pair[2] WHERE sku_snapshot = pair[1];
    UPDATE quotation_items SET sku = pair[2] WHERE sku = pair[1];
    IF to_regclass('public.product_price_audit') IS NOT NULL THEN
      UPDATE product_price_audit SET product_code = pair[2] WHERE product_code = pair[1];
    END IF;
  END LOOP;
END $$;

COMMIT;
