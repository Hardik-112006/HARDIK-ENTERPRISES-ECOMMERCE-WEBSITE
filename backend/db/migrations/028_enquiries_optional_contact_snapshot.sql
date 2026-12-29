-- Migration 028:
-- Customer details are stored in customers and linked by enquiries.customer_id.
-- The API does not fill enquiries.customer_name / phone, and guest cart leads have neither,
-- so the NOT NULL rules from migration 004 made every enquiry fail on a fresh database.
BEGIN;

ALTER TABLE enquiries
  ALTER COLUMN customer_name DROP NOT NULL,
  ALTER COLUMN phone DROP NOT NULL;

COMMIT;
