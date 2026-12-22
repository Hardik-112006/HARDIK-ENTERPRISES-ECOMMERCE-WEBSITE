-- Safe incremental migration 003: Product Images & Multi-Colour Gallery
BEGIN;

CREATE TABLE IF NOT EXISTS product_images (
  image_id BIGSERIAL PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  image_alt VARCHAR(240) NOT NULL,
  image_type VARCHAR(40) NOT NULL DEFAULT 'primary',
  colour VARCHAR(60),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  image_source VARCHAR(160),
  usage_license VARCHAR(160),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, image_url)
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON product_images(product_id, is_primary DESC, display_order ASC);
CREATE INDEX IF NOT EXISTS idx_product_images_colour ON product_images(product_id, colour);

COMMIT;
