-- ======================================================================================================
-- SHOPPER E-COMMERCE — PRODUCTION DATABASE SCHEMA (MVP v2.0)
-- Guest-Checkout | Admin-Only Auth | COD Only | Dynamic Attributes | Attribute-Wise Images
-- Database Engine: PostgreSQL (Neon)
-- Generated from: SCHEMA_PLAN.md & backend/config/dbSchema.sql
--
-- IMPORTANT:
--   - This file is the canonical target schema for FRESH database setups.
--   - If your existing Neon database already has live data, DO NOT run this blindly;
--     create targeted ALTER TABLE migration scripts with backups instead.
-- ======================================================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Helper function: automatically update updated_at on every row UPDATE
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ======================================================================================================
-- 1. USERS TABLE (Activated from commented section — Admin-Only Auth MVP)
-- ======================================================================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL CHECK (btrim(name) <> ''),
    username VARCHAR(100) NOT NULL CHECK (btrim(username) <> ''),
    email VARCHAR(150) NOT NULL CHECK (btrim(email) <> ''),
    hash_password VARCHAR(255) NOT NULL,
    -- Locked to 'admin' for MVP. Widen to ('admin', 'customer') in V2 if customer accounts are added.
    role VARCHAR(20) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
    is_banned BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_users
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email));
CREATE UNIQUE INDEX uq_users_username_lower ON users (LOWER(username));


-- ======================================================================================================
-- 2. STORE SETTINGS TABLE (NEW — Singleton Configuration Row)
-- ======================================================================================================
CREATE TABLE store_settings (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    store_name VARCHAR(120) NOT NULL DEFAULT 'Shopper' CHECK (btrim(store_name) <> ''),
    currency_code VARCHAR(10) NOT NULL DEFAULT 'BDT' CHECK (btrim(currency_code) <> ''),
    currency_symbol VARCHAR(10) NOT NULL DEFAULT '৳' CHECK (btrim(currency_symbol) <> ''),
    shipping_inside_dhaka NUMERIC(10, 2) NOT NULL DEFAULT 60.00 CHECK (shipping_inside_dhaka >= 0),
    shipping_outside_dhaka NUMERIC(10, 2) NOT NULL DEFAULT 120.00 CHECK (shipping_outside_dhaka >= 0),
    free_shipping_threshold NUMERIC(12, 2) CHECK (free_shipping_threshold IS NULL OR free_shipping_threshold >= 0),
    low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
    contact_email VARCHAR(150),
    contact_phone VARCHAR(20),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_store_settings
    BEFORE UPDATE ON store_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed the single default configuration row
INSERT INTO store_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;


-- ======================================================================================================
-- 3. CATEGORIES TABLE (Modified & Hardened)
-- ======================================================================================================
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(120) NOT NULL CHECK (btrim(name) <> ''),
    slug VARCHAR(150) NOT NULL UNIQUE,
    category_code VARCHAR(10) UNIQUE, -- For SKU generation
    parent_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_categories_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE TRIGGER set_timestamp_categories
    BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_categories_parent_id ON categories (parent_id);


-- ======================================================================================================
-- 4. PRODUCTS TABLE (Modified & Hardened)
-- ======================================================================================================
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(200) NOT NULL CHECK (btrim(title) <> ''),
    slug VARCHAR(220) NOT NULL UNIQUE,
    description TEXT,
    base_price NUMERIC(12, 2) NOT NULL CHECK (base_price >= 0),
    discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (discount_percent BETWEEN 0 AND 100),
    sku VARCHAR(100) UNIQUE,
    category_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sold_count INTEGER NOT NULL DEFAULT 0 CHECK (sold_count >= 0),
    view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_products
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Note: slug already has an automatic unique index via UNIQUE constraint (no redundant idx_products_slug).
CREATE INDEX idx_products_category_id ON products (category_id) WHERE is_active = TRUE;
CREATE INDEX idx_products_active_created_at ON products (created_at DESC) WHERE is_active = TRUE;
CREATE INDEX idx_products_active_sold_count ON products (sold_count DESC) WHERE is_active = TRUE;
CREATE INDEX idx_products_active_view_count ON products (view_count DESC) WHERE is_active = TRUE;
CREATE INDEX idx_products_active_price ON products (base_price) WHERE is_active = TRUE;


-- ======================================================================================================
-- 5. PRODUCT VARIANTS TABLE (Modified & Hardened)
-- ======================================================================================================
CREATE TABLE product_variants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    price_modifier NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    sku VARCHAR(100) UNIQUE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE, -- Optional helper for single-item products
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- Enables composite FK from order_items so a variant must belong to its product_id
    CONSTRAINT uq_product_variants_id_product UNIQUE (id, product_id)
);

CREATE TRIGGER set_timestamp_product_variants
    BEFORE UPDATE ON product_variants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_product_variants_product_id ON product_variants (product_id);


-- ======================================================================================================
-- 6. VARIANT OPTIONS TABLE (Modified & Hardened — Dynamic Attributes)
-- ======================================================================================================
CREATE TABLE variant_options (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    option_name VARCHAR(100) NOT NULL CHECK (btrim(option_name) <> ''),  -- e.g., 'Color', 'Size', 'RAM'
    option_value VARCHAR(100) NOT NULL CHECK (btrim(option_value) <> ''), -- e.g., 'Red', 'XL', '16GB'
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_variant_options
    BEFORE UPDATE ON variant_options
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Prevent duplicate option_name per variant (case-insensitive)
CREATE UNIQUE INDEX uq_variant_options_variant_name ON variant_options (product_variant_id, LOWER(option_name));
CREATE INDEX idx_variant_options_name_value ON variant_options (LOWER(option_name), LOWER(option_value));


-- ======================================================================================================
-- 7. INVENTORY TABLE (Modified & Hardened — 1:1 with product_variants)
-- ======================================================================================================
CREATE TABLE inventory (
    product_variant_id UUID PRIMARY KEY REFERENCES product_variants(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER set_timestamp_inventory
    BEFORE UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_inventory_quantity ON inventory (quantity);


-- ======================================================================================================
-- 8. PRODUCT IMAGES TABLE (Modified for Schema v2 — Attribute-Wise Image Switching)
-- ======================================================================================================
CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    -- Kept nullable temporarily for backward compatibility with existing code; prefer option_name/option_value
    product_variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    -- Attribute-wise image linking (NULL pair = general product gallery image)
    option_name VARCHAR(100),  -- e.g., 'Color'
    option_value VARCHAR(100), -- e.g., 'Red'
    image_url TEXT NOT NULL CHECK (btrim(image_url) <> ''), -- Cloudinary URL
    public_id VARCHAR(255), -- Cloudinary public_id for deletion/cleanup
    is_main BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_product_images_option_pair CHECK (
        (option_name IS NULL AND option_value IS NULL)
        OR (
            option_name IS NOT NULL
            AND option_value IS NOT NULL
            AND btrim(option_name) <> ''
            AND btrim(option_value) <> ''
        )
    )
);

CREATE TRIGGER set_timestamp_product_images
    BEFORE UPDATE ON product_images
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Guarantee at most one main image per product
CREATE UNIQUE INDEX uq_product_images_single_main ON product_images (product_id) WHERE is_main = TRUE;
CREATE INDEX idx_product_images_product_id ON product_images (product_id);
CREATE INDEX idx_product_images_product_option
    ON product_images (product_id, LOWER(option_name), LOWER(option_value))
    WHERE option_name IS NOT NULL;


-- ======================================================================================================
-- 9. ORDERS TABLE (Major Modify — Guest Checkout, COD Only, Tracking, Fulfillment)
-- ======================================================================================================
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(30) NOT NULL UNIQUE, -- e.g., 'ORD-2026-00001'
    tracking_token UUID NOT NULL UNIQUE DEFAULT uuid_generate_v4(),

    -- Guest contact snapshot
    customer_name VARCHAR(100) NOT NULL CHECK (btrim(customer_name) <> ''),
    -- Make nullable only if phone-only guest checkout is desired later
    customer_email VARCHAR(150) NOT NULL CHECK (btrim(customer_email) <> ''),
    customer_phone VARCHAR(20) NOT NULL CHECK (btrim(customer_phone) <> ''),

    -- Shipping address snapshot
    shipping_address_line1 VARCHAR(255) NOT NULL CHECK (btrim(shipping_address_line1) <> ''),
    shipping_address_line2 VARCHAR(255),
    shipping_city VARCHAR(100) NOT NULL CHECK (btrim(shipping_city) <> ''),
    shipping_state VARCHAR(100),
    shipping_postal_code VARCHAR(20),
    shipping_country VARCHAR(100) NOT NULL DEFAULT 'Bangladesh' CHECK (btrim(shipping_country) <> ''),

    -- Order status & payment (COD locked for MVP)
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'paid', 'shipped', 'completed', 'cancelled')),
    payment_method VARCHAR(20) NOT NULL DEFAULT 'COD'
        CHECK (payment_method IN ('COD')),

    -- Monetary totals (always calculated server-side)
    subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
    shipping_charge NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (shipping_charge >= 0),
    total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),

    -- Fulfillment & concurrency-safe restock flag
    stock_restored BOOLEAN NOT NULL DEFAULT FALSE,
    admin_note TEXT, -- Internal only: never expose in guest order tracking
    courier_name VARCHAR(100),
    courier_tracking_id VARCHAR(120),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_orders_total_matches CHECK (total = subtotal + shipping_charge)
);

CREATE TRIGGER set_timestamp_orders
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_orders_status_created_at ON orders (status, created_at DESC);
CREATE INDEX idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX idx_orders_customer_phone ON orders (customer_phone);
CREATE INDEX idx_orders_customer_email_lower ON orders (LOWER(customer_email));


-- ======================================================================================================
-- 10. ORDER ITEMS TABLE (Modified & Hardened — Composite FK & Historical Snapshots)
-- ======================================================================================================
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    product_variant_id UUID NOT NULL,

    -- Historical snapshots so old invoices remain accurate after product edits
    product_title_snapshot VARCHAR(200) NOT NULL CHECK (btrim(product_title_snapshot) <> ''),
    variant_label_snapshot VARCHAR(255), -- e.g., 'Color: Red, Size: L'
    sku_snapshot VARCHAR(100),

    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Guarantee the variant belongs to the specified product and block deleting ordered variants
    CONSTRAINT fk_order_items_variant_product
        FOREIGN KEY (product_variant_id, product_id)
        REFERENCES product_variants(id, product_id)
        ON DELETE RESTRICT,

    -- Prevent duplicate variant rows inside the same order
    CONSTRAINT uq_order_items_order_variant UNIQUE (order_id, product_variant_id)
);

CREATE INDEX idx_order_items_order_id ON order_items (order_id);
CREATE INDEX idx_order_items_product_id ON order_items (product_id);
CREATE INDEX idx_order_items_variant_id ON order_items (product_variant_id);


-- ======================================================================================================
-- END OF ACTIVE PRODUCTION SCHEMA (MVP v2.0 — 10 Tables)
-- ======================================================================================================


-- ======================================================================================================
-- SKIPPED FOR MVP v2.0 (V2 Customer Accounts / Server Cart — Keep Commented Out)
-- Note: Legacy commented SQL used SERIAL/INTEGER IDs; corrected below to UUID for future compatibility.
-- ======================================================================================================

-- -- V2: USER ADDRESSES TABLE
-- CREATE TABLE user_addresses (
--     id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
--     user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
--     address_line1 VARCHAR(255) NOT NULL CHECK (btrim(address_line1) <> ''),
--     address_line2 VARCHAR(255),
--     city VARCHAR(100) NOT NULL CHECK (btrim(city) <> ''),
--     state VARCHAR(100),
--     postal_code VARCHAR(20),
--     country VARCHAR(100) NOT NULL DEFAULT 'Bangladesh',
--     is_default BOOLEAN NOT NULL DEFAULT FALSE,
--     created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
--     updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
-- );
-- CREATE TRIGGER set_timestamp_user_addresses
--     BEFORE UPDATE ON user_addresses
--     FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- -- V2: CARTS & CART ITEMS TABLES
-- CREATE TABLE carts (
--     id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
--     user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
--     created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
--     updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
-- );
--
-- CREATE TABLE cart_items (
--     id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
--     cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
--     product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
--     quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
--     updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
--     CONSTRAINT uq_cart_items_cart_variant UNIQUE (cart_id, product_variant_id)
-- );
