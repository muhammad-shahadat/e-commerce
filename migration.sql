-- v1 -> v2 migration. Run on a Neon BRANCH first. All-or-nothing: any error rolls everything back.
BEGIN;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE OR REPLACE FUNCTION update_updated_at_column() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = CURRENT_TIMESTAMP; RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL, username VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL,
  hash_password VARCHAR(255) NOT NULL, role VARCHAR(20) NOT NULL DEFAULT 'admin',
  is_banned BOOLEAN NOT NULL DEFAULT FALSE, last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP);
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower ON users (LOWER(email));
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username_lower ON users (LOWER(username));

CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name VARCHAR(120) NOT NULL DEFAULT 'Shopper', currency_code VARCHAR(10) NOT NULL DEFAULT 'BDT',
  currency_symbol VARCHAR(10) NOT NULL DEFAULT '৳',
  shipping_inside_dhaka NUMERIC(10,2) NOT NULL DEFAULT 60 CHECK (shipping_inside_dhaka >= 0),
  shipping_outside_dhaka NUMERIC(10,2) NOT NULL DEFAULT 120 CHECK (shipping_outside_dhaka >= 0),
  free_shipping_threshold NUMERIC(12,2) CHECK (free_shipping_threshold >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  contact_email VARCHAR(150), contact_phone VARCHAR(20),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP);
INSERT INTO store_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS is_default BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE product_images ADD COLUMN IF NOT EXISTS option_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS option_value VARCHAR(100),
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0);
-- keep only one main image per product
UPDATE product_images SET is_main = FALSE WHERE id IN (
  SELECT id FROM (SELECT id, row_number() OVER (PARTITION BY product_id ORDER BY created_at, id) n
                  FROM product_images WHERE is_main) x WHERE n > 1);
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_images_single_main ON product_images (product_id) WHERE is_main;
UPDATE products SET discount_percent = COALESCE(discount_percent,0), is_active = COALESCE(is_active,TRUE),
  sold_count = COALESCE(sold_count,0), view_count = COALESCE(view_count,0)
  WHERE discount_percent IS NULL OR is_active IS NULL OR sold_count IS NULL OR view_count IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_variant_options_variant_name ON variant_options (product_variant_id, LOWER(option_name));

ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number VARCHAR(30),
  ADD COLUMN IF NOT EXISTS tracking_token UUID NOT NULL DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS subtotal NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS stock_restored BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS admin_note TEXT,
  ADD COLUMN IF NOT EXISTS courier_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS courier_tracking_id VARCHAR(120);
-- old orders: stock_restored = TRUE so cancelling them never adds stock
WITH old AS (SELECT id, row_number() OVER (ORDER BY created_at, id) n FROM orders WHERE order_number IS NULL)
UPDATE orders o SET order_number = 'ORD-OLD-' || lpad(old.n::text, 6, '0'),
  shipping_charge = CASE WHEN o.total >= o.shipping_charge THEN o.shipping_charge ELSE 0 END,
  subtotal = CASE WHEN o.total >= o.shipping_charge THEN o.total - o.shipping_charge ELSE o.total END,
  stock_restored = TRUE
FROM old WHERE o.id = old.id;
ALTER TABLE orders ALTER COLUMN order_number SET NOT NULL, ALTER COLUMN subtotal SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_order_number ON orders (order_number);
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_tracking_token ON orders (tracking_token);

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS product_title_snapshot VARCHAR(200),
  ADD COLUMN IF NOT EXISTS variant_label_snapshot VARCHAR(255),
  ADD COLUMN IF NOT EXISTS sku_snapshot VARCHAR(100),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE order_items i SET product_title_snapshot = p.title,
  sku_snapshot = (SELECT sku FROM product_variants v WHERE v.id = i.product_variant_id),
  variant_label_snapshot = (SELECT left(string_agg(option_name || ': ' || option_value, ', ' ORDER BY option_name), 255)
                            FROM variant_options vo WHERE vo.product_variant_id = i.product_variant_id)
FROM products p WHERE p.id = i.product_id AND i.product_title_snapshot IS NULL;
ALTER TABLE order_items ALTER COLUMN product_title_snapshot SET NOT NULL;

-- block deleting things that orders or products still use
ALTER TABLE product_variants DROP CONSTRAINT IF EXISTS uq_product_variants_id_product CASCADE;
ALTER TABLE product_variants ADD CONSTRAINT uq_product_variants_id_product UNIQUE (id, product_id);
ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_product_variant_id_fkey,
  DROP CONSTRAINT IF EXISTS fk_order_items_variant_product,
  ADD CONSTRAINT fk_order_items_variant_product FOREIGN KEY (product_variant_id, product_id)
    REFERENCES product_variants (id, product_id) ON DELETE RESTRICT;
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_parent_id_fkey,
  ADD CONSTRAINT categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE RESTRICT;
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_id_fkey,
  ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT;

DROP TRIGGER IF EXISTS set_timestamp_users ON users;
CREATE TRIGGER set_timestamp_users BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS set_timestamp_store_settings ON store_settings;
CREATE TRIGGER set_timestamp_store_settings BEFORE UPDATE ON store_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
COMMIT;
