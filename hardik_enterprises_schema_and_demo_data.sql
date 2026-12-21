-- Hardik Enterprises: PostgreSQL schema + demo catalogue
-- IMPORTANT: All product prices and stock values below are DEMO DATA.
-- Replace them with approved business values before publishing the website.
-- Create a database named hardik_enterprises first, then run this script inside it.

BEGIN;

CREATE TABLE IF NOT EXISTS categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(140) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES categories(id),
    name VARCHAR(180) NOT NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    sku VARCHAR(80) NOT NULL UNIQUE,
    short_description VARCHAR(300),
    description TEXT,
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_variants (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    size VARCHAR(40) NOT NULL DEFAULT 'One Size',
    colour VARCHAR(60) NOT NULL DEFAULT 'Standard',
    stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (product_id, size, colour)
);

CREATE TABLE IF NOT EXISTS admins (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'manager')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    business_name VARCHAR(180),
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    city VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiries (
    id BIGSERIAL PRIMARY KEY,
    reference_code VARCHAR(40) NOT NULL UNIQUE,
    customer_id BIGINT NOT NULL REFERENCES customers(id),
    status VARCHAR(30) NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'contacted', 'quotation_sent', 'confirmed', 'completed', 'cancelled')),
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    customer_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiry_items (
    id BIGSERIAL PRIMARY KEY,
    enquiry_id BIGINT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
    product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
    product_name_snapshot VARCHAR(180) NOT NULL,
    sku_snapshot VARCHAR(80),
    variant_snapshot VARCHAR(160),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_snapshot NUMERIC(12,2) NOT NULL CHECK (unit_price_snapshot >= 0),
    line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS site_settings (
    id BIGSERIAL PRIMARY KEY,
    business_email VARCHAR(255),
    whatsapp_number VARCHAR(30),
    business_phone VARCHAR(30),
    business_address TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_customer_id ON enquiries(customer_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_status_created ON enquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiry_items_enquiry_id ON enquiry_items(enquiry_id);

-- Eight requested product categories
INSERT INTO categories (name, slug, description) VALUES
('OT Scrub Suits', 'ot-scrub-suits', 'Medical scrub suits for operating theatre and clinical environments.'),
('Surgical Gowns', 'surgical-gowns', 'Gowns for surgical and clinical use. Confirm specifications before ordering.'),
('Doctor Aprons', 'doctor-aprons', 'Doctor coats, lab coats and clinical aprons.'),
('Nurse Uniforms', 'nurse-uniforms', 'Uniforms for nursing and healthcare staff.'),
('Patient Wear', 'patient-wear', 'Patient gowns and hospital garments.'),
('OT Caps & Accessories', 'ot-caps-accessories', 'Operating theatre caps and related accessories.'),
('Hospital Bedsheets & Linen', 'hospital-bedsheets-linen', 'Bedsheets, pillow covers and hospital linen.'),
('Other Products', 'other-products', 'Additional healthcare apparel and hospital textile products.')
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- Demo products. Prices are illustrative only, not Hardik Enterprises' actual quotations.
INSERT INTO products
(category_id, name, slug, sku, short_description, description, price, currency)
SELECT c.id, v.name, v.slug, v.sku, v.short_description, v.description, v.price, 'INR'
FROM (VALUES
('ot-scrub-suits','Unisex OT Scrub Suit','ot-scrub-suit-unisex','HE-OT-001','Demo unisex scrub set.','Demo listing. Confirm fabric, size chart, colours and final specifications.',899.00),
('ot-scrub-suits','Premium V-Neck Scrub Suit','premium-v-neck-scrub-suit','HE-OT-002','Demo V-neck scrub set.','Demo listing. Confirm fabric, size chart, colours and final specifications.',1099.00),
('surgical-gowns','Reusable Surgical Gown','reusable-surgical-gown','HE-SG-001','Demo reusable gown listing.','Demo listing. Confirm material, intended use, standards and specifications before sale.',799.00),
('surgical-gowns','Disposable Surgical Gown','disposable-surgical-gown','HE-SG-002','Demo disposable gown listing.','Demo listing. Confirm material, intended use, standards and specifications before sale.',249.00),
('doctor-aprons','Classic Doctor Apron','classic-doctor-apron','HE-DA-001','Demo white doctor coat.','Demo listing. Confirm fabric, length, fit and available sizes.',699.00),
('doctor-aprons','Premium Lab Coat','premium-lab-coat','HE-DA-002','Demo premium lab coat.','Demo listing. Confirm fabric, length, fit and available sizes.',899.00),
('nurse-uniforms','Nursing Uniform Set','nursing-uniform-set','HE-NU-001','Demo nursing uniform set.','Demo listing. Confirm fabric, colour options and size chart.',999.00),
('nurse-uniforms','Nurse Tunic','nurse-tunic','HE-NU-002','Demo nurse tunic.','Demo listing. Confirm fabric, colour options and size chart.',649.00),
('patient-wear','Patient Gown','patient-gown','HE-PW-001','Demo patient gown.','Demo listing. Confirm fabric, closure style and available sizes.',399.00),
('patient-wear','Patient Pyjama Set','patient-pyjama-set','HE-PW-002','Demo patient wear set.','Demo listing. Confirm fabric, fit and available sizes.',549.00),
('ot-caps-accessories','Reusable OT Cap','reusable-ot-cap','HE-OTC-001','Demo reusable OT cap.','Demo listing. Confirm fabric, fit and wash-care details.',99.00),
('ot-caps-accessories','Surgical Head Cover','surgical-head-cover','HE-OTC-002','Demo surgical head cover.','Demo listing. Confirm material and intended use.',129.00),
('hospital-bedsheets-linen','Hospital Bedsheet','hospital-bedsheet','HE-HL-001','Demo hospital bedsheet.','Demo listing. Confirm dimensions, fabric, GSM and colour.',499.00),
('hospital-bedsheets-linen','Pillow Cover','hospital-pillow-cover','HE-HL-002','Demo pillow cover.','Demo listing. Confirm dimensions, fabric and colour.',149.00),
('other-products','Medical Utility Fabric Bag','medical-utility-fabric-bag','HE-OP-001','Demo utility bag listing.','Demo listing. Confirm material, dimensions and intended use.',199.00),
('other-products','Healthcare Textile Accessory','healthcare-textile-accessory','HE-OP-002','Demo healthcare textile accessory.','Replace this placeholder with an actual product before launch.',299.00)
) AS v(category_slug, name, slug, sku, short_description, description, price)
JOIN categories c ON c.slug = v.category_slug
ON CONFLICT (slug) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    name = EXCLUDED.name,
    sku = EXCLUDED.sku,
    short_description = EXCLUDED.short_description,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    currency = EXCLUDED.currency;

-- Demo variants for every seeded product. These are examples; edit for actual stock/sizes/colours.
INSERT INTO product_variants (product_id, size, colour, stock_quantity, is_available)
SELECT p.id, v.size, v.colour, 25, TRUE
FROM products p
CROSS JOIN (VALUES
    ('S'), ('M'), ('L'), ('XL')
) AS v(size)
WHERE p.sku IN ('HE-OT-001','HE-OT-002','HE-DA-001','HE-DA-002','HE-NU-001','HE-NU-002','HE-PW-001','HE-PW-002')
ON CONFLICT (product_id, size, colour) DO NOTHING;

INSERT INTO product_variants (product_id, size, colour, stock_quantity, is_available)
SELECT p.id, 'One Size', 'Standard', 50, TRUE
FROM products p
WHERE p.sku IN ('HE-SG-001','HE-SG-002','HE-OTC-001','HE-OTC-002','HE-HL-001','HE-HL-002','HE-OP-001','HE-OP-002')
ON CONFLICT (product_id, size, colour) DO NOTHING;

COMMIT;

-- Quick verification queries:
-- SELECT c.name AS category, p.name AS product, p.sku, p.price
-- FROM products p JOIN categories c ON c.id = p.category_id
-- ORDER BY c.name, p.name;
--
-- SELECT COUNT(*) AS demo_product_count FROM products;
