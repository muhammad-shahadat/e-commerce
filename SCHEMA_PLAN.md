# Database Schema Plan — Production E-Commerce MVP

> **Source Documents:** [FRS.md](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/FRS.md) · [TECHNICAL_FLOW.md](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/TECHNICAL_FLOW.md) · [dbSchema.sql](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/config/dbSchema.sql)  
> **Database Engine:** PostgreSQL (Neon)  
> **Purpose:** Complete blueprint to safely modify `backend/config/dbSchema.sql` with proper PostgreSQL rules before running any migration or schema rebuild.

---

## 1. Quick Inventory Summary

| Table Name | Current Status in `dbSchema.sql` | Planned Action | Related FRs |
| :--- | :--- | :--- | :--- |
| `categories` | ✅ Active | **Modify & Harden** (`ON DELETE RESTRICT`, self-parent guard) | FR-6 to FR-11 |
| `products` | ✅ Active | **Modify & Harden** (`NOT NULL`, `>= 0` checks, indexes) | FR-12 to FR-20 |
| `product_variants` | ✅ Active | **Modify & Harden** (`UNIQUE (id, product_id)`, FK index) | FR-12, FR-13, FR-16, FR-47 |
| `variant_options` | ✅ Active | **Modify & Harden** (case-insensitive unique `option_name` per variant) | FR-13a, FR-13b |
| `inventory` | ✅ Active | **Modify & Harden** (`TIMESTAMPTZ NOT NULL`, quantity index) | FR-17, FR-54 to FR-56, FR-60 |
| `product_images` | ✅ Active | **Modify for Schema v2** (attribute-wise linking, single `is_main`) | FR-22 to FR-25 |
| `orders` | ✅ Active (⚠️ Broken FKs) | **Major Modify** (remove `users`/`user_addresses` FKs, COD-only, totals check, tracking, fulfillment) | FR-35, FR-44 to FR-49, FR-54 to FR-59 |
| `order_items` | ✅ Active | **Modify & Harden** (composite FK, no duplicate variants, price/title snapshots) | FR-47, FR-53, FR-55 |
| `users` | ⏸ Commented out | **Activate & Harden** (uncomment for Admin-only login) | FR-1 to FR-4 |
| `store_settings` | ❌ Does not exist | **CREATE NEW** (singleton config table) | FR-46, FR-66, FR-67 |
| `user_addresses` | ⏸ Commented out | **Skip (V2)** — Guest checkout uses snapshot address in `orders` | FR-5 |
| `carts` | ⏸ Commented out (⚠️ `SERIAL` bug) | **Skip (V2)** — Guest cart stored in browser `localStorage` | FR-37 to FR-41 |
| `cart_items` | ⏸ Commented out (⚠️ `SERIAL` bug) | **Skip (V2)** — Guest cart stored in browser `localStorage` | FR-37 to FR-41 |

**Target MVP Table Count:** **10 Active Tables** (`users`, `categories`, `products`, `product_variants`, `variant_options`, `inventory`, `product_images`, `orders`, `order_items`, `store_settings`).

---

## 2. Target Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    users {
        uuid id PK
        varchar email UK
        varchar username UK
        varchar role
        boolean is_banned
    }
    categories ||--o{ categories : "parent_id"
    categories ||--o{ products : "category_id"
    products ||--|{ product_variants : "product_id"
    product_variants ||--o{ variant_options : "product_variant_id"
    product_variants ||--|| inventory : "product_variant_id"
    products ||--o{ product_images : "product_id"
    orders ||--|{ order_items : "order_id"
    products ||--o{ order_items : "product_id"
    product_variants ||--o{ order_items : "product_variant_id"
    store_settings {
        integer id PK
        varchar currency_symbol
        numeric shipping_inside_dhaka
        numeric shipping_outside_dhaka
        integer low_stock_threshold
    }
```

---

## 3. Global PostgreSQL Rules to Apply Across All Tables

1. **UUID Primary Keys:** Keep `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";` and `uuid_generate_v4()` (or use PostgreSQL 13+ built-in `gen_random_uuid()` on fresh DBs).
2. **Modern Trigger Syntax:** Use `EXECUTE FUNCTION update_updated_at_column()` instead of deprecated `EXECUTE PROCEDURE` (PostgreSQL 11+).
3. **Strict Timestamps:** Always use `TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP` (currently nullable in `dbSchema.sql`).
4. **Money Precision:** Always use `NUMERIC(12, 2)` for prices/totals and `NUMERIC(10, 2)` for shipping charges. Never use `FLOAT`/`REAL`.
5. **No Empty Required Strings:** Add `CHECK (btrim(col) <> '')` on required text identifiers (`name`, `title`, `option_name`, `option_value`, `customer_name`, `customer_phone`, shipping address lines).
6. **Foreign Key Safety & Indexing:**
   - PostgreSQL does **not** automatically index FK columns — explicitly index every frequently joined/filtered FK.
   - Use `ON DELETE RESTRICT` when history/children must block deletion (`categories`, `products` in `order_items`, `product_variants` in `order_items`).
   - Use `ON DELETE CASCADE` only for strictly owned child records (`product_variants`, `variant_options`, `inventory`, `product_images`, `order_items` under `orders`).
7. **Avoid Redundant Indexes:** Do **not** create a separate `CREATE INDEX` on columns already marked `UNIQUE` (PostgreSQL creates a unique B-tree index automatically).
8. **Case-Insensitive Uniqueness:** Use functional unique indexes with `LOWER(...)` for `email`, `username`, and per-variant `option_name`.
9. **No Dangling References:** Never keep foreign keys pointing to commented-out or non-existent tables.

---

## 4. Existing Tables — Detailed Modifications

### 4.1 `categories` (Existing → Modify)
- **What already exists:** `id`, `name`, `slug`, `category_code`, `parent_id`, `created_at`, `updated_at`, trigger, `idx_categories_parent_id`.
- **Changes needed:**
  1. `name`: add `CHECK (btrim(name) <> '')`.
  2. `parent_id`: change `ON DELETE SET NULL` → **`ON DELETE RESTRICT`** (blocks deleting a category that has subcategories, per `FR-10` & `TECHNICAL_FLOW.md §3.3`).
  3. Add self-parent guard: `CONSTRAINT chk_categories_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id)`.
  4. Make `created_at`, `updated_at` `NOT NULL`.
  5. Trigger: switch to `EXECUTE FUNCTION`.

### 4.2 `products` (Existing → Modify)
- **What already exists:** `id`, `title`, `slug`, `description`, `base_price`, `discount_percent`, `sku`, `category_id`, `is_active`, `sold_count`, `view_count`, `created_at`, `updated_at`, trigger.
- **Changes needed:**
  1. `title`: add `CHECK (btrim(title) <> '')`.
  2. `base_price`: use `NUMERIC(12, 2) NOT NULL CHECK (base_price >= 0)`.
  3. `discount_percent`: add `NOT NULL DEFAULT 0.00 CHECK (discount_percent BETWEEN 0 AND 100)`.
  4. `category_id`: change `ON DELETE SET NULL` → **`ON DELETE RESTRICT`** (blocks deleting a category that still has products, per `FR-10`).
  5. `is_active`: add `NOT NULL DEFAULT TRUE`.
  6. `sold_count`: add `NOT NULL DEFAULT 0 CHECK (sold_count >= 0)`.
  7. `view_count`: add `NOT NULL DEFAULT 0 CHECK (view_count >= 0)`.
  8. Make `created_at`, `updated_at` `NOT NULL`.
  9. **Remove redundant index:** `idx_products_slug` (already covered by `slug UNIQUE`).
  10. **Add performance indexes (for `FR-29`, `FR-29b`):**
      - `idx_products_active_created_at ON products (created_at DESC) WHERE is_active = TRUE`
      - `idx_products_active_sold_count ON products (sold_count DESC) WHERE is_active = TRUE`
      - `idx_products_active_view_count ON products (view_count DESC) WHERE is_active = TRUE`
      - `idx_products_active_price ON products (base_price) WHERE is_active = TRUE`

### 4.3 `product_variants` (Existing → Modify)
- **What already exists:** `id`, `product_id`, `price_modifier`, `sku`, `created_at`, `updated_at`, trigger.
- **Changes needed:**
  1. `price_modifier`: add `NOT NULL DEFAULT 0.00` (can be negative or positive relative to `base_price`).
  2. Make `created_at`, `updated_at` `NOT NULL`.
  3. **Add composite unique key** (required so `order_items` can enforce that a variant truly belongs to its `product_id`, per `FR-47`):
     - `CONSTRAINT uq_product_variants_id_product UNIQUE (id, product_id)`
  4. **Add missing FK index:**
     - `CREATE INDEX idx_product_variants_product_id ON product_variants (product_id);`
  5. *(Optional)* `is_default BOOLEAN NOT NULL DEFAULT FALSE` for clearly identifying single-item product variants (`FR-12a`).

### 4.4 `variant_options` (Existing → Modify)
- **What already exists:** `id`, `product_variant_id`, `option_name`, `option_value`, `created_at`, `updated_at`, trigger.
- **Changes needed:**
  1. `option_name`: add `CHECK (btrim(option_name) <> '')`.
  2. `option_value`: add `CHECK (btrim(option_value) <> '')`.
  3. Make `created_at`, `updated_at` `NOT NULL`.
  4. **Add missing UNIQUE constraint (`FR-13b`):** prevents duplicate attribute names like two `Color` entries on the same variant (case-insensitive):
     - `CREATE UNIQUE INDEX uq_variant_options_variant_name ON variant_options (product_variant_id, LOWER(option_name));`
  5. **Add lookup index:**
     - `CREATE INDEX idx_variant_options_name_value ON variant_options (LOWER(option_name), LOWER(option_value));`

### 4.5 `inventory` (Existing → Modify)
- **What already exists:** `product_variant_id` (PK + FK `ON DELETE CASCADE`), `quantity` (`NOT NULL DEFAULT 0 CHECK (quantity >= 0)`), `created_at`, `updated_at`, trigger.
- **Changes needed:**
  1. Make `created_at`, `updated_at` `NOT NULL`.
  2. **Add low-stock index (`FR-60`, `FR-65`):**
     - `CREATE INDEX idx_inventory_quantity ON inventory (quantity);`

### 4.6 `product_images` (Existing → Modify for Attribute-Wise Images)
- **What already exists:** `id`, `product_id`, `product_variant_id`, `image_url`, `public_id`, `is_main`, `created_at`, `updated_at`, trigger.
- **Changes needed (`FR-24`, `FR-25`, `FR-32`):**
  1. **Add attribute-wise linking columns:**
     - `option_name VARCHAR(100)` (nullable — e.g. `'Color'`; `NULL` = general product image)
     - `option_value VARCHAR(100)` (nullable — e.g. `'Red'`; `NULL` = general product image)
  2. **Add pair integrity constraint:** either both columns are `NULL` or both have non-empty values:
     ```sql
     CONSTRAINT chk_product_images_option_pair CHECK (
         (option_name IS NULL AND option_value IS NULL)
         OR (
             option_name IS NOT NULL
             AND option_value IS NOT NULL
             AND btrim(option_name) <> ''
             AND btrim(option_value) <> ''
         )
     )
     ```
  3. **Add `sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0)`** for deterministic gallery order.
  4. `is_main`: add `NOT NULL DEFAULT FALSE`.
  5. **Add single main image guarantee (partial unique index):**
     - `CREATE UNIQUE INDEX uq_product_images_single_main ON product_images (product_id) WHERE is_main = TRUE;`
  6. **Add indexes:**
     - `CREATE INDEX idx_product_images_product_id ON product_images (product_id);`
     - `CREATE INDEX idx_product_images_product_option ON product_images (product_id, LOWER(option_name), LOWER(option_value)) WHERE option_name IS NOT NULL;`
  7. Keep `product_variant_id` nullable temporarily if existing code reads it; remove later once attribute-wise logic fully replaces it.

### 4.7 `orders` (Existing → Major Modify)
- **What already exists:** `id`, broken `user_id` & `shipping_address_id` FKs, customer contact & snapshot address, `status`, `total`, `shipping_charge`, `payment_method`, `created_at`, `updated_at`, trigger.
- **Critical bug in current file:** `user_id REFERENCES users(id)` and `shipping_address_id REFERENCES user_addresses(id)` point to **commented-out tables**, so running `dbSchema.sql` on a fresh database fails.
- **Changes needed:**
  1. **REMOVE** `user_id` and `shipping_address_id` (Guest-Checkout MVP).
  2. **ADD `order_number VARCHAR(30) NOT NULL UNIQUE`** — human-readable reference (e.g., `ORD-2026-00001`) for invoices & tracking (`FR-35`, `FR-49`).
  3. **ADD `tracking_token UUID NOT NULL UNIQUE DEFAULT uuid_generate_v4()`** — unguessable token for guest tracking URLs (`TECHNICAL_FLOW.md §7.3`).
  4. **Enforce monetary integrity (`FR-45`, `FR-46`, `FR-48`):**
     - `subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0)` *(new)*
     - `shipping_charge NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (shipping_charge >= 0)`
     - `total NUMERIC(12, 2) NOT NULL CHECK (total >= 0)`
     - `CONSTRAINT chk_orders_total_matches CHECK (total = subtotal + shipping_charge)`
  5. **Lock COD-only rule (`FR-44`):**
     - `payment_method VARCHAR(20) NOT NULL DEFAULT 'COD' CHECK (payment_method IN ('COD'))`
  6. **Status:**
     - `status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'shipped', 'completed', 'cancelled'))`
  7. **ADD Fulfillment & Restock Safety (`FR-56`, `FR-59`):**
     - `stock_restored BOOLEAN NOT NULL DEFAULT FALSE` *(prevents double restock on cancel)*
     - `admin_note TEXT` *(internal only — never return on guest tracking)*
     - `courier_name VARCHAR(100)`
     - `courier_tracking_id VARCHAR(120)`
  8. **Harden snapshot fields:**
     - `CHECK (btrim(...) <> '')` on `customer_name`, `customer_phone`, `shipping_address_line1`, `shipping_city`.
     - `shipping_country VARCHAR(100) NOT NULL DEFAULT 'Bangladesh'`.
     - `customer_email VARCHAR(150)`: keep `NOT NULL` if email confirmation (`FR-50`) is required; make nullable only if phone-only checkout is desired later.
  9. **Add indexes:**
     - `CREATE INDEX idx_orders_status_created_at ON orders (status, created_at DESC);`
     - `CREATE INDEX idx_orders_created_at ON orders (created_at DESC);`
     - `CREATE INDEX idx_orders_customer_phone ON orders (customer_phone);`
     - `CREATE INDEX idx_orders_customer_email_lower ON orders (LOWER(customer_email));`

### 4.8 `order_items` (Existing → Modify)
- **What already exists:** `id`, `order_id`, `product_id`, `product_variant_id`, `price`, `quantity`.
- **Changes needed:**
  1. `product_id`: keep `NOT NULL` and explicitly use `ON DELETE RESTRICT` (blocks deleting ordered products, per `FR-18`).
  2. `product_variant_id`: change from nullable → **`NOT NULL`**, and change `ON DELETE SET NULL` → **`ON DELETE RESTRICT`** (blocks deleting ordered variants, per `FR-16` & `FR-47`).
  3. **Add composite FK (`FR-47`):** guarantees the variant belongs to the specified product:
     ```sql
     CONSTRAINT fk_order_items_variant_product
         FOREIGN KEY (product_variant_id, product_id)
         REFERENCES product_variants(id, product_id)
         ON DELETE RESTRICT
     ```
  4. **Prevent duplicate variant rows in one order (`FR-47`):**
     - `CONSTRAINT uq_order_items_order_variant UNIQUE (order_id, product_variant_id)`
  5. `price`: `NUMERIC(12, 2) NOT NULL CHECK (price >= 0)`.
  6. **Add historical snapshot columns** (keeps old invoices accurate even if admin edits products later):
     - `product_title_snapshot VARCHAR(200) NOT NULL`
     - `variant_label_snapshot VARCHAR(255)` *(e.g. `'Color: Red, Size: L'`)*
     - `sku_snapshot VARCHAR(100)`
  7. Add `created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP`.
  8. **Add FK indexes:**
     - `CREATE INDEX idx_order_items_order_id ON order_items (order_id);`
     - `CREATE INDEX idx_order_items_product_id ON order_items (product_id);`
     - `CREATE INDEX idx_order_items_variant_id ON order_items (product_variant_id);`

---

## 5. Tables to Activate or Create Newly

### 5.1 `users` (Currently Commented Out → **ACTIVATE & HARDEN**)
Required by `FR-1` to `FR-4` (Admin-only login via HTTP-only JWT cookie + `bcrypt`).

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL CHECK (btrim(name) <> ''),
    username VARCHAR(100) NOT NULL CHECK (btrim(username) <> ''),
    email VARCHAR(150) NOT NULL CHECK (btrim(email) <> ''),
    hash_password VARCHAR(255) NOT NULL,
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
```

> **Note:** For MVP (Admin-only), `role` is restricted to `'admin'`. If customer accounts are added in V2, widen the check constraint to `('admin', 'customer')`. Remove plain `UNIQUE` on `username`/`email` since the `LOWER(...)` unique indexes already handle uniqueness case-insensitively.

### 5.2 `store_settings` (**NEW TABLE — Does Not Exist Yet**)
Required by `FR-46`, `FR-66`, `FR-67`, and `TECHNICAL_FLOW.md §8`. Uses the **singleton row pattern** (`id = 1` enforced by `CHECK`) so there is always exactly one settings record.

```sql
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
```

---

## 6. Intentionally Skipped Tables (V2 / Out of Scope for MVP)

| Table | Reason to Skip | Important Note for Future V2 |
| :--- | :--- | :--- |
| `user_addresses` | Guest checkout saves snapshot address directly inside `orders`. | Uncomment only when customer accounts (`FR-5`) are added. |
| `carts` | Guest cart lives in browser `localStorage` (Zustand `useCartStore`). | Current commented-out SQL uses `SERIAL`/`INTEGER` IDs — must be changed to `UUID` to match `users.id`! |
| `cart_items` | Guest cart lives in browser `localStorage`. | Current commented-out SQL uses `SERIAL`/`INTEGER` IDs — must be changed to `UUID` to match `carts.id` and `product_variants.id`! |

---

## 7. Recommended Table Creation Order in `dbSchema.sql`

To avoid foreign key dependency errors when running the file top-to-bottom on a clean database, keep tables in this exact order:

1. Extensions & Trigger Function (`uuid-ossp`, `update_updated_at_column`)
2. `users` *(activated)*
3. `store_settings` *(new + default seed row)*
4. `categories`
5. `products`
6. `product_variants`
7. `variant_options`
8. `inventory`
9. `product_images`
10. `orders`
11. `order_items`

---

## 8. Migration & Safety Notes (When Modifying Later)

> [!CAUTION]
> **Fresh DB vs Existing Live DB:**
> - Editing `backend/config/dbSchema.sql` defines the **canonical target schema** for fresh setups.
> - If your Neon PostgreSQL database **already has live data**, do **NOT** blindly re-run `CREATE TABLE` / `DROP TABLE`. Write targeted `ALTER TABLE` migration SQL (with backups and explicit backfill values for new `NOT NULL` columns like `orders.order_number`, `orders.subtotal`, and `order_items.product_title_snapshot`).

### Pre-Flight Checklist Before Coding Controllers
- [ ] Update `backend/config/dbSchema.sql` following Sections 4, 5, and 7.
- [ ] Ensure `backend/config/db.js` SSL verification is properly configured (`FR-85`).
- [ ] Create an admin seed script to insert the first `users` row with a `bcrypt`-hashed password (`FR-86`).
- [ ] Update `orders` controller to compute `subtotal`, `shipping_charge` (from `store_settings`), and `total` strictly on the server (`FR-45`, `FR-46`).
- [ ] Update `order_items` insert to include `product_title_snapshot`, `variant_label_snapshot`, and `sku_snapshot`.
- [ ] Update `product_images` create/update/get queries to handle `option_name`, `option_value`, and `sort_order`.
- [ ] Update `handleUpdateOrder` to lock the order row with `SELECT ... FOR UPDATE` and check `stock_restored` on cancel (`FR-55`, `FR-56`).
