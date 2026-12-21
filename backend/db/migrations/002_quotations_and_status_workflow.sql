-- Safe incremental migration 002: Quotations, Quotation Items, Status History & Expanded Workflow
BEGIN;

DO $$
DECLARE
  cname text;
BEGIN
  SELECT conname INTO cname
  FROM pg_constraint
  WHERE conrelid = 'enquiries'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) LIKE '%status%';
  IF cname IS NOT NULL THEN
    EXECUTE format('ALTER TABLE enquiries DROP CONSTRAINT %I', cname);
  END IF;
END $$;

ALTER TABLE enquiries
  ADD CONSTRAINT enquiries_status_check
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
  ));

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
  product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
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

CREATE INDEX IF NOT EXISTS idx_quotations_enquiry_id ON quotations(enquiry_id, version DESC);
CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id ON quotation_items(quotation_id);
CREATE INDEX IF NOT EXISTS idx_enquiry_status_history_enquiry_id ON enquiry_status_history(enquiry_id, created_at DESC);

COMMIT;
