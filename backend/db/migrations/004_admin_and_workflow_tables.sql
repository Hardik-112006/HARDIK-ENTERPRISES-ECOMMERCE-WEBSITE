-- Safe incremental migration 004: Admin, Customer, Enquiry, Quotation, and Site Settings tables
-- Designed for hardik_enterprises_catalogue without modifying or dropping existing catalogue tables.

BEGIN;

CREATE TABLE IF NOT EXISTS admins (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'admin',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admins_email_lower ON admins (LOWER(email));

CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  business_name VARCHAR(180),
  email VARCHAR(255),
  phone VARCHAR(30) NOT NULL,
  city VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiries (
  id BIGSERIAL PRIMARY KEY,
  reference_code VARCHAR(40) NOT NULL UNIQUE,
  customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
  customer_name VARCHAR(160) NOT NULL,
  business_name VARCHAR(180),
  email VARCHAR(255),
  phone VARCHAR(30) NOT NULL,
  city VARCHAR(120),
  customer_message TEXT,
  message TEXT,
  enquiry_type VARCHAR(30) NOT NULL DEFAULT 'standard'
    CHECK (enquiry_type IN ('standard', 'bulk')),
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  status VARCHAR(30) NOT NULL DEFAULT 'new'
    CHECK (status IN (
      'new',
      'contacted',
      'quotation_created',
      'quotation_sent',
      'negotiation',
      'accepted',
      'confirmed',
      'completed',
      'rejected',
      'cancelled'
    )),
  idempotency_key VARCHAR(120),
  email_status VARCHAR(30) NOT NULL DEFAULT 'pending',
  email_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_enquiries_idempotency_key
  ON enquiries(idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS enquiry_items (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  product_id BIGINT REFERENCES products(product_id) ON DELETE SET NULL,
  variant_id BIGINT,
  product_name_snapshot VARCHAR(180) NOT NULL,
  sku_snapshot VARCHAR(80),
  variant_snapshot VARCHAR(160),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_snapshot NUMERIC(12,2) NOT NULL CHECK (unit_price_snapshot >= 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS quotations (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  quotation_number VARCHAR(40) NOT NULL UNIQUE,
  version INTEGER NOT NULL DEFAULT 1,
  quotation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until DATE,
  customer_name VARCHAR(160) NOT NULL,
  contact_person VARCHAR(160),
  customer_whatsapp VARCHAR(30) NOT NULL,
  customer_email VARCHAR(255),
  organisation_name VARCHAR(180),
  city VARCHAR(120),
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  taxable_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (taxable_amount >= 0),
  gst_percentage NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (gst_percentage >= 0),
  gst_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (gst_amount >= 0),
  delivery_charges NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (delivery_charges >= 0),
  customisation_charges NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (customisation_charges >= 0),
  grand_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (grand_total >= 0),
  payment_terms TEXT,
  delivery_timeline TEXT,
  notes TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'sent', 'accepted', 'rejected', 'superseded')),
  whatsapp_status VARCHAR(30) NOT NULL DEFAULT 'not_sent',
  whatsapp_error TEXT,
  whatsapp_sent_at TIMESTAMPTZ,
  email_status VARCHAR(30) NOT NULL DEFAULT 'not_sent',
  email_error TEXT,
  email_sent_at TIMESTAMPTZ,
  customer_response TEXT,
  created_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotation_items (
  id BIGSERIAL PRIMARY KEY,
  quotation_id BIGINT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  product_id BIGINT REFERENCES products(product_id) ON DELETE SET NULL,
  product_name VARCHAR(180) NOT NULL,
  sku VARCHAR(80),
  variant_details VARCHAR(160),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS enquiry_status_history (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  previous_status VARCHAR(30),
  new_status VARCHAR(30) NOT NULL,
  changed_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_settings (
  id BIGSERIAL PRIMARY KEY,
  company_name VARCHAR(180) DEFAULT 'Hardik Enterprises',
  business_email VARCHAR(255),
  whatsapp_number VARCHAR(30),
  business_phone VARCHAR(30),
  business_address TEXT,
  gst_number VARCHAR(40),
  logo_url TEXT,
  gst_note VARCHAR(160) DEFAULT 'Prices exclude applicable GST unless stated',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO site_settings (company_name, business_email, whatsapp_number, business_phone, business_address, gst_note)
SELECT
  'Hardik Enterprises',
  'surabhaitalwar1979@gmail.com',
  '918756263490',
  '+91 87562 63490',
  'Medical Apparel & Healthcare Textile Division, India',
  'Prices exclude applicable GST unless stated'
WHERE NOT EXISTS (SELECT 1 FROM site_settings);

CREATE INDEX IF NOT EXISTS idx_quotations_enquiry_id ON quotations(enquiry_id, version DESC);
CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id ON quotation_items(quotation_id);
CREATE INDEX IF NOT EXISTS idx_enquiry_status_history_enquiry_id ON enquiry_status_history(enquiry_id, created_at DESC);

COMMIT;
