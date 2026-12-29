# Functional Requirements Specification (FRS) — Production E-Commerce MVP

> **Project:** Guest-Checkout E-Commerce Platform (PERN Stack)  
> **Version:** 1.0 (MVP → Production)  
> **Document Purpose:** Single source of truth for stakeholders, product engineering, QA, and development. Defines every functional requirement required for a production-grade MVP e-commerce platform and tracks what is already implemented in the current codebase.

---

## Locked MVP Scope (Business Rules)

1. **Authentication:** Admin-only login (HTTP-only JWT cookie). Customers shop and place orders via **Guest Checkout** (no customer accounts required for MVP).
2. **Payment Method:** **Cash on Delivery (COD)** only.
3. **Product Attributes:** Fully **dynamic attributes** (`option_name` + `option_value`, e.g., `Color`, `Size`, `RAM`, `Storage`, `Material`, `Weight`).
4. **Product Images:** **Attribute-wise image switching** (e.g., linking images to `Color: Red` so all sizes of Red share the same image gallery).

### Status Legend
- **✅ Done:** Implemented and working as expected in the current project.
- **🟡 Partial:** Exists in the project, but incomplete, buggy, or missing security/validation.
- **❌ Missing:** Not implemented in the project yet.
- **⏭ V2 / Out of Scope:** Intentionally skipped for MVP (planned for future release).

---

## Executive Readiness Summary

| Module | Total MVP FRs | ✅ Done | 🟡 Partial | ❌ Missing |
| :--- | :---: | :---: | :---: | :---: |
| 1. Admin Authentication & Security | 7 | 0 | 1 | 6 |
| 2. Category Management | 5 | 2 | 2 | 1 |
| 3. Product Catalog & Dynamic Attributes | 11 | 2 | 6 | 3 |
| 4. Media & Attribute-Wise Images | 6 | 1 | 3 | 2 |
| 5. Storefront Browsing, Search & Discovery | 11 | 2 | 4 | 5 |
| 6. Shopping Cart (Guest) | 6 | 4 | 2 | 0 |
| 7. Guest Checkout & Order Placement | 9 | 0 | 4 | 5 |
| 8. Order Management & Inventory Lifecycle | 9 | 1 | 4 | 4 |
| 9. Admin Dashboard & Analytics | 5 | 0 | 5 | 0 |
| 10. Store Settings & Trust Pages | 6 | 0 | 0 | 6 |
| 11. UI/UX Feedback, Resilience & SEO | 8 | 1 | 2 | 5 |
| 12. Production Hardening & Operations | 8 | 1 | 1 | 6 |

---

## Module 1: Admin Authentication & Access Control

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-1** | **Admin Login** | ❌ Missing | No auth API or database user table active (`users` is commented out in `dbSchema.sql`). |
| FR-1a | Admin can log in using email/username and password verified with `bcrypt`. | ❌ Missing | `bcrypt` is installed but unused. |
| FR-1b | Server issues a signed JWT inside an `httpOnly`, `sameSite`, `secure` (in prod) cookie. | ❌ Missing | `jsonwebtoken` and `cookie-parser` are installed but unused. |
| FR-1c | Invalid credentials return a clear `401` message without leaking which field failed. | ❌ Missing | — |
| **FR-2** | **Admin Session Management** | ❌ Missing | No session endpoints exist. |
| FR-2a | `GET /api/auth/me` returns the logged-in admin profile (without password hash). | ❌ Missing | — |
| FR-2b | `POST /api/auth/logout` clears the auth cookie and ends the admin session. | ❌ Missing | — |
| **FR-3** | **Backend Route Protection (RBAC)** | ❌ Missing | Critical security gap: all admin/write APIs are publicly accessible. |
| FR-3a | `requireAuth` + `requireAdmin` middleware protects all admin reads (`dashboard`, `inventory`, `orders`) and all write endpoints (`products`, `categories`, `orders`). | ❌ Missing | Currently no auth middleware exists in `backend/src/middleware/`. |
| **FR-4** | **Frontend Admin Route Protection** | 🟡 Partial | Routes exist under `/admin`, but anyone can open them. |
| FR-4a | `Login.jsx` submits credentials to backend and redirects to `/admin` on success. | ❌ Missing | `Login.jsx` is currently static UI only. |
| FR-4b | `<ProtectedRoute>` guards all `/admin/*` pages and redirects unauthenticated users to `/login`. | ❌ Missing | `AdminLayout.jsx` has no guard. |
| **FR-5** | **Customer Accounts (Signup / Login / Profile / Saved Addresses)** | ⏭ V2 | Intentionally out of scope for Guest-Checkout MVP. |

---

## Module 2: Category Management

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-6** | **List Categories** | ✅ Done | `GET /api/categories` returns categories with `id`, `name`, `slug`, `parent_id`. |
| **FR-7** | **Multi-Level Category Hierarchy (Parent → Subcategory)** | ✅ Done | Self-referencing `parent_id` + recursive CTEs in product list & breadcrumb. |
| **FR-8** | **Create Category / Subcategory (Admin)** | 🟡 Partial | `POST /api/categories` works, auto-generates slug & `category_code`, handles duplicate `409`. Missing: `requireAdmin` and strict input validation. |
| **FR-9** | **Edit Category (Admin)** | ❌ Missing | No `PATCH /api/categories/:id` endpoint or admin edit UI. |
| **FR-10** | **Delete Category (Admin)** | ❌ Missing | No `DELETE /api/categories/:id` endpoint or UI. Must block deletion if child categories or products exist. |
| **FR-11** | **Category Validation & Clean Error Handling** | 🟡 Partial | Name presence is checked, but no length cap, UUID validation for `parentId`, or duplicate UX polishing. |

---

## Module 3: Product Catalog & Dynamic Attributes

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-12** | **Create Product (Admin)** | 🟡 Partial | `POST /api/products` creates product, SKU, slug, variants, inventory & images in one transaction. Missing: `requireAdmin`, safe `JSON.parse`, strict validation. |
| FR-12a | Supports **single-item products** (no attributes) by creating one default variant + inventory row. | ✅ Done | Handled cleanly in `handleCreateProduct`. |
| FR-12b | Supports **multi-variant products** with base price, discount %, and per-variant price modifier & stock. | ✅ Done | `product_variants`, `variant_options`, and `inventory` tables support this. |
| **FR-13** | **Dynamic Attribute Management** | 🟡 Partial | DB (`variant_options`) supports any `option_name` + `option_value`, but Admin UI is currently rigid around Color/Size. |
| FR-13a | Admin can add, rename, or remove **any custom attribute name** (e.g., `Color`, `Size`, `RAM`, `Storage`, `Weight`). | ❌ Missing | Needs upgrade in `InventoryVariantsSection.jsx` & edit variant forms. |
| FR-13b | System prevents duplicate `option_name` entries on the same variant (`UNIQUE (product_variant_id, option_name)`). | ❌ Missing | Missing DB unique constraint in `dbSchema.sql`. |
| FR-13c | Auto-generate variant combinations (optional UX helper when adding 2+ attribute lists, e.g., 2 colors × 3 sizes = 6 variants). | ❌ Missing | Saves admin time when entering products. |
| **FR-14** | **Edit Product Basic Info (Admin)** | 🟡 Partial | `PATCH /api/products/:slug/basic-info` updates changed fields dynamically. Missing: `requireAdmin`, validation, and `is_active` toggle UX verification. |
| **FR-15** | **Toggle Product Active / Draft (Admin)** | 🟡 Partial | Backend accepts `is_active`, and storefront filters `is_active = TRUE`. Needs clear toggle switch in `ProductList.jsx`. |
| **FR-16** | **Sync / Edit Product Variants (Admin)** | 🟡 Partial | `PATCH /api/products/:slug/variants` supports upsert, single-item conversion, and blocks deletion if used in orders (`409`). Missing: `requireAdmin`, sequential transaction queries, validation. |
| **FR-17** | **Quick Stock Update (Admin)** | 🟡 Partial | `PATCH /api/products/:slug/inventory` works. Bug: `stock_quantity < 0` check does not reject `undefined`, `NaN`, or non-integers. Missing: `requireAdmin`. |
| **FR-18** | **Delete Product (Admin)** | 🟡 Partial | `DELETE /api/products/:id` blocks deletion if referenced in `order_items`. Missing: `requireAdmin`, Cloudinary image cleanup, confirmation modal polish. |
| **FR-19** | **Auto SKU & Slug Generation** | ✅ Done | Generates unique product slug, product SKU, and variant SKU. |
| **FR-20** | **Admin Product List (Search, Filter, Pagination)** | 🟡 Partial | Page exists (`ProductList.jsx`), but backend `GET /api/products` only returns `is_active = TRUE` — admin needs a way to also view/manage hidden/inactive products. |
| **FR-21** | **Bulk Import / Export Products (CSV)** | ⏭ V2 | Nice-to-have later, not required for MVP. |

---

## Module 4: Media Management & Attribute-Wise Images

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-22** | **Main & Gallery Image Upload (Cloudinary Stream)** | ✅ Done | Uses Multer `memoryStorage` + `cloudinary.uploader.upload_stream` with DB rollback cleanup. |
| **FR-23** | **Update Product Images (Admin)** | 🟡 Partial | `PATCH /api/products/:slug/images` replaces main image & deletes selected sub-images safely (scoped by `product_id`). Missing: `requireAdmin`, attribute tagging. |
| **FR-24** | **Attribute-Wise Image Linking (DB & Backend)** | ❌ Missing | Currently images only link to `product_id` (and an unused `product_variant_id`). |
| FR-24a | Add nullable `option_name` and `option_value` columns on `product_images` (e.g., `Color`, `Red`) so all sizes of Red share one photo set. | ❌ Missing | Schema v2 update needed. |
| FR-24b | Save and return `option_name` / `option_value` in `handleCreateProduct`, `handleUpdateProductImages`, and `handleGetProduct`. | ❌ Missing | — |
| **FR-25** | **Attribute-Wise Image Tagging UI (Admin)** | ❌ Missing | `MediaGallery.jsx` / `ProductImagesForm.jsx` do not let admins tag an image as "General" or linked to an attribute value. |
| **FR-26** | **Upload Security Hardening** | 🟡 Partial | Limits size (5 MB) and extension (`jpg/jpeg/png`), but needs magic-byte content validation, `resource_type: 'image'` (currently `'auto'`), auth, and rate limiting. |
| **FR-27** | **Orphan Image Cleanup on Product Delete** | ❌ Missing | `handleDeleteProduct` removes DB rows but leaves files in Cloudinary. |

---

## Module 5: Storefront Browsing, Search & Discovery

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-28** | **Homepage Merchandising Sections** | ✅ Done | Hero, Popular, New Collection, Offer, Newsletter, Footer implemented. |
| **FR-29** | **Shop Catalog with Search, Category Filter & Sort** | 🟡 Partial | `GET /api/products` supports multi-word search, recursive category filter, sort (`new`, `popular`, `bestseller`), pagination. Missing: `limit` upper cap (`max 100`), negative/`NaN` guard. |
| FR-29a | **Debounced Search Input** | ❌ Missing | Prevents firing an API call on every single keystroke. |
| FR-29b | **Advanced Filters (Price Range, In-Stock Only, Sort by Price Low→High / High→Low)** | ❌ Missing | Not yet implemented in backend or `Shop.jsx`. |
| **FR-30** | **Product Detail Page (`GET /api/products/:slug`)** | 🟡 Partial | Displays breadcrumb, title, description, price, discount, stock, views, related products. Minor bug: `oldPrice > newPrice` compares strings instead of numbers in `ProductDisplay.jsx`. |
| **FR-31** | **Dynamic Attribute Selector (Customer)** | 🟡 Partial | Currently lists combined variant buttons (e.g., `Red / XL`). Better UX: separate rows grouped by `option_name` (`Color`, then `Size`, or `RAM`, then `Storage`) with unavailable combos disabled. |
| **FR-32** | **Attribute-Wise Image Switching (Customer)** | ❌ Missing | Selecting `Color: Red` should automatically switch the displayed gallery images to Red's linked photos (falling back to general images if none linked). |
| **FR-33** | **Product Image Zoom / Fullscreen Lightbox** | 🟡 Partial | Hover CSS zoom exists; click-to-zoom fullscreen lightbox is missing. |
| **FR-34** | **Related Products** | ✅ Done | `GET /api/products/related/:categoryId` excludes current product and sorts by popularity/sales. |
| **FR-35** | **Guest Order Tracking Page** | ❌ Missing | Customers have no way to check order status later using Order ID + phone (or secure tracking token). |
| **FR-36** | **Wishlist / Product Reviews & Ratings** | ⏭ V2 | Out of scope for MVP (current star rating in `ProductDisplay.jsx` is static/decorative). |

---

## Module 6: Shopping Cart (Guest / Client-Side)

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-37** | **Add to Cart (with Variant Identity)** | ✅ Done | `useCartStore` keys items by `(id, variantId)` and persists in `localStorage`. |
| **FR-38** | **Update Quantity & Remove Item** | ✅ Done | Increase, decrease (auto-removes at 0), and delete item supported. |
| **FR-39** | **Cart Badge & Clear Cart After Order** | ✅ Done | Shows live count; clears cart on successful order placement. |
| **FR-40** | **Stock Cap Enforcement in Cart** | 🟡 Partial | `addToCart` does not check if cart quantity exceeds current available variant stock. |
| **FR-41** | **Cart Subtotal & Shipping Display** | 🟡 Partial | Displays totals, but `shippingFee` is hardcoded to `0` and currency symbol (`$` vs `৳`) is inconsistent with default country `Bangladesh`. |
| **FR-42** | **Promo Code / Coupon Engine** | ⏭ V2 | Card UI exists in `CartItemsTotal.jsx`, but no backend logic exists. Hide/remove for MVP or mark as V2. |

---

## Module 7: Guest Checkout & Order Placement

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-43** | **Guest Checkout Modal (Cart & Direct Buy Now)** | 🟡 Partial | Reuses `OrderModal.jsx`. Bug: resets form data immediately on submit before knowing if the API call succeeded. |
| **FR-44** | **Cash on Delivery (`COD`) Only Enforcement** | 🟡 Partial | UI disables online payment, **but backend DB/controller still accepts `BKASH`, `NAGAD`, `ROCKET`, `CARD`**. Enforce `'COD'` on the server. |
| **FR-45** | **Server-Side Price, Discount & Total Calculation** | ❌ Missing | **Critical:** `handleCreateOrder` currently trusts client-supplied `price`, `shipping_charge`, and `total` directly from `req.body`. Must calculate strictly from PostgreSQL. |
| **FR-46** | **Dynamic Shipping Charge Calculation (Server-Side)** | ❌ Missing | e.g., Inside Dhaka vs Outside Dhaka fee rules calculated on the server (currently `0` hardcoded on frontend). |
| **FR-47** | **Order Item Integrity Validation** | ❌ Missing | Server must verify each product is `is_active = TRUE`, `product_variant_id` is required and belongs to `product_id`, quantities are positive integers, and no duplicate variants exist in one order. |
| **FR-48** | **Database Integrity Constraints on Orders** | ❌ Missing | `orders` table lacks `CHECK (total >= 0)` and `CHECK (shipping_charge >= 0)`, and still references commented-out `users`/`user_addresses` tables. |
| **FR-49** | **Order Success / Confirmation Screen** | 🟡 Partial | `OrderSuccess.jsx` works via React Router state; refreshing the page may lose state unless handled gracefully (show fallback or fetch with tracking token). |
| **FR-50** | **Order Confirmation Email (Optional MVP / Nodemailer)** | ❌ Missing | `nodemailer` is installed and commented out in `handleCreateOrder`. |
| **FR-51** | **Online Payment Gateways (bKash / Nagad / SSLCommerz / Card)** | ⏭ V2 | Out of scope for COD-only MVP. |

---

## Module 8: Order Management & Inventory Lifecycle

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-52** | **Admin Order List (Search, Filter, Sort, Pagination)** | 🟡 Partial | `GET /api/orders` supports status, payment, search, sort, pagination. Missing: `requireAdmin` and capped `limit`. |
| **FR-53** | **Admin Order Detail View & Printable Invoice** | 🟡 Partial | `OrderDetailModal.jsx` + `InvoicePrint.jsx` exist. Missing: `requireAdmin` on `GET /api/orders/:id`. |
| **FR-54** | **Stock Check / Reservation on Order Placement** | ❌ Missing | Currently no stock check happens in `handleCreateOrder`; overselling is only caught later on completion. |
| **FR-55** | **Atomic Order Status Lifecycle & Race Protection** | 🟡 Partial | `handleUpdateOrder` has an atomic `quantity >= $1` guard, **but lacks `SELECT ... FOR UPDATE`** when reading order status (TOCTOU double-deduction risk on concurrent completion). |
| **FR-56** | **Restock on Order Cancellation** | ❌ Missing | If stock is deducted/reserved at order placement, cancelling must safely restore `inventory.quantity` once. |
| **FR-57** | **Sequential / Batched Transaction Queries** | 🟡 Partial | `handleCreateOrder` and `handleUpdateOrder` use `Promise.all` on a single `pg.Client` inside a transaction (unsafe). Switch to sequential `await` or single batched SQL (`UNNEST` / multi-row insert). |
| **FR-58** | **Order Status Validation (Allowed Transitions)** | ❌ Missing | Prevent invalid transitions (e.g., `completed → pending` or `cancelled → completed`). |
| **FR-59** | **Admin Order Notes & Courier Tracking Number** | ❌ Missing | Useful for real COD fulfillment (e.g., Pathao / Steadfast tracking ID). |
| **FR-60** | **Low-Stock Monitoring** | ✅ Done | `GET /api/admin/inventory/low-stock` supports search, threshold, pagination (just needs `requireAdmin`). |

---

## Module 9: Admin Dashboard & Analytics

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-61** | **KPI Summary Cards** | 🟡 Partial | Revenue, Orders, Products, Low-Stock Variants work (`GET /api/admin/dashboard/stats`). Missing: `requireAdmin`. |
| **FR-62** | **7-Day Sales Trend Area Chart (`Asia/Dhaka` TZ)** | 🟡 Partial | Works (`generate_series`). Missing: `requireAdmin`. |
| **FR-63** | **Order Status Distribution Pie Chart** | 🟡 Partial | Works. Missing: `requireAdmin`. |
| **FR-64** | **Top-Selling Products & Category Volume Bar Chart** | 🟡 Partial | Works. Missing: `requireAdmin`. |
| **FR-65** | **Critical Restock Radar (Low-Stock Table Widget)** | 🟡 Partial | Works with live search & pagination. Missing: `requireAdmin`. |

---

## Module 10: Store Settings & Business Trust Pages

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-66** | **Consistent Currency Formatting (e.g., `৳` BDT or `$` USD)** | ❌ Missing | Currently displays `$` everywhere even though default shipping country is `Bangladesh`. |
| **FR-67** | **Store Settings (Shipping Fees, Free Shipping Threshold, Low-Stock Threshold, Contact Info)** | ❌ Missing | Values are currently hardcoded (`shippingFee = 0`, `threshold = 5`). |
| **FR-68** | **About & Contact Page** | ❌ Missing | Needed for customer trust on a live e-commerce store. |
| **FR-69** | **Policy Pages (Shipping, Return/Refund, Privacy Policy, Terms)** | ❌ Missing | Required for credible paid production storefront. |
| **FR-70** | **Customer FAQ / COD Instructions** | ❌ Missing | Helpful for reducing fake or confused COD orders. |
| **FR-71** | **Consistent Branding (Remove Placeholder/Hardcoded Names)** | ❌ Missing | e.g., Dashboard greeting currently hardcodes a sample name instead of the logged-in admin's name. |

---

## Module 11: UI/UX Polish, Feedback, Resilience & SEO

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-72** | **Top Horizontal Route/Fetch Progress Bar (YouTube-style)** | ❌ Missing | Add `react-top-loading-bar` or `nprogress` so the current page stays visible while navigating/fetching. |
| **FR-73** | **Skeleton Loading States** | ❌ Missing | Replace plain spinners on product grids, product detail, and admin tables with Tailwind `animate-pulse` skeleton components. |
| **FR-74** | **Non-Blocking Initial App Load** | 🟡 Partial | `App.jsx` currently locks the whole screen on `<Loading />` until `/health` responds. Show layout/skeleton immediately instead of blocking first paint. |
| **FR-75** | **404 Not Found Page** | ❌ Missing | No catch-all `<Route path="*" ... />` exists in `App.jsx`. |
| **FR-76** | **React Error Boundary** | ❌ Missing | If a UI component crashes, users see a blank white screen instead of a recovery fallback. |
| **FR-77** | **Custom Confirmation Modals for Destructive Actions** | 🟡 Partial | Standardize modals (`@radix-ui/react-dialog` or accessible custom modal with ESC/outside-click) for delete product, cancel order, etc. |
| **FR-78** | **Dynamic Page Titles & Meta Tags (SEO)** | ❌ Missing | Add `react-helmet-async` (React 18) for per-product `<title>`, description, and Open Graph image tags. |
| **FR-79** | **Toast Feedback Notifications** | ✅ Done | `react-hot-toast` is integrated across mutations. |

---

## Module 12: Production Hardening & Operations

| ID | Requirement Description | Status | Current Project Notes |
| :--- | :--- | :---: | :--- |
| **FR-80** | **Request Input Validation Middleware (`express-validator` / `zod`)** | ❌ Missing | `express-validator` is installed but unused. Add validation on every route + UUID param checks. |
| **FR-81** | **HTTP Security Headers (`helmet`) & Disable `X-Powered-By`** | ❌ Missing | Not yet added to `backend/src/app.js`. |
| **FR-82** | **Rate Limiting (`express-rate-limit`)** | ❌ Missing | Especially critical on `/api/auth/login`, `POST /api/orders`, upload routes, and `GET /api/products/:slug`. |
| **FR-83** | **Strict Production CORS & Cookie/CSRF Policy** | 🟡 Partial | `cors` uses `credentials: true` but falls back to `http://localhost:5173` if env is missing. |
| **FR-84** | **Sanitized Production Error Handling** | ❌ Missing | Global error handler forwards raw `error.message` even on `500` errors. Log internally, return generic message in prod. |
| **FR-85** | **Database SSL Certificate Verification** | ❌ Missing | Remove `rejectUnauthorized: false` in `backend/config/db.js` (or configure CA cert). |
| **FR-86** | **Environment Config, Port Alignment & Admin Seed Script** | ❌ Missing | `backend/index.js` defaults to `4000` while frontend/`keepAlive.js` default to `3000`. Add `.env.example` files and a safe admin seed script. |
| **FR-87** | **Git Secret Protection (`.env` ignored)** | ✅ Done | `.env` is ignored in both root and `backend/` `.gitignore`. |

---

## Recommended Implementation Order (Summary)

1. **P0 — Blockers (Must fix before going live):** FR-1 to FR-4 (Admin Auth & RBAC), FR-44 to FR-48 (COD enforcement, server-side pricing, DB constraints), FR-54 to FR-57 (Stock check, `FOR UPDATE` lock, sequential/batched transactions), FR-26 (Cloudinary upload hardening).
2. **P1 — Core Product Experience:** FR-13 (Dynamic Attribute Builder), FR-24 & FR-25 (Attribute-wise image DB/API/Admin UI), FR-31 & FR-32 (Customer dynamic selectors & color-wise image switching), FR-80 to FR-86 (Validation, `helmet`, rate limit, CORS, error sanitization, port alignment).
3. **P2 — Production Completeness & Polish:** FR-9 & FR-10 (Category edit/delete), FR-29a/b (Debounced search + filters), FR-35 (Guest order tracking), FR-56/58/59 (Cancel restock, transition guards, notes), FR-66 to FR-78 (Currency, shipping settings, trust pages, top progress bar, skeletons, 404, Error Boundary, SEO).
