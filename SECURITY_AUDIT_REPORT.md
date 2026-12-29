# Security Audit Report — PERN E-Commerce Project

> **Scope:** Read-only defensive security review of `backend/` and key `frontend/` integration points.  
> **Rules honored:** No existing files were modified, no packages were installed, no migrations were run, and no Git changes were made.

---

## Executive Summary

Because the application is currently structured as a **guest-checkout MVP without authentication**, the highest-risk issues center around **missing access control**, **public PII exposure**, and **client-trusted order pricing/totals**. On the positive side, **SQL parameterization is consistently applied** across the codebase, and **atomic stock checking on order completion** is already partially implemented.

| Severity | Count | Key Themes |
| :--- | :---: | :--- |
| **Critical** | 5 | No backend auth/RBAC, unprotected `/admin` routes, public PII in `/api/orders`, public admin mutations, client-controlled order prices/totals |
| **High** | 7 | Concurrent order completion TOCTOU race, no stock reservation on checkout, missing `CHECK` constraints & item integrity checks, no `express-validator`/schema validation, `resource_type: 'auto'` + spoofable upload checks, CORS/CSRF readiness |
| **Medium** | 5 | No rate limiting, unbounded pagination (`limit`), missing `helmet`/security headers, `rejectUnauthorized: false` on DB SSL, memory upload DoS risk |
| **Low / Info** | 5 | Parameterized SQL (positive) + UUID `22P02` error handling, Cloudinary orphan files on delete, raw error message leakage, `product_variant_id` null edge case, `Promise.all` on single `pg` client |

---

## 1. Admin Authentication and Authorization

### 1.1 Missing Backend Authentication & Role-Based Access Control (RBAC)
- **Severity:** **Critical**
- **Files & Functions:**
  - `backend/src/app.js` (mounts all `/api/*` routers with no auth middleware)
  - `backend/src/routes/productRoute.js`, `categoryRoute.js`, `orderRoute.js`, `dashboardRoute.js`, `inventoryRoute.js`
  - `backend/config/dbSchema.sql` (`users` table is commented out)
- **Vulnerability (Simple Terms):** There is no login system or token check on the server at all. Although `bcrypt`, `jsonwebtoken`, `passport`, and `passport-jwt` are listed in `backend/package.json`, none of them are used. The server treats every incoming request as a trusted administrator.
- **Realistic Attack Scenario:** Any anonymous user on the internet discovers the API URL (easily visible in browser DevTools) and directly calls admin endpoints to delete products, change prices, inspect sales analytics, or mark orders as `paid`/`completed`.
- **Recommended Fix:**
  1. Restore and run the `users` table in PostgreSQL (with hashed passwords using `bcrypt` and a `role` column limited to `'admin' | 'customer'`).
  2. Implement auth endpoints (`POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`).
  3. Create `requireAuth` (verifies HTTP-only signed JWT cookie) and `requireAdmin` (checks `req.user.role === 'admin'`).
  4. Apply `requireAuth` + `requireAdmin` to every admin route and mutation endpoint before the controller runs.

### 1.2 Unprotected Frontend `/admin` Routes & Static `Login.jsx`
- **Severity:** **Critical**
- **Files & Functions:**
  - `frontend/src/App.jsx` (`/admin` route group)
  - `frontend/src/layouts/AdminLayout.jsx` (`AdminLayout`)
  - `frontend/src/pages/shared/Login.jsx` (`Login`)
- **Vulnerability (Simple Terms):** Navigating directly to `/admin`, `/admin/orders`, or `/admin/products/add` opens the full admin dashboard with no login check. `Login.jsx` is a static UI form with no submit handler or API call.
- **Realistic Attack Scenario:** A regular shopper types `/admin` in the address bar and gains immediate access to the full store management panel.
- **Recommended Fix:**
  - Wrap `/admin` routes in a `<ProtectedRoute requireAdmin />` component that checks the current authenticated user via `/api/auth/me` and redirects unauthorized users to `/login`.
  - Remember: frontend route guards are only for UX—**backend middleware is the real security boundary**.

---

## 2. Publicly Accessible API Endpoints

### 2.1 Public Exposure of Customer PII (`GET /api/orders` & `GET /api/orders/:id`)
- **Severity:** **Critical**
- **Files & Functions:**
  - `backend/src/routes/orderRoute.js`
  - `backend/src/controllers/orderController.js` (`handleGetOrders`, `handleGetOrder`)
- **Vulnerability (Simple Terms):** Anyone can list every customer order in the database and view full personal details (`customer_name`, `customer_email`, `customer_phone`, full shipping address, order items, and totals) without logging in.
- **Realistic Attack Scenario:** An attacker sends `GET /api/orders?page=1&limit=100` (or searches by phone/email via `?search=`) to scrape the entire customer database for phishing, spam, or fraud.
- **Recommended Fix:**
  - Protect `GET /api/orders` and `GET /api/orders/:id` with `requireAuth` + `requireAdmin`.
  - If guests need to track their own order later, create a separate endpoint requiring a high-entropy unguessable tracking token (not just sequential/leaked UUIDs).

### 2.2 Publicly Callable Admin Mutations & Business Analytics
- **Severity:** **Critical**
- **Files & Functions:**
  - `productRoute.js` / `productController.js`: `POST /api/products`, `PATCH /api/products/:slug/basic-info`, `PATCH /api/products/:slug/images`, `PATCH /api/products/:slug/variants`, `PATCH /api/products/:slug/inventory`, `DELETE /api/products/:id`
  - `categoryRoute.js` / `categoryController.js`: `POST /api/categories`
  - `orderRoute.js` / `orderController.js`: `PATCH /api/orders/:id`
  - `dashboardRoute.js` / `dashboardController.js`: `GET /api/admin/dashboard/stats`, `GET /api/admin/dashboard/charts`
  - `inventoryRoute.js` / `inventoryController.js`: `GET /api/admin/inventory/low-stock`
- **Vulnerability (Simple Terms):** Every write operation and private analytics endpoint is open to the public internet.
- **Realistic Attack Scenario:** A competitor scrapes revenue, top-selling products, and exact stock levels from `/api/admin/dashboard/*` and `/api/admin/inventory/low-stock`, or maliciously sets `stock_quantity: 0` on all products to shut down sales.
- **Recommended Fix:** Place `requireAuth` and `requireAdmin` on all endpoints listed above. Leave only intentionally public read routes (`GET /api/products`, `GET /api/products/:slug`, `GET /api/products/related/:categoryId`, `GET /api/categories`) and guest checkout (`POST /api/orders`) public.

### 2.3 Missing Rate Limiting Across All Endpoints
- **Severity:** **Medium**
- **Files & Functions:**
  - `backend/src/app.js`
  - `backend/src/controllers/productController.js` (`handleGetProduct`)
- **Vulnerability (Simple Terms):** There is no limit on how many requests a single IP can send per minute.
- **Realistic Attack Scenario:** A bot floods `POST /api/orders` with thousands of fake Cash-on-Delivery orders, spams `GET /api/products/:slug` to artificially inflate `view_count` (distorting `sort=popular`), or hits `POST /api/products` to exhaust server memory and Cloudinary quota.
- **Recommended Fix:** Add rate limiting middleware (e.g., `express-rate-limit`) with stricter limits on `POST /api/orders`, upload routes, and future auth routes (`/api/auth/login`).

---

## 3. SQL Injection Vulnerabilities

### 3.1 Parameterized Query Hygiene (Positive Finding)
- **Severity:** **Low / Informational (Good Practice)**
- **Files & Functions:** All 5 controllers (`categoryController.js`, `dashboardController.js`, `inventoryController.js`, `orderController.js`, `productController.js`).
- **Assessment:** All user-supplied values (`search`, `category`, `status`, `payment_method`, `slug`, `id`, pagination values) are consistently passed via PostgreSQL parameterized placeholders (`$1`, `$2`, ...). No direct string interpolation of user input into SQL values was found.

### 3.2 Dynamic SQL Construction Fragility & Unvalidated UUID Errors
- **Severity:** **Low**
- **Files & Functions:**
  - `backend/src/controllers/productController.js` (`handleGetProducts`, `handleUpdateProductBasicInfo`)
  - `backend/src/controllers/inventoryController.js` (`handleGetLowStockProducts`)
  - `backend/src/controllers/orderController.js` (`handleGetOrders`, `handleGetOrder`)
- **Vulnerability (Simple Terms):** A few queries dynamically assemble SQL fragments (`whereClauses`, `fields`, `searchCondition`, `orderByClause`). They are **safe right now** because column names and sort directions are hardcoded and values are parameterized, but future edits could accidentally introduce injection if a column name ever comes from `req.body` or `req.query`. Additionally, invalid UUID strings passed to `WHERE id = $1` trigger PostgreSQL error code `22P02`, which is not caught and leaks as a `500` error.
- **Realistic Attack Scenario:** Sending an invalid UUID to `GET /api/orders/not-a-uuid` causes an unhandled database error response instead of a clean `400 Bad Request`, revealing PostgreSQL syntax details.
- **Recommended Fix:**
  - Explicitly validate UUID route/body parameters before querying (return `400` on invalid UUIDs).
  - Keep strict allow-lists for any dynamic `ORDER BY` or `UPDATE` field names.
  - Map PostgreSQL error codes (`22P02`, `23505`, `23503`, `23514`) in the global error handler to clean, non-leaky messages.

---

## 4. Order Price and Quantity Manipulation

### 4.1 Server Blindly Trusts Client-Supplied Prices, Totals & Shipping
- **Severity:** **Critical**
- **Files & Functions:**
  - `backend/src/controllers/orderController.js` (`handleCreateOrder`)
  - `frontend/src/components/user/CartItemsTotal/CartItemsTotal.jsx` (`handlePlaceOrder`)
  - `frontend/src/components/user/ProductDisplay.jsx` (`handlePlaceOrder`)
- **Vulnerability (Simple Terms):** The backend takes `total`, `shipping_charge`, and every item's `price` straight from `req.body` and saves them to the database without looking up the real product prices or discounts in PostgreSQL.
- **Realistic Attack Scenario:** A buyer intercepts the `POST /api/orders` request using browser DevTools or an HTTP proxy, changes `price` and `total` from `150.00` to `0.01` (or even `-50.00`), and places a valid order that shows up in the admin panel for pennies.
- **Recommended Fix:**
  - **Never trust prices, discounts, shipping, or totals from the client.**
  - Accept only `[{ product_id, product_variant_id, quantity }]` from `req.body`.
  - Inside the database transaction in `handleCreateOrder`, query `products` + `product_variants` (verifying `p.is_active = TRUE` and that `product_variant_id` belongs to `product_id`).
  - Recompute each item's unit price (`(base_price + price_modifier) * (1 - discount_percent / 100)`), compute `shipping_charge` using server-side rules, and compute `total` on the server.
  - Round currency calculations safely (or perform them in integer cents / `DECIMAL`).

### 4.2 Missing Database `CHECK` Constraints & Unvalidated Quantities / Payment Method
- **Severity:** **High**
- **Files & Functions:**
  - `backend/config/dbSchema.sql` (`orders` table)
  - `backend/src/controllers/orderController.js` (`handleCreateOrder`)
- **Vulnerability (Simple Terms):**
  1. `orders.total` and `orders.shipping_charge` have no `CHECK (>= 0)` constraint in PostgreSQL.
  2. `handleCreateOrder` does not verify that `item.quantity` is a positive integer within a reasonable limit, nor that `payment_method` is actually enabled (`'COD'` only, while the DB accepts `'BKASH'`, `'NAGAD'`, `'ROCKET'`, `'CARD'`).
  3. It does not check for duplicate `product_variant_id` entries inside the same `items` array.
- **Realistic Attack Scenario:** An attacker submits an order with negative `total` (skewing dashboard revenue calculations) or submits `payment_method: "CARD"` to make an unpaid Cash-on-Delivery order look like a card payment.
- **Recommended Fix:**
  - Add `CHECK (total >= 0)` and `CHECK (shipping_charge >= 0)` to `orders`.
  - Validate on the server that `items` is a non-empty array with unique `product_variant_id`s, integer `quantity` between `1` and a sensible max (e.g., `50` or available stock), and only allow `'COD'` until real payment gateway verification is added.

---

## 5. Inventory Race Conditions

### 5.1 TOCTOU Double-Deduction Race Condition in `handleUpdateOrder`
- **Severity:** **High**
- **Files & Functions:**
  - `backend/src/controllers/orderController.js` (`handleUpdateOrder`)
- **Vulnerability (Simple Terms):** When updating an order's status, the function runs `SELECT id, status FROM orders WHERE id = $1` **without a row lock (`FOR UPDATE`)**. If two `PATCH /api/orders/:id` requests with `{ status: "completed" }` arrive at the exact same millisecond, both transactions can read `status = 'pending'`, both pass the `existingOrder.status !== 'completed'` check, and both deduct inventory and increment `sold_count` **twice**.
- **Realistic Attack Scenario:** An admin double-clicks the "Complete Order" button (or a network retry fires simultaneously), causing stock to be subtracted twice and revenue/sales stats to be doubled for a single order.
- **Recommended Fix:**
  - Lock the order row during the check using `SELECT id, status FROM orders WHERE id = $1 FOR UPDATE`.
  - Even better, perform an atomic state transition: `UPDATE orders SET status = $1 WHERE id = $2 AND status <> 'completed' RETURNING id, status`, or check `status` under the `FOR UPDATE` lock before touching inventory.

### 5.2 No Stock Check or Reservation During Order Creation (`handleCreateOrder`)
- **Severity:** **High**
- **Files & Functions:**
  - `backend/src/controllers/orderController.js` (`handleCreateOrder`)
- **Vulnerability (Simple Terms):** Placing an order does not check whether sufficient inventory exists or reserve stock. The stock check only happens later when an admin manually marks the order `completed`.
- **Realistic Attack Scenario:** Only 1 unit of a popular item is in stock. Ten customers order it simultaneously—all 10 receive an "Order Placed Successfully" confirmation, forcing the store to cancel 9 orders.
- **Recommended Fix:**
  - Inside `handleCreateOrder`'s transaction, verify stock availability (and either deduct stock immediately on order placement—restoring it if cancelled—or maintain a `reserved_quantity` column on `inventory`).
  - Also lock inventory rows in deterministic order (`ORDER BY product_variant_id`) to prevent deadlocks when two concurrent orders contain the same variants in different order.

### 5.3 Concurrent Queries on a Single `pg` Client & Nullable `product_variant_id`
- **Severity:** **Low**
- **Files & Functions:**
  - `backend/src/controllers/orderController.js` (`handleCreateOrder`, `handleUpdateOrder`)
- **Vulnerability (Simple Terms):** Both functions use `Promise.all(...)` to fire multiple queries simultaneously on the **same `pg` `Client` instance** inside a transaction. `node-postgres` does not support true parallel queries on one client and can produce subtle error/rollback ordering bugs. Also, `handleCreateOrder` allows `item.product_variant_id || null`, which later causes `handleUpdateOrder` to fail to match any row in `inventory` when completing the order.
- **Realistic Attack Scenario:** A malformed request omits `product_variant_id`, creating an order that can never be marked `completed` because `inventory.product_variant_id` is `NOT NULL`.
- **Recommended Fix:**
  - Execute transactional queries sequentially (`for...of` with `await`) or batch them into a single SQL statement.
  - Require a valid `product_variant_id` on every order item (since even single-item products already have a default `product_variants` row in this schema).

---

## 6. Input Validation

### 6.1 No Request Schema Validation Middleware (`express-validator` Unused)
- **Severity:** **High**
- **Files & Functions:**
  - `backend/package.json` (`express-validator` installed, never imported)
  - `backend/src/controllers/orderController.js` (`handleCreateOrder`, `handleUpdateOrder`)
  - `backend/src/controllers/productController.js` (`handleCreateProduct`, `handleUpdateProductBasicInfo`, `handleUpdateProductImages`, `handleSyncProductVariants`, `handleUpdateInventory`)
  - `backend/src/controllers/categoryController.js` (`handleCreateCategory`)
- **Vulnerability (Simple Terms):** Validation relies on sparse, manual checks that miss edge cases:
  - `handleCreateProduct`: `JSON.parse(req.body.variants)` is not wrapped in `try/catch` (malformed JSON crashes the request with a `500` error). `title`, `description`, `base_price`, and `discount_percent` lack type/range/length checks.
  - `handleUpdateInventory`: checks `if (stock_quantity < 0)` only—`undefined`, `NaN`, or strings like `"abc"` evaluate `< 0` as `false` and bypass the check.
  - `handleCreateOrder`: no validation for email format, phone format, string length limits, or `items` element structure.
  - `handleUpdateProductImages`: `deletedSubPublicIds` is parsed without verifying it is an array of strings.
- **Realistic Attack Scenario:** Sending malformed JSON in `variants` or non-numeric `stock_quantity` triggers unhandled `500` errors, polluting logs and storing invalid data or crashing request handling.
- **Recommended Fix:** Use `express-validator` (already installed) or `zod` middleware on every route to strictly validate types, formats, ranges, string lengths, and allowed enum values before controllers execute.

### 6.2 Unbounded Pagination `limit` Parameters
- **Severity:** **Medium**
- **Files & Functions:**
  - `backend/src/controllers/productController.js` (`handleGetProducts`)
  - `backend/src/controllers/orderController.js` (`handleGetOrders`)
- **Vulnerability (Simple Terms):** Unlike `inventoryController.js` (which safely caps `limit` with `Math.min(100, ...)`), `handleGetProducts` and `handleGetOrders` accept any `limit` number directly from the query string, and `handleGetProducts` does not guard against negative or `NaN` `page`/`limit`.
- **Realistic Attack Scenario:** An attacker sends `GET /api/products?page=1&limit=1000000` repeatedly, forcing PostgreSQL to aggregate and return huge payloads that spike CPU, memory, and bandwidth.
- **Recommended Fix:** Clamp `page` (`Math.max(1, parseInt(page) || 1)`) and `limit` (`Math.min(100, Math.max(1, parseInt(limit) || 10))`) uniformly across all list endpoints.

### 6.3 Potential Internal Error Message Leakage
- **Severity:** **Low**
- **Files & Functions:**
  - `backend/src/app.js` (global error handler)
  - `backend/src/controllers/productController.js` (`handleCreateProduct`)
- **Vulnerability (Simple Terms):** The global error handler returns `error.message` directly to clients for every error—including unexpected `500` database or runtime errors. In `handleCreateProduct`, throwing ``Image upload failed: ${result.reason}`` forwards raw internal error strings to the caller.
- **Realistic Attack Scenario:** Triggering a constraint or runtime error returns internal SQL constraint names, table names, or SDK messages that help an attacker map the backend internals.
- **Recommended Fix:** Log full error details server-side, and in the global error handler return generic messages (e.g., `"Internal server error"`) for `statusCode >= 500` in production while returning safe validation messages for known `4xx` errors.

---

## 7. Cloudinary Upload Security

### 7.1 Extension + Spoofable MIME Type Check Only (No Magic-Byte Verification)
- **Severity:** **High**
- **Files & Functions:**
  - `backend/src/middleware/uploadFile.js` (`imageFileFilter`)
  - `backend/config/fileFilterConfig.js`
- **Vulnerability (Simple Terms):** The filter checks only the filename extension (`path.extname`) and the HTTP `Content-Type` header (`file.mimetype.startsWith('image/')`). Both can be forged freely by the uploader.
- **Realistic Attack Scenario:** An attacker renames a script, HTML file, or malformed payload to `photo.jpg`, sets `Content-Type: image/jpeg`, and uploads it past Multer.
- **Recommended Fix:** Inspect the actual file **magic bytes** from `file.buffer` (e.g., verifying JPEG/PNG signatures via `file-type` or checking header bytes directly) before uploading to Cloudinary.

### 7.2 `resource_type: 'auto'` & Public Access Mode in Cloudinary Helper
- **Severity:** **High**
- **Files & Functions:**
  - `backend/src/helper/cloudinaryHelper.js` (`cloudinaryFileUpload`)
- **Vulnerability (Simple Terms):** Calling `cloudinary.uploader.upload_stream` with `resource_type: 'auto'` tells Cloudinary to accept videos, PDFs, or raw files—not just images—if they slip past the file filter. Combined with `access_mode: 'public'`, any uploaded file becomes immediately publicly accessible.
- **Realistic Attack Scenario:** Combined with spoofed MIME/extension headers, an attacker uses the store's Cloudinary account to host arbitrary non-image files publicly at the owner's expense.
- **Recommended Fix:** Change `resource_type: 'auto'` to `resource_type: 'image'`, and explicitly pass `allowed_formats: ['jpg', 'jpeg', 'png']` (and consider converting/re-encoding uploaded images via Cloudinary transformations).

### 7.3 Unauthenticated `memoryStorage()` Uploads Enable Memory & Quota DoS
- **Severity:** **Medium**
- **Files & Functions:**
  - `backend/src/middleware/uploadFile.js` (`multer.memoryStorage()`)
  - `backend/src/routes/productRoute.js` (`POST /api/products`, `PATCH /api/products/:slug/images`)
- **Vulnerability (Simple Terms):** Because upload endpoints have no auth or rate limits, anyone can send up to 20 MB (`4 × 5 MB`) per request directly into Node.js RAM (`file.buffer`).
- **Realistic Attack Scenario:** A handful of parallel requests rapidly exhaust Node.js RAM (crashing the server with OOM) or burn through the Cloudinary free-tier storage/bandwidth quota.
- **Recommended Fix:** Require admin authentication + rate limiting on all upload routes, and configure reasonable Express/server timeouts and global request concurrency limits.

### 7.4 Orphaned Cloudinary Assets on Product Deletion (Positive Note on Update)
- **Severity:** **Low**
- **Files & Functions:**
  - `backend/src/controllers/productController.js` (`handleDeleteProduct`, `handleUpdateProductImages`)
- **Assessment:**
  - **Gap:** `handleDeleteProduct` deletes the product row (cascading to `product_images`), but never calls `cloudinaryFileDelete()` for the deleted product's `public_id`s, leaving stale files behind in Cloudinary.
  - **Positive control:** `handleUpdateProductImages` checks `WHERE product_id = $1 AND is_main = false AND public_id = ANY($2::text[])` before deleting from Cloudinary, preventing cross-product image deletion.
- **Recommended Fix:** In `handleDeleteProduct`, fetch `public_id`s before deleting the product row and call `cloudinaryFileDelete()` asynchronously after `COMMIT`.

---

## 8. CORS and Cookie Security

### 8.1 CORS Fallback & Future Cookie/CSRF Readiness
- **Severity:** **High**
- **Files & Functions:**
  - `backend/src/app.js` (`cors({ origin: process.env.FRONTEND_BASE_URL || 'http://localhost:5173', credentials: true })`)
  - `frontend/src/api/api.js` (`withCredentials: true`)
- **Vulnerability (Simple Terms):** `credentials: true` is enabled globally with `cookieParser()` mounted without a secret. If `FRONTEND_BASE_URL` is accidentally missing in production, CORS falls back to `http://localhost:5173` instead of failing closed. When cookie-based authentication is eventually added, there is currently no CSRF protection strategy in place.
- **Realistic Attack Scenario:** Once auth cookies are added, if cookies are set with `SameSite=None` without CSRF tokens (or strict `Origin` checking), a malicious website can silently trigger authenticated admin actions using the victim's browser session.
- **Recommended Fix:**
  - Require `FRONTEND_BASE_URL` explicitly in production (no `localhost` fallback when `NODE_ENV === 'production'`).
  - When implementing auth cookies, always set:
    - `httpOnly: true` (blocks JavaScript/XSS access to the token)
    - `secure: true` in production (HTTPS only)
    - `sameSite: 'lax'` or `'strict'` (if frontend and backend share a site) or pair `'none'` with a CSRF token / strict `Origin` validation.

### 8.2 Missing HTTP Security Headers (`helmet`)
- **Severity:** **Medium**
- **Files & Functions:**
  - `backend/src/app.js`
- **Vulnerability (Simple Terms):** The Express app does not set standard HTTP security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, `Referrer-Policy`) and leaves `X-Powered-By: Express` enabled.
- **Realistic Attack Scenario:** The absence of clickjacking and MIME-sniffing headers makes it easier to fingerprint the server stack and increases risk for browser-based attacks once admin auth is added.
- **Recommended Fix:** Install and register `helmet()` near the top of `backend/src/app.js` (and `app.disable('x-powered-by')`).

### 8.3 PostgreSQL SSL Certificate Verification Disabled
- **Severity:** **Medium**
- **Files & Functions:**
  - `backend/config/db.js`
- **Vulnerability (Simple Terms):** The database pool specifies `ssl: { require: true, rejectUnauthorized: false }`. While traffic is encrypted, Node.js skips verifying that the server certificate actually belongs to Neon/PostgreSQL.
- **Realistic Attack Scenario:** In a compromised network path, an attacker could theoretically intercept the database connection using a self-signed certificate without triggering an error.
- **Recommended Fix:** Remove `rejectUnauthorized: false` (or supply the CA certificate if required) so standard TLS certificate verification is enforced.

### 8.4 Environment Hygiene Check (Positive Finding)
- **Files:** `.gitignore`, `backend/.gitignore`
- **Assessment:** `.env` is properly ignored in both the root and `backend/` `.gitignore` files, helping prevent secret leakage into Git history.

---

## Prioritized Remediation Roadmap

1. **Immediate (Before any public deployment):**
   - Implement authentication + RBAC (`requireAuth`, `requireAdmin`) on all admin and mutation endpoints, plus `GET /api/orders` & `GET /api/orders/:id`.
   - Recompute all item prices, discounts, shipping, and totals on the server in `handleCreateOrder`.
   - Add `FOR UPDATE` row locking (or atomic conditional status update) in `handleUpdateOrder`.
2. **Short-Term (Hardening):**
   - Add `express-validator` / `zod` validation on all routes, fix `JSON.parse` guards, clamp `limit`/`page`, and enforce `CHECK (total >= 0)` / `CHECK (shipping_charge >= 0)` in `dbSchema.sql`.
   - Switch Cloudinary upload helper to `resource_type: 'image'` with magic-byte validation.
   - Add `helmet()`, rate limiting (`express-rate-limit`), and explicit UUID error handling.
3. **Follow-Up:**
   - Remove `rejectUnauthorized: false` in `backend/config/db.js`.
   - Reserve/check stock during `handleCreateOrder` and switch `Promise.all` inside transactions to sequential queries.
   - Clean up Cloudinary images in `handleDeleteProduct`.
   - Align default port fallbacks (`4000` vs `3000`) across `backend/index.js`, `keepAlive.js`, `App.jsx`, and `api.js`.
