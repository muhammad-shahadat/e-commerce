# PERN E-Commerce Architecture Report

> [!NOTE]
> This report is strictly read-only. No project files, packages, database objects, or Git state were modified.

---

## High-Level System Overview

The project is a full-stack **PERN** (PostgreSQL / Neon, Express 5, React 18, Node.js) **guest-checkout e-commerce MVP** with a customer storefront and an admin dashboard. Media uploads are handled via **Multer (memory storage)** streamed directly to **Cloudinary**.

```mermaid
flowchart LR
    subgraph Client ["Frontend (React 18 + Vite)"]
        UI["Pages & Components"]
        RQ["TanStack Query\n(Server State)"]
        ZS["Zustand Stores\n(Cart, UI, Product)"]
        AX["Axios Client\n(frontend/src/api/api.js)"]
    end

    subgraph Server ["Backend (Express 5 + Node ESM)"]
        RT["Express Routers\n(/api/*)"]
        CT["Controllers"]
        MW["Multer Memory Upload\n(uploadFile.js)"]
        CH["Cloudinary Helper"]
        KA["Keep-Alive Cron\n(keepAlive.js)"]
    end

    subgraph External ["External Services"]
        PG["PostgreSQL (Neon)\npg Pool"]
        CL["Cloudinary\nImage Storage"]
    end

    UI --> RQ --> AX
    UI --> ZS
    AX -->|"REST JSON / FormData\nwithCredentials: true"| RT
    RT --> MW --> CT
    RT --> CT
    CT --> PG
    CT --> CH --> CL
    KA -.->|"/health & SELECT 1\nevery 14 min (prod)"| PG
```

### Repository Structure

```text
old_E-commerce/
├── package.json              # Root Prettier / ESLint config only
├── backend/
│   ├── index.js              # Entry point: dotenv, DB ping, app.listen, prod keep-alive
│   ├── package.json          # Express 5, pg, cloudinary, multer, (unused auth libs)
│   ├── config/
│   │   ├── db.js             # PostgreSQL Pool (SSL enabled for Neon)
│   │   ├── dbSchema.sql      # MVP v1.0 SQL schema (+ commented future tables)
│   │   ├── cloudinary.js     # Cloudinary v2 config
│   │   └── fileFilterConfig.js # 5MB limit, jpg/jpeg/png allowed
│   └── src/
│       ├── app.js            # Express app, middleware, route mounts, global errors
│       ├── routes/           # 5 domain routers
│       ├── controllers/      # 5 domain controllers + responseController.js
│       ├── middleware/       # uploadFile.js (Multer memory storage)
│       └── helper/           # cloudinaryHelper.js, keepAlive.js
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json          # React 18, Vite 6, Tailwind v4, React Query, Zustand
│   └── src/
│       ├── main.jsx          # QueryClientProvider + BrowserRouter
│       ├── App.jsx           # Health wakeup gate + customer/admin routes
│       ├── api/api.js        # Configured Axios instance
│       ├── layouts/          # UserLayout.jsx, AdminLayout.jsx
│       ├── stores/           # useCartStore.js, useProductStore.js, useUIStore.js
│       ├── hooks/            # 7 TanStack Query query/mutation modules
│       ├── pages/            # user/, admin/, shared/
│       ├── components/       # user/, admin/, shared/
│       └── assets/           # Static images & legacy mock JS product arrays
├── postman/                  # Postman collection/assets
└── screenshots/              # Project screenshots
```

---

## 1. Frontend Architecture

**Stack:** React 18.3, Vite 6, React Router DOM v7, Tailwind CSS v4 (`@tailwindcss/vite`), TanStack Query v5, Zustand v5, Axios, Recharts, Swiper, `react-hot-toast`, Lucide React.

### Boot & Cold-Start Gate
- [main.jsx](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/main.jsx) wraps `<App />` in `QueryClientProvider` (`retry: 1`, `refetchOnWindowFocus: false`) and `BrowserRouter`, plus `ReactQueryDevtools` in development.
- [App.jsx](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/App.jsx) calls `GET {VITE_BACKEND_HEALTH_URL}/health` on mount and holds the entire UI on `<Loading />` until the request settles (handles Render free-tier cold starts).

### Routing Structure
Defined in [App.jsx](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/App.jsx):

| Layout | Path | Page Component | Purpose |
| :--- | :--- | :--- | :--- |
| `UserLayout` | `/` | `pages/user/Home.jsx` | Storefront landing page |
| `UserLayout` | `/shop` | `pages/user/Shop.jsx` | Product listing, filter, search, sort |
| `UserLayout` | `/product/:slug` | `pages/user/Product.jsx` | Product detail, variant selection, Buy Now |
| `UserLayout` | `/cart` | `pages/user/Cart.jsx` | Cart items, summary, guest checkout modal |
| `UserLayout` | `/order-success` | `pages/user/OrderSuccess.jsx` | Confirmation screen from router `state.orderData` |
| `UserLayout` | `/login` | `pages/shared/Login.jsx` | Static signup/login UI (not wired to backend) |
| `AdminLayout` | `/admin` | `pages/admin/Dashboard.jsx` | KPIs, Recharts analytics, low-stock table |
| `AdminLayout` | `/admin/orders` | `pages/admin/Orders.jsx` | Order filtering, details modal, status updates |
| `AdminLayout` | `/admin/products` | `pages/admin/ProductList.jsx` | Admin product management table |
| `AdminLayout` | `/admin/products/add` | `pages/admin/AddProduct.jsx` | Multi-section product creation with uploads |
| `AdminLayout` | `/admin/products/edit` | `pages/admin/ProductEditPage.jsx` | Tabbed/sectioned edit (info, images, variants, stock) |
| `AdminLayout` | `/admin/create-category` | `pages/admin/CreateCategory.jsx` | Category & subcategory creation |
| `AdminLayout` | `/admin/refactor` | `pages/admin/RefactorPage.jsx` | Scratch/refactoring page |

### State Management Split
- **Server State (TanStack Query):** 7 hook modules under `frontend/src/hooks/` manage caching, `placeholderData`, and targeted query invalidation (`products`, `product`, `related-products`, `categories`, `orders`, `order`, `dashboard-stats`, `dashboard-charts`, `dashboard-low-stock`).
- **Client State (Zustand):**
  - [useCartStore.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/stores/useCartStore.js): Persisted to `localStorage` under `'cart-storage'`. Keyed by `(id, variantId)`. Provides `addToCart`, `decreaseQuantity`, `removeFromCart`, `clearCart`, `getTotalCartAmount`, `getTotalCartItems`.
  - [useUIStore.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/stores/useUIStore.js): Ephemeral `isMenuOpen` (admin sidebar drawer) and `isServerLoading` (health check gate).
  - [useProductStore.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/stores/useProductStore.js): Tracks `totalProductsCreated` and `lastAddedProduct`.

### HTTP Layer
- [api.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/api/api.js) exports a single Axios instance with `baseURL: import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:3000'` and `withCredentials: true`.

---

## 2. Backend Architecture

**Stack:** Node.js (ESM `"type": "module"`), Express 5.2, `pg` 8.16, `multer` 2.1, `cloudinary` 2.8, `slugify`, `http-errors`, `morgan`, `cors`, `cookie-parser`, `dotenv`, `axios`.

### Entry Point & Middleware Pipeline
- [index.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/index.js): Loads `dotenv/config`, runs `SELECT NOW()` against the PostgreSQL pool (exits with code 1 if unreachable), starts Express on `process.env.PORT || 4000`, and starts [keepAlive.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/src/helper/keepAlive.js) only when `NODE_ENV === 'production'`.
- [app.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/src/app.js) middleware order:
  1. `cors({ origin: process.env.FRONTEND_BASE_URL || 'http://localhost:5173', credentials: true })`
  2. `cookieParser()`
  3. `morgan('dev')`
  4. `express.urlencoded({ extended: true })` & `express.json()`
  5. Root (`/`), Health (`/health`), and 5 `/api/*` routers
  6. 404 catch-all via `createHttpError(404, ...)`
  7. Global error handler delegating to `errorResponse()`

### Standardized Response Envelope
Defined in [responseController.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/src/controllers/responseController.js):
- **Success:** `{ success: true, message, payload }`
- **Error:** `{ success: false, message }`

### File Upload Pipeline
- [uploadFile.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/src/middleware/uploadFile.js) uses `multer.memoryStorage()`, restricts size to **5 MB** and extensions to `jpg`, `jpeg`, `png` ([fileFilterConfig.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/config/fileFilterConfig.js)), and checks `file.mimetype.startsWith('image/')`.
- [cloudinaryHelper.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/src/helper/cloudinaryHelper.js) streams `file.buffer` directly via `cloudinary.uploader.upload_stream` (avoiding base64 overhead) and provides `cloudinaryFileDelete(publicId)` for cleanup/rollback.

### Database Connection
- [db.js](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/config/db.js) configures a `pg.Pool` with `ssl: { require: true, rejectUnauthorized: false }`, `max: 20`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 2000`.

---

## 3. PostgreSQL Database Schema

Defined in [dbSchema.sql](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/config/dbSchema.sql). Every active table uses `UUID` primary keys (`uuid_generate_v4()`) and an automatic `BEFORE UPDATE` trigger (`update_updated_at_column()`).

```mermaid
erDiagram
    categories ||--o{ categories : "parent_id (self)"
    categories ||--o{ products : "category_id"
    products ||--o{ product_variants : "product_id (CASCADE)"
    products ||--o{ product_images : "product_id (CASCADE)"
    product_variants ||--o{ variant_options : "product_variant_id (CASCADE)"
    product_variants ||--|| inventory : "product_variant_id (PK/FK CASCADE)"
    product_variants ||--o{ product_images : "product_variant_id (SET NULL)"
    orders ||--o{ order_items : "order_id (CASCADE)"
    products ||--o{ order_items : "product_id"
    product_variants ||--o{ order_items : "product_variant_id (SET NULL)"

    categories {
        UUID id PK
        VARCHAR name
        VARCHAR slug UK
        VARCHAR category_code UK
        UUID parent_id FK
    }
    products {
        UUID id PK
        VARCHAR title
        VARCHAR slug UK
        TEXT description
        DECIMAL base_price
        DECIMAL discount_percent
        VARCHAR sku UK
        UUID category_id FK
        BOOLEAN is_active
        INTEGER sold_count
        INTEGER view_count
    }
    product_variants {
        UUID id PK
        UUID product_id FK
        DECIMAL price_modifier
        VARCHAR sku UK
    }
    variant_options {
        UUID id PK
        UUID product_variant_id FK
        VARCHAR option_name
        VARCHAR option_value
    }
    inventory {
        UUID product_variant_id PK_FK
        INTEGER quantity
    }
    product_images {
        UUID id PK
        UUID product_id FK
        UUID product_variant_id FK
        TEXT image_url
        VARCHAR public_id
        BOOLEAN is_main
    }
    orders {
        UUID id PK
        UUID user_id FK "commented table!"
        UUID shipping_address_id FK "commented table!"
        VARCHAR customer_name
        VARCHAR customer_email
        VARCHAR customer_phone
        VARCHAR shipping_address_line1
        VARCHAR shipping_city
        VARCHAR shipping_country
        VARCHAR status
        DECIMAL total
        DECIMAL shipping_charge
        VARCHAR payment_method
    }
    order_items {
        UUID id PK
        UUID order_id FK
        UUID product_id FK
        UUID product_variant_id FK
        DECIMAL price
        INTEGER quantity
    }
```

### Key Schema Details
- **Active Tables (MVP v1.0):** `categories`, `products`, `product_variants`, `variant_options`, `inventory`, `product_images`, `orders`, `order_items`.
- **Indexes:** `idx_categories_parent_id`, `idx_products_slug`, partial index `idx_products_category_id` (`WHERE is_active = TRUE`).
- **Constraints:** `base_price >= 0`, `discount_percent BETWEEN 0 AND 100`, `inventory.quantity >= 0`, `order_items.quantity > 0`, `orders.status IN ('pending', 'paid', 'shipped', 'completed', 'cancelled')`, `orders.payment_method IN ('COD', 'BKASH', 'NAGAD', 'ROCKET', 'CARD')`.
- **Commented-Out Future Tables:** `users`, `user_addresses`, `carts`, `cart_items` are commented out at the bottom of `dbSchema.sql` (note: `carts`/`cart_items` draft uses `SERIAL`/`INTEGER` IDs instead of `UUID`).

> [!WARNING]
> **Schema mismatch:** `orders` defines `user_id UUID REFERENCES users(id)` and `shipping_address_id UUID REFERENCES user_addresses(id)`, but `users` and `user_addresses` are commented out in [dbSchema.sql](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/config/dbSchema.sql). Executing `dbSchema.sql` verbatim on an empty database will fail on those foreign keys.

---

## 4. API Routes & Frontend Connections

Every `/api/*` endpoint maps 1-to-1 to a TanStack Query hook in `frontend/src/hooks/`:

| Method | Endpoint | Backend Controller | Frontend Hook |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | inline (`app.js`) | — |
| `GET` | `/health` | inline (`app.js`) | `App.jsx` wakeup `axios.get` |
| `GET` | `/api/categories` | `categoryController.handleGetCategories` | `useGetCategories` |
| `POST` | `/api/categories` | `categoryController.handleCreateCategory` | `useCreateCategories` |
| `POST` | `/api/products` | `productController.handleCreateProduct` (`mainImage`×1, `subImages`×3) | `useCreateProducts` |
| `GET` | `/api/products` | `productController.handleGetProducts` (`page`, `limit`, `search`, `sort`, `category`) | `useGetProducts` |
| `GET` | `/api/products/:slug` | `productController.handleGetProduct` | `useGetProduct` |
| `GET` | `/api/products/related/:categoryId` | `productController.handleGetRelatedProducts` (`exclude`, `limit`) | `useGetRelatedProducts` |
| `PATCH` | `/api/products/:slug/basic-info` | `productController.handleUpdateProductBasicInfo` | `useUpdateProductBasicInfo` |
| `PATCH` | `/api/products/:slug/images` | `productController.handleUpdateProductImages` (`mainImage`×1, `subImages`×3) | `useUpdateProductImages` |
| `PATCH` | `/api/products/:slug/variants` | `productController.handleSyncProductVariants` | `useSyncProductVariants` |
| `PATCH` | `/api/products/:slug/inventory` | `productController.handleUpdateInventory` | `useUpdateSingleInventory` |
| `DELETE` | `/api/products/:id` | `productController.handleDeleteProduct` | `useDeleteProduct` |
| `POST` | `/api/orders` | `orderController.handleCreateOrder` | `usePlaceOrder` |
| `GET` | `/api/orders` | `orderController.handleGetOrders` (`page`, `limit`, `status`, `payment_method`, `search`, `sort`) | `useGetOrders` |
| `GET` | `/api/orders/:id` | `orderController.handleGetOrder` | `useGetOrder` |
| `PATCH` | `/api/orders/:id` | `orderController.handleUpdateOrder` | `useUpdateOrderStatus` |
| `GET` | `/api/admin/dashboard/stats` | `dashboardController.handleGetDashboardStats` | `useGetDashboardStats` |
| `GET` | `/api/admin/dashboard/charts` | `dashboardController.handleGetDashboardCharts` | `useGetDashboardCharts` |
| `GET` | `/api/admin/inventory/low-stock` | `inventoryController.handleGetLowStockProducts` (`page`, `limit`, `threshold`, `search`) | `useGetLowStockWidget` |

---

## 5. Authentication Flow

**Current state: Not implemented (Guest-Checkout MVP).**

- **Backend:** No auth routes, no login/register/logout controllers, no JWT/Passport middleware protecting `/api/admin/*`, `POST/PATCH/DELETE /api/products`, `POST /api/categories`, or `GET/PATCH /api/orders`.
  - Installed but unused auth-related packages in [backend/package.json](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/backend/package.json): `bcrypt`, `jsonwebtoken`, `passport`, `passport-jwt`, `nodemailer`, `express-validator`.
  - `cors` (`credentials: true`), `cookieParser()`, and Axios (`withCredentials: true`) are pre-configured in anticipation of cookie-based auth.
- **Database:** `users` and `user_addresses` tables are drafted as commented SQL in `dbSchema.sql`.
- **Frontend:** [Login.jsx](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/pages/shared/Login.jsx) renders a static UI form with no `onSubmit` handler or API call. [AdminLayout.jsx](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/layouts/AdminLayout.jsx) has no route guard — `/admin` is directly accessible.

---

## 6. Main Business Logic

### Product & Variant Modeling
- **Single-product normalization:** Products without variants still create a default `product_variants` row (with empty `variant_options` and `price_modifier = 0`) plus a corresponding `inventory` row, keeping checkout, order items, and stock tracking uniform.
- **Slug & SKU generation:**
  - Product slug: `${slugify(title, { lower: true })}-${last5DigitsOfTimestamp}`.
  - Product SKU: `${CATEGORY_CODE}-${random3}-${last3OfProductId}`.
  - Variant SKU: `${productSku}-${first3CharsOfEachOptionValueJoinedByDash}`.
- **Category hierarchy:** Uses PostgreSQL `WITH RECURSIVE` CTEs in two places:
  1. `handleGetProducts`: filters products matching a category *and all its descendants*.
  2. `handleGetProduct`: builds the ordered `categoryTree` breadcrumb from root down to the product's category.
- **Transactional image upload + rollback:** `handleCreateProduct` and `handleUpdateProductImages` track uploaded Cloudinary `public_id`s in memory and delete them on DB failure. Old replaced images are deleted asynchronously after `COMMIT`.
- **Variant syncing & order safety guards:**
  - `handleSyncProductVariants` diffs incoming `product_variant_id`s against DB variants inside a transaction (delete removed, update existing, insert new).
  - Deletion or conversion to single-item is blocked with `409 Conflict` if any affected variant appears in `order_items`.
  - `handleDeleteProduct` similarly blocks deletion with `400` if the product appears in `order_items`.
- **View count tracking:** `handleGetProduct` increments `view_count` via a non-blocking fire-and-forget query (`.catch(() => {})`).

### Pricing & Cart
- Calculated on the frontend in [ProductDisplay.jsx](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/frontend/src/components/user/ProductDisplay.jsx):
  $$\text{finalPrice} = (\text{base\_price} + \text{price\_modifier}) \times \left(1 - \frac{\text{discount\_percent}}{100}\right)$$
- `shippingFee` is currently hardcoded to `0` (Free) in both `CartItemsTotal.jsx` and `ProductDisplay.jsx`.
- Checkout supports both **Cart Checkout** (`CartItemsTotal.jsx`) and **Direct Single-Item Buy Now** (`ProductDisplay.jsx`), reusing the same `OrderModal`.

### Order Lifecycle & Inventory Deduction
```mermaid
stateDiagram-v2
    [*] --> pending : POST /api/orders\n(no stock deduction)
    pending --> paid : PATCH /api/orders/:id
    pending --> shipped : PATCH /api/orders/:id
    paid --> shipped : PATCH /api/orders/:id
    pending --> completed : PATCH /api/orders/:id\n(deduct stock + increment sold_count)
    paid --> completed : PATCH /api/orders/:id\n(deduct stock + increment sold_count)
    shipped --> completed : PATCH /api/orders/:id\n(deduct stock + increment sold_count)
    pending --> cancelled : PATCH /api/orders/:id
```
- **Order placement (`handleCreateOrder`):** Runs inside a DB transaction inserting `orders` and parallel `order_items` (`Promise.all`), then queries back the enriched order items with variant options and SKU.
- **Completion (`handleUpdateOrder`):** Only when transitioning *into* `'completed'` does it atomically decrement `inventory.quantity` using a conditional guard (`WHERE product_variant_id = $2 AND quantity >= $1`), rolling back the transaction if any item has insufficient stock (`rowCount === 0`), and increments `products.sold_count`.

### Admin Analytics
- `dashboardController.handleGetDashboardStats`: Runs 7 parallel SQL queries (`totalRevenue` and `salesTrend` only count orders in `('paid', 'completed')`). Low-stock threshold defaults to `<= 5`.
- `dashboardController.handleGetDashboardCharts`: Uses `generate_series` with `AT TIME ZONE 'Asia/Dhaka'` for a 7-day sales trend, plus order status distribution, top 5 selling products (computed from `order_items` of paid/completed orders), and product counts per category.

---

## Notable Technical Findings & Gaps

1. **Port fallback mismatch:** `backend/index.js` defaults to port `4000`, while `frontend/src/api/api.js`, `frontend/src/App.jsx`, and `backend/src/helper/keepAlive.js` default to `http://localhost:3000`.
2. **Client-trusted order totals & prices:** `handleCreateOrder` persists `total`, `shipping_charge`, and item `price` straight from `req.body` without server-side recalculation or stock reservation at order creation.
3. **Cloudinary orphan cleanup on delete:** `handleDeleteProduct` removes DB rows (cascading to `product_images`), but does not delete the corresponding assets from Cloudinary.
4. **No admin route protection:** All `/api/admin/*` and mutation endpoints are publicly callable until auth is wired up.
5. **Minor frontend bugs/unfinished UI:**
   - `ProductDisplay.jsx`: `oldPrice > newPrice` compares formatted strings (`.toFixed(2)`) lexicographically rather than numbers.
   - `OrderModal.jsx`: clears `formData` synchronously on submit before awaiting mutation success; online payment option is disabled (`COD` only).
   - `CartItemsTotal.jsx`: Promo Code card is UI-only with no handler.
   - `useProductStore.js`: mutates `state.lastAddedProduct` directly inside `set`.
