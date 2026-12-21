-- Safe, incremental migration for Hardik Enterprises
-- Preserves all existing tables, columns, and records.

BEGIN;

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS fabric_details TEXT,
    ADD COLUMN IF NOT EXISTS wash_care TEXT,
    ADD COLUMN IF NOT EXISTS min_order_quantity INTEGER NOT NULL DEFAULT 1 CHECK (min_order_quantity >= 1),
    ADD COLUMN IF NOT EXISTS gst_note VARCHAR(120) DEFAULT 'Prices exclude applicable GST unless stated',
    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE enquiries
    ADD COLUMN IF NOT EXISTS enquiry_type VARCHAR(30) NOT NULL DEFAULT 'standard'
        CHECK (enquiry_type IN ('standard', 'bulk')),
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(120),
    ADD COLUMN IF NOT EXISTS email_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS email_error TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_enquiries_idempotency_key
    ON enquiries(idempotency_key)
    WHERE idempotency_key IS NOT NULL;

ALTER TABLE site_settings
    ADD COLUMN IF NOT EXISTS company_name VARCHAR(180) DEFAULT 'Hardik Enterprises',
    ADD COLUMN IF NOT EXISTS gst_number VARCHAR(40),
    ADD COLUMN IF NOT EXISTS logo_url TEXT,
    ADD COLUMN IF NOT EXISTS gst_note VARCHAR(160) DEFAULT 'Prices exclude applicable GST unless stated';

UPDATE products
SET is_featured = TRUE
WHERE sku IN ('HE-OT-001', 'HE-SG-001', 'HE-DA-001', 'HE-NU-001')
  AND is_featured = FALSE;

INSERT INTO site_settings (company_name, business_email, whatsapp_number, business_phone, business_address, gst_note)
SELECT
    'Hardik Enterprises',
    'surabhaitalwar1979@gmail.com',
    '918756263490',
    '+91 87562 63490',
    'Medical Apparel & Healthcare Textile Division, India',
    'Prices exclude applicable GST unless stated'
WHERE NOT EXISTS (SELECT 1 FROM site_settings);

COMMIT;
