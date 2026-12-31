# API Plan — Production E-Commerce MVP (`/api/v1`)

> **Source Documents:** [FRS.md](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/FRS.md) · [SCHEMA_PLAN.md](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/SCHEMA_PLAN.md) · [dbSchema_v2.sql](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/dbSchema_v2.sql)  
> **Versioning Rule:** All API endpoints use **`/api/v1/...`**, **except** `/health` and `/ready` (unversioned for infrastructure/monitoring probes).  
> **Note on Existing Routes:** All existing endpoints are marked **Existing** below. When you migrate routes to `/api/v1/...`, you will add the `/v1` prefix yourself; this plan marks exactly which existing endpoints need code changes and how large each modification is.

---

## 1. Stakeholders & Roles

| Role Key | Who It Is | Access Level |
| :--- | :--- | :--- |
| **`Public (Guest)`** | Unauthenticated storefront shoppers & visitors | Browse catalog, view products, place COD guest orders, track own order, read public store settings. |
| **`Admin`** | Authenticated store owner/manager (`users.role = 'admin'`, `is_banned = FALSE`) | Full CRUD on categories, products, images, variants, inventory, orders, dashboard analytics, and store settings via HTTP-only JWT cookie. |
| **`System / Monitor`** | Hosting platform, uptime monitors, Docker/Render/Railway health checks | Unauthenticated access to `/health` and `/ready` only. |

> **Auth Middleware Rule:** Every **`Admin`** endpoint must pass `requireAuth` → `requireAdmin` middleware. No customer account roles exist in MVP (`FR-5` is V2).

### Modification Size Legend
- **None (Auth/Prefix Only):** Existing logic works as-is; only add `/v1` prefix (plus `requireAdmin` / validation where noted).
- **Small:** Minor guards, validation, pagination caps, or small extra fields.
- **Medium:** Notable query/handler updates (e.g., attribute-wise images, Cloudinary cleanup, sequential txns).
- **Large:** Major rewrite of handler logic (e.g., server-side pricing, `FOR UPDATE` locks, stock reserve/restock).
- **New:** Endpoint does not exist yet in the backend.

---

## 2. Executive API Count Summary

| Module | Existing | New | Total |
| :--- | :---: | :---: | :---: |
| System & Health (Unversioned) | 2 | 1 | 3 |
| Module 1 — Admin Auth | 0 | 3 | 3 |
| Module 2 — Categories | 2 | 2 | 4 |
| Module 3 & 4 — Products, Variants, Inventory & Images | 9 | 1 | 10 |
| Module 5–8 — Orders & Guest Tracking | 4 | 1 | 5 |
| Module 8 & 9 — Admin Dashboard & Low Stock | 3 | 0 | 3 |
| Module 10 — Store Settings | 0 | 2 | 2 |
| **Total** | **20** | **10** | **30** |

---

## 3. Master Endpoint Table

### 3.0 System & Health Probes (Unversioned — No `/api/v1`)

| Method | Endpoint | Status | Role | FR | DB Tables | Mod Size | What Needs to Change |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| `GET` | `/` | **Existing** | `System / Monitor` | — | None | None | Keep as basic service banner. |
| `GET` | `/health` | **Existing** | `System / Monitor` | FR-86 | None | None | Keep unversioned. Returns `200 OK` immediately (liveness probe). |
| `GET` | `/ready` | **New** | `System / Monitor` | FR-85, FR-86 | DB Connection (`SELECT 1`) | **New** | Add unversioned readiness probe that runs `SELECT 1` on PostgreSQL and returns `200` / `503`. |

---

### 3.1 Module 1 — Admin Authentication & Access Control

| Method | Endpoint | Status | Role | FR | DB Tables | Mod Size | Details / Requirements |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/auth/login` | **New** | `Public` (Admin credentials) | FR-1, FR-1a, FR-1b, FR-1c, FR-82 | `users` | **New** | Validate email/username + password, verify `bcrypt` hash in `users`, check `is_banned = FALSE` & `role = 'admin'`, update `last_login_at`, set `httpOnly` + `sameSite` + `secure` (prod) JWT cookie. Add strict rate limit. Return generic `401` on invalid credentials. |
| `GET` | `/api/v1/auth/me` | **New** | `Admin` | FR-2, FR-2a | `users` | **New** | Protected by `requireAuth` + `requireAdmin`. Return admin profile (`id`, `name`, `username`, `email`, `role`) — **never** `hash_password`. |
| `POST` | `/api/v1/auth/logout` | **New** | `Admin` | FR-2, FR-2b | None | **New** | Clear the JWT cookie with matching cookie flags (`httpOnly`, `sameSite`, `secure`). |

---

### 3.2 Module 2 — Category Management

| Method | Endpoint | Status | Role | FR | DB Tables | Mod Size | What Needs to Change |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/categories` | **Existing** (`GET /api/categories`) | `Public (Guest)` / `Admin` | FR-6, FR-7 | `categories` | **None** | Works directly with `dbSchema_v2.sql`. Only add `/v1` prefix. |
| `POST` | `/api/v1/categories` | **Existing** (`POST /api/categories`) | `Admin` | FR-8, FR-11 | `categories` | **Small** | Add `requireAuth` + `requireAdmin`, validate `categoryName` (non-empty, max length 120), validate UUID for `parentId`, verify parent exists (`404`), keep `409` duplicate handling. |
| `PATCH` | `/api/v1/categories/:id` | **New** | `Admin` | FR-9, FR-11 | `categories` | **New** | Validate UUID `:id`, prevent self-parent (`parentId === id`), update `name`/`slug`/`category_code`/`parent_id`, handle `409` duplicate and `404` missing. |
| `DELETE` | `/api/v1/categories/:id` | **New** | `Admin` | FR-10 | `categories`, `products` *(FK check)* | **New** | Validate UUID `:id`. DB `ON DELETE RESTRICT` blocks deletion if subcategories or products exist → map PG error `23503` cleanly to `409 Conflict` with a clear message. |

---

### 3.3 Module 3 & 4 — Products, Dynamic Attributes, Inventory & Images

> **Route Ordering Tip (in `productRoute.js`):** Register `/related/:categoryId` **before** `/:slug` so Express does not mistakenly treat `"related"` as a slug.

| Method | Endpoint | Status | Role | FR | DB Tables | Mod Size | What Needs to Change |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/products` | **Existing** (`GET /api/products`) | `Public (Guest)` | FR-29, FR-29b | `products`, `categories`, `product_variants`, `inventory`, `product_images` | **Small** | Public catalog (`is_active = TRUE` only). Add `limit` upper cap (`max 100`), negative/`NaN` guard, plus optional price range (`minPrice`, `maxPrice`), `inStock=true`, and price sorts (`price_asc`, `price_desc`). |
| `GET` | `/api/v1/admin/products` | **New** | `Admin` | FR-20 | `products`, `categories`, `product_variants`, `inventory`, `product_images` | **New** | Protected admin product list returning **both active and inactive/draft** products with search, category UUID, `is_active`, `inStock`, and bounded pagination. Sort supports `newest`, `price_asc`, `price_desc`, `stock_asc`, `stock_desc`, `popular`, and `bestseller`; rows include image, stock, view, and sold counts. Since the product model has only `is_active`, inactive and draft are represented as one UI status bucket. |
| `GET` | `/api/v1/products/related/:categoryId` | **Existing** (`GET /api/products/related/:categoryId`) | `Public (Guest)` | FR-34 | `products`, `categories`, `product_images` | **Small** | Add UUID validation on `:categoryId` and cap `limit`. Move route declaration above `/:slug`. |
| `GET` | `/api/v1/products/:slug` | **Existing** (`GET /api/products/:slug`) | `Public (Guest)` | FR-24b, FR-30, FR-31, FR-32, FR-82 | `products`, `categories`, `product_variants`, `variant_options`, `inventory`, `product_images` | **Medium** | Include `option_name`, `option_value`, `sort_order` in returned `images` array for attribute-wise image switching. Return only `is_active = TRUE` for public requests. Add light rate limit to protect `view_count` updates. |
| `POST` | `/api/v1/products` | **Existing** (`POST /api/products`) | `Admin` | FR-12, FR-13a/b, FR-22, FR-24b, FR-26 | `products`, `categories` *(ref)*, `product_variants`, `variant_options`, `inventory`, `product_images` | **Medium** | Add `requireAuth` + `requireAdmin`, safe `JSON.parse` + input validation, upload hardening (magic bytes, `resource_type: 'image'`, rate limit), handle duplicate `option_name` per variant (`23505` → `409`), and save `option_name`, `option_value`, `sort_order` on `product_images` (plus `is_default` for single-item variant). |
| `PATCH` | `/api/v1/products/:slug/basic-info` | **Existing** (`PATCH /api/products/:slug/basic-info`) | `Admin` | FR-14, FR-15 | `products`, `categories` *(ref)* | **Small** | Add `requireAuth` + `requireAdmin`, validate fields (`base_price >= 0`, `discount_percent` 0–100, `category_id` UUID, `is_active` boolean). |
| `PATCH` | `/api/v1/products/:slug/images` | **Existing** (`PATCH /api/products/:slug/images`) | `Admin` | FR-23, FR-24b, FR-26 | `products` *(lookup)*, `product_images` | **Medium** | Add `requireAuth` + `requireAdmin`, upload hardening (magic bytes, `resource_type: 'image'`), support saving/updating `option_name`, `option_value`, and `sort_order` on `product_images`, and respect single `is_main = TRUE` unique index inside a transaction. Clean up removed Cloudinary assets after commit. |
| `PATCH` | `/api/v1/products/:slug/variants` | **Existing** (`PATCH /api/products/:slug/variants`) | `Admin` | FR-13a/b, FR-16, FR-57 | `products` *(lookup)*, `product_variants`, `variant_options`, `inventory`, `order_items` *(FK check)* | **Medium** | Add `requireAuth` + `requireAdmin`, replace any `Promise.all` inside transaction with sequential `await`, validate non-empty dynamic `option_name`/`option_value`, handle duplicate `option_name` (`409`), keep `409` block when deleting a variant referenced in `order_items`. |
| `PATCH` | `/api/v1/products/:slug/inventory` | **Existing** (`PATCH /api/products/:slug/inventory`) | `Admin` | FR-17 | `products` *(lookup)*, `product_variants` *(lookup)*, `inventory` | **Small** | Add `requireAuth` + `requireAdmin`. Fix bug: reject `undefined`, `null`, `NaN`, floats, and negative values (`Number.isInteger(qty) && qty >= 0`). |
| `DELETE` | `/api/v1/products/:id` | **Existing** (`DELETE /api/products/:id`) | `Admin` | FR-18, FR-27 | `products`, `product_images`, `product_variants` *(cascade)*, `variant_options` *(cascade)*, `inventory` *(cascade)*, `order_items` *(FK check)* | **Medium** | Add `requireAuth` + `requireAdmin`, validate UUID `:id`, map `order_items` FK block (`23503`) to `409`, collect `public_id`s before delete and delete images from Cloudinary **after** DB commit. |

---

### 3.4 Module 5, 7 & 8 — Orders & Guest Tracking

> **Route Ordering Tip (in `orderRoute.js`):** Register `/track` **before** `/:id` so Express does not treat `"track"` as an order UUID.

| Method | Endpoint | Status | Role | FR | DB Tables | Mod Size | What Needs to Change |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/orders` | **Existing** (`POST /api/orders`) | `Public (Guest)` | FR-44 to FR-48, FR-54, FR-57, FR-82 | `orders`, `order_items`, `products`, `product_variants`, `variant_options`, `inventory`, `store_settings` | **Large** | **Required before applying `dbSchema_v2.sql`!** Must rewrite core handler: (1) enforce `payment_method = 'COD'` server-side, (2) ignore client prices/totals — calculate `subtotal`, `shipping_charge` (from `store_settings`), and `total` strictly from PostgreSQL, (3) generate `order_number` (`ORD-...`), (4) verify active products, required `product_variant_id`, positive integer qty, no duplicate variants, (5) lock & deduct/reserve `inventory` sequentially (remove `Promise.all`), (6) insert `order_items` with `product_title_snapshot`, `variant_label_snapshot`, `sku_snapshot`, (7) return `order_number` + `tracking_token` in response, (8) add rate limit. |
| `GET` | `/api/v1/orders/track` | **New** | `Public (Guest)` | FR-35, FR-49, FR-82 | `orders`, `order_items` | **New** | Query by `?token=<tracking_token>` **OR** `?orderNumber=<ORD-...>&phone=<phone>`. Return **non-sensitive** status, shipping progress, courier info, and item snapshots only (**never** `admin_note` or other orders). Add rate limit. |
| `GET` | `/api/v1/orders` | **Existing** (`GET /api/orders`) | `Admin` | FR-52 | `orders`, `order_items` *(count/summary)* | **Small** | Add `requireAuth` + `requireAdmin`, cap `limit` (`max 100`), also allow searching by `order_number` and `courier_tracking_id`. |
| `GET` | `/api/v1/orders/:id` | **Existing** (`GET /api/orders/:id`) | `Admin` | FR-53 | `orders`, `order_items`, `products`, `product_variants`, `variant_options`, `product_images` | **Small** | Add `requireAuth` + `requireAdmin`, validate UUID `:id`, include new fields (`order_number`, `subtotal`, `stock_restored`, `admin_note`, `courier_name`, `courier_tracking_id`, item snapshots). |
| `PATCH` | `/api/v1/orders/:id` | **Existing** (`PATCH /api/orders/:id`) | `Admin` | FR-55 to FR-59 | `orders`, `order_items`, `inventory`, `products` | **Large** | Add `requireAuth` + `requireAdmin`, validate UUID `:id`. Inside txn: (1) lock order row with **`SELECT ... FOR UPDATE`**, (2) enforce allowed status transitions (block `completed → pending`, `cancelled → completed`, etc.), (3) remove `Promise.all` (use sequential `await`), (4) restore `inventory` **once** on transition to `cancelled` using `stock_restored` flag (since stock is now deducted/reserved at order placement), (5) increment `sold_count` **once** on transition to `completed`, (6) allow updating `admin_note`, `courier_name`, `courier_tracking_id`. |

---

### 3.5 Module 8 & 9 — Admin Dashboard & Low-Stock Inventory

| Method | Endpoint | Status | Role | FR | DB Tables | Mod Size | What Needs to Change |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/admin/dashboard/stats` | **Existing** (`GET /api/admin/dashboard/stats`) | `Admin` | FR-61 | `orders`, `products`, `product_variants`, `inventory`, `store_settings` *(default threshold)* | **Small** | Add `requireAuth` + `requireAdmin`. Optionally read default `low_stock_threshold` from `store_settings`. |
| `GET` | `/api/v1/admin/dashboard/charts` | **Existing** (`GET /api/admin/dashboard/charts`) | `Admin` | FR-62, FR-63, FR-64 | `orders`, `order_items`, `products`, `categories` | **Small** | Add `requireAuth` + `requireAdmin`. Existing SQL works with `dbSchema_v2.sql`. |
| `GET` | `/api/v1/admin/inventory/low-stock` | **Existing** (`GET /api/admin/inventory/low-stock`) | `Admin` | FR-60, FR-65 | `inventory`, `product_variants`, `variant_options`, `products`, `product_images`, `store_settings` *(default threshold)* | **Small** | Add `requireAuth` + `requireAdmin`, cap `limit` (`max 100`), default `threshold` from `store_settings.low_stock_threshold`. |

---

### 3.6 Module 10 — Store Settings

| Method | Endpoint | Status | Role | FR | DB Tables | Mod Size | Details / Requirements |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/settings` | **New** | `Public (Guest)` / `Admin` | FR-46, FR-66, FR-67 | `store_settings` | **New** | Fetch singleton row (`id = 1`) from `store_settings`. Expose `store_name`, `currency_code`, `currency_symbol`, `shipping_inside_dhaka`, `shipping_outside_dhaka`, `free_shipping_threshold`, `contact_email`, `contact_phone`. Include `low_stock_threshold` (or return separately on admin route if preferred). |
| `PATCH` | `/api/v1/admin/settings` | **New** | `Admin` | FR-67 | `store_settings` | **New** | Protected by `requireAuth` + `requireAdmin`. Validate non-negative shipping fees/thresholds and integer `low_stock_threshold >= 0`, update singleton row `WHERE id = 1`. |

---

## 4. Cross-Cutting Backend Middleware (Required Before Launch)

| Concern | FR | Notes |
| :--- | :--- | :--- |
| `requireAuth` + `requireAdmin` middleware | FR-3, FR-3a | Verify HTTP-only JWT cookie, load user status from DB (reject `is_banned = TRUE` or non-`'admin'`). |
| Input Validation (`express-validator` / `zod`) + UUID param guard | FR-80 | Validate every route body/query/param before hitting controllers. |
| Security Headers (`helmet`) & disable `x-powered-by` | FR-81 | Mount early in `backend/src/app.js`. |
| Rate Limiting (`express-rate-limit`) | FR-82 | Apply to `/api/v1/auth/login`, `POST /api/v1/orders`, `GET /api/v1/orders/track`, upload routes, and `GET /api/v1/products/:slug`. |
| Strict CORS & Cookie Config | FR-83 | Enforce `FRONTEND_BASE_URL` in production (no silent localhost fallback in prod). |
| Sanitized Global Error Handler | FR-84 | Never expose raw DB/internal `error.message` on `500` responses in production. Map PG errors (`22P02` → `400`, `23505` → `409`, `23503` → `409`, `23514` → `400`). |
| Upload Hardening | FR-26 | Validate magic bytes (not just extension/MIME), set Cloudinary `resource_type: 'image'`, keep 5 MB limit. |

---

## 5. Step-by-Step Building Order (Coding Checklist)

Follow this exact sequence so every layer builds cleanly on the previous one with zero broken dependencies:

### Batch 1 — Foundation & Security Shell
1. Align env config, port defaults, and DB SSL setup (`FR-85`, `FR-86`).
2. Add `helmet`, strict CORS, rate limiters, and sanitized global error handler (`FR-81` to `FR-84`).
3. Add `GET /ready` probe alongside existing `GET /health` (keep both unversioned).
4. Add `/api/v1` prefix to your existing route mounts in `backend/src/app.js`.
5. Build validation helpers (UUID checker + `express-validator` middleware, `FR-80`).

### Batch 2 — Admin Auth & Route Protection (P0 Blocker)
6. Apply `dbSchema_v2.sql` (fresh DB) or targeted `ALTER TABLE` migration (existing DB).
7. Create a safe admin seed script (`bcrypt` hash into `users` table, `FR-86`).
8. Build `authController` & `authRoute`:
   - `POST /api/v1/auth/login`
   - `GET /api/v1/auth/me`
   - `POST /api/v1/auth/logout`
9. Build `requireAuth` + `requireAdmin` middleware (`FR-3`).
10. Protect all existing admin routes (categories `POST`, products write routes, orders `GET`/`PATCH`, dashboard, inventory).

### Batch 3 — Store Settings & Categories
11. Build `settingsController` & routes (`GET /api/v1/settings`, `PATCH /api/v1/admin/settings`).
12. Harden existing `GET`/`POST /api/v1/categories` and build new `PATCH`/`DELETE /api/v1/categories/:id` (`FR-8` to `FR-11`).

### Batch 4 — Orders & Inventory Concurrency (P0 Blocker — Before Going Live!)
13. Rewrite `POST /api/v1/orders` (COD lock, server-side pricing using `store_settings`, `order_number`, `tracking_token`, sequential stock reserve, snapshots, `FR-44` to `FR-48`, `FR-54`, `FR-57`).
14. Rewrite `PATCH /api/v1/orders/:id` (`SELECT ... FOR UPDATE`, allowed transitions, cancel restock via `stock_restored`, sequential queries, courier/notes fields, `FR-55` to `FR-59`).
15. Update `GET /api/v1/orders` and `GET /api/v1/orders/:id` (search by `order_number`, include new fields, cap `limit`).
16. Build `GET /api/v1/orders/track` (Guest order tracking, `FR-35`).

### Batch 5 — Products, Attribute-Wise Images & Upload Hardening (P1)
17. Harden `uploadFile` middleware (magic bytes, `resource_type: 'image'`, `FR-26`).
18. Update `POST /api/v1/products`, `PATCH /api/v1/products/:slug/images`, and `GET /api/v1/products/:slug` for `option_name`, `option_value`, `sort_order`, and single `is_main` (`FR-24`, `FR-30`).
19. Fix `PATCH /api/v1/products/:slug/inventory` integer validation (`FR-17`).
20. Update `PATCH /api/v1/products/:slug/variants` (sequential txn, duplicate `option_name` `409`, `FR-13b`, `FR-16`).
21. Update `DELETE /api/v1/products/:id` to clean up Cloudinary images post-commit (`FR-27`).
22. Update `GET /api/v1/products` (price range, `inStock`, price sort, capped `limit`, route order above `/:slug`) and build `GET /api/v1/admin/products` (`FR-20`, `FR-29b`).

### Batch 6 — Dashboard & Low-Stock Threshold Polish
23. Update dashboard stats & low-stock endpoints to use `store_settings.low_stock_threshold` as default (`FR-60`, `FR-61`, `FR-65`).
24. Run end-to-end API tests (Auth → Settings → Categories → Products → Images → Orders → Cancel Restock → Tracking).
