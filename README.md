# 🛒 Shopper – Modern Mid-Scale E-Commerce Platform (MVP)

Shopper is a single-store e-commerce application built with the **PERN** stack (PostgreSQL, Express, React, Node.js). The monorepo includes a responsive storefront, guest checkout, and an admin workspace for managing products, dynamic variants, inventory, categories, orders, and store settings.

The MVP uses admin-only authentication, Cash on Delivery (COD), guest checkout, dynamic product attributes, and attribute-wise product images.

---

## 🌐 Live Demo

- **Frontend:** [https://shahadat-ecommerce.netlify.app](https://shahadat-ecommerce.netlify.app)
- **Backend:** [https://e-commerce-server-ma9a.onrender.com](https://e-commerce-server-ma9a.onrender.com)
- **Admin demo:** Open the live website and choose **Guest Admin**.

> **Note:** The demo admin login is available only when enabled for the deployment. The backend may take 30–60 seconds to wake after a period of inactivity.

---

## 📸 Screenshots

### 🖥️ Customer Storefront & Shopping Cart

<table>
  <tr>
    <td><b>Home Storefront</b></td>
    <td><b>Shopping Cart Experience</b></td>
  </tr>
  <tr>
    <td><img src="./screenshots/storefront.jpg" alt="Storefront" width="100%"/></td>
    <td><img src="./screenshots/shopping-cart.jpg" alt="Shopping Cart" width="100%"/></td>
  </tr>
</table>

### 📊 Admin Dashboard & Product Variants

<table>
  <tr>
    <td><b>Analytics & Workspace Dashboard</b></td>
    <td><b>Dynamic Variants & Inventory</b></td>
  </tr>
  <tr>
    <td><img src="./screenshots/admin-dashboard.jpg" alt="Admin Dashboard" width="100%"/></td>
    <td><img src="./screenshots/product-variants.jpg" alt="Product Variants" width="100%"/></td>
  </tr>
</table>

### 📱 Responsive Mobile View

<p align="center">
  <img src="./screenshots/mobile-layout.jpg" alt="Mobile Layout" width="320px"/>
</p>

---

## ✨ Key Features

### 🛍️ Storefront & Product Administration

- **Hierarchical categories:** Parent-child categories for nested catalog navigation.
- **Dynamic product attributes:** Variants support arbitrary option names and values such as Color, Size, RAM, or Storage.
- **Attribute-wise image switching:** Product images can be associated with an option pair, such as `Color: Red`.
- **Inventory management:** Stock is tracked per product variant.
- **Search and discovery:** Product search, category filtering, sorting, and pagination.
- **Guest checkout:** Customers can place orders without creating an account.
- **Admin workspace:** Manage catalog, categories, orders, inventory, and store settings.
- **Responsive design:** Customer and admin interfaces adapt to desktop, tablet, and mobile.
- **Client state and server caching:** Zustand manages client-side state; TanStack Query manages and refreshes server data.

### 🔐 Account & Order Rules

- Admin access uses an HTTP-only JWT cookie.
- Customers do not need accounts; there are no customer accounts or server-side carts in the MVP.
- Cash on Delivery is the only supported payment method.
- Order prices, discounts, shipping charges, and totals are calculated by the server.

---

## ⚙️ Technical Highlights

### 1. Database Transactions

Order creation and related inventory changes use PostgreSQL transactions. If checkout fails partway through, the transaction is rolled back so partial order or stock changes are not committed.

### 2. Stock Validation

Inventory updates validate available quantity in the database as part of the update, helping prevent overselling when orders are placed concurrently.

### 3. Historical Order Data

Order items store product and variant details as snapshots. Historical order records can remain meaningful even if a product is later edited.

### 4. Product Image Management

Product image uploads use Cloudinary. Image records support general product gallery images as well as images linked to a dynamic option name and value.

### 5. Product and Variant Management

Products can have one or more variants, with variant-specific SKU, price modifier, options, and inventory. Database constraints protect order history and enforce relational consistency.

### 6. URL-Based Product Discovery

Search, sorting, category filtering, and pagination can be reflected in the URL so filtered storefront pages can be refreshed or shared.

### 7. Cache Synchronization

TanStack Query refreshes affected storefront and admin data after relevant mutations, keeping product and inventory views current.

---

## 🧠 Challenges & Learnings

### ⚡ Managing Server State

TanStack Query provides a consistent way to fetch and mutate server data, and to invalidate affected product, inventory, and dashboard queries after changes.

### 🔗 Building Nested Category Experiences

Categories use a self-referencing parent-child relationship. The storefront and admin UI use this hierarchy for nested navigation and category selection.

### 🛡️ Maintaining Order and Inventory Consistency

PostgreSQL constraints and transactions help keep orders, product variants, and inventory consistent through checkout and order management.

### 📁 Working Across a Full-Stack Monorepo

The frontend and backend are maintained together while using separate local development servers and environment configuration.

---

## 🛠️ Tech Stack

### Frontend

- **React 18** with **Vite**
- **Tailwind CSS**
- **TanStack Query** for server-state caching
- **Zustand** for client-side state
- **React Router**
- **Axios**
- **Recharts**, **Lucide React**, **React Hot Toast**, and **Swiper**

### Backend

- **Node.js** with **Express 5** and ES modules
- **PostgreSQL** with the `pg` connection pool
- **JWT** and HTTP-only cookies for admin sessions
- **Multer** and **Cloudinary** for image uploads
- **http-errors**, **express-validator**, **Helmet**, and **Morgan**

### Hosting

- **Frontend:** Netlify
- **Backend:** Render

---

## 🗄️ Database Schema (PostgreSQL ER Diagram)

The canonical fresh-database schema is [`dbSchema_v2.sql`](dbSchema_v2.sql). It contains 10 active MVP tables. Guest checkout means orders have no customer-user or saved-address foreign keys; the order stores contact and shipping-address snapshots directly.

```mermaid
erDiagram
    USERS {
        UUID id PK
        VARCHAR name
        VARCHAR username UK
        VARCHAR email UK
        VARCHAR hash_password
        VARCHAR role
        BOOLEAN is_banned
        TIMESTAMPTZ last_login_at
    }

    STORE_SETTINGS {
        INTEGER id PK
        VARCHAR store_name
        VARCHAR currency_code
        VARCHAR currency_symbol
        NUMERIC shipping_inside_dhaka
        NUMERIC shipping_outside_dhaka
        NUMERIC free_shipping_threshold
        INTEGER low_stock_threshold
    }

    CATEGORIES {
        UUID id PK
        VARCHAR name
        VARCHAR slug UK
        VARCHAR category_code UK
        UUID parent_id FK
    }

    PRODUCTS {
        UUID id PK
        VARCHAR title
        VARCHAR slug UK
        NUMERIC base_price
        NUMERIC discount_percent
        VARCHAR sku UK
        UUID category_id FK
        BOOLEAN is_active
    }

    PRODUCT_VARIANTS {
        UUID id PK
        UUID product_id FK
        NUMERIC price_modifier
        VARCHAR sku UK
        BOOLEAN is_default
    }

    VARIANT_OPTIONS {
        UUID id PK
        UUID product_variant_id FK
        VARCHAR option_name
        VARCHAR option_value
    }

    INVENTORY {
        UUID product_variant_id PK, FK
        INTEGER quantity
    }

    PRODUCT_IMAGES {
        UUID id PK
        UUID product_id FK
        UUID product_variant_id FK
        VARCHAR option_name
        VARCHAR option_value
        TEXT image_url
        VARCHAR public_id
        BOOLEAN is_main
        INTEGER sort_order
    }

    ORDERS {
        UUID id PK
        VARCHAR order_number UK
        UUID tracking_token UK
        VARCHAR customer_name
        VARCHAR customer_email
        VARCHAR customer_phone
        VARCHAR shipping_address_line1
        VARCHAR shipping_city
        VARCHAR status
        VARCHAR payment_method
        NUMERIC subtotal
        NUMERIC shipping_charge
        NUMERIC total
    }

    ORDER_ITEMS {
        UUID id PK
        UUID order_id FK
        UUID product_id FK
        UUID product_variant_id FK
        VARCHAR product_title_snapshot
        VARCHAR variant_label_snapshot
        VARCHAR sku_snapshot
        NUMERIC price
        INTEGER quantity
    }

    CATEGORIES o|--o{ CATEGORIES : parent_child
    CATEGORIES o|--o{ PRODUCTS : categorizes
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has
    PRODUCT_VARIANTS ||--o{ VARIANT_OPTIONS : has
    PRODUCT_VARIANTS ||--o| INVENTORY : stock
    PRODUCTS ||--o{ PRODUCT_IMAGES : gallery
    PRODUCT_VARIANTS o|--o{ PRODUCT_IMAGES : optional_variant_link
    ORDERS ||--o{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : ordered_product
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : ordered_variant
```

`USERS` contains admin accounts only and has no relationship to guest orders. `STORE_SETTINGS` is a singleton configuration row. `PRODUCT_IMAGES.option_name` and `option_value` form an optional attribute link and are not foreign keys.

---

## 📁 Project Structure

```text
├── backend/
│   ├── config/                 # PostgreSQL connection
│   ├── scripts/                # Local admin setup
│   ├── src/
│   │   ├── controllers/        # API and business logic
│   │   ├── middleware/         # Authentication, validation, and uploads
│   │   ├── routes/             # Versioned API routes
│   │   └── app.js              # Express application
│   └── postman/                # Importable API collection
├── frontend/
│   └── src/
│       ├── components/         # Reusable UI modules
│       ├── hooks/              # Server-state queries and mutations
│       ├── stores/             # Client-side state
│       └── App.jsx             # App and route setup
├── screenshots/
├── dbSchema_v2.sql             # Canonical PostgreSQL MVP schema
└── README.md
```

---

## 🚀 Installation & Local Setup

### 📋 Prerequisites

- **Node.js:** v18 or newer
- **PostgreSQL:** local instance
- **Git**
- **Cloudinary account:** required for product image uploads

> Use a local PostgreSQL database for development. Do not point development or tests at the legacy Neon database.

### 1. Clone the repository

```bash
git clone https://github.com/muhammad-shahadat/e-commerce.git
cd e-commerce
```

### 2. Create a local database and load the schema

Create a new local development database, then load the canonical schema from the repository root:

```bash
createdb shopper_local
psql -d shopper_local -f dbSchema_v2.sql
```

These commands are for a **fresh local database**. Do not run the schema against an existing database containing data.

### 3. Configure and start the backend

```bash
cd backend
npm install
```

Create `backend/.env` with the configuration below. Use your local PostgreSQL credentials and Cloudinary URL; do not commit this file.

```env
PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/shopper_local
JWT_SECRET=replace-with-a-long-random-secret
FRONTEND_BASE_URL=http://localhost:5173
BACKEND_HEALTH_URL=http://localhost:4000/health
CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
CLOUDINARY_FOLDER_NAME=ecommerce-assets
GUEST_LOGIN_ENABLED=false
```

Create the initial admin using the local-only interactive script:

```bash
node scripts/create-admin.js
```

Start the backend:

```bash
npm start
```

The API runs at `http://localhost:4000`. Health and database readiness checks are available at `/health` and `/ready`.

### 4. Configure and start the frontend

In a second terminal, from the repository root:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_CUSTOMER_SITE_URL=http://localhost:5173
```

Start the Vite development server:

```bash
npm run dev
```

The frontend runs at `http://localhost:5173`.

---

## 📬 Postman API Collection

Import [`backend/postman/Ecommerce.postman_collection.json`](backend/postman/Ecommerce.postman_collection.json) into Postman. Set its `baseUrl` variable to:

```text
http://localhost:4000
```

The collection includes health/readiness checks, admin authentication, and versioned API requests under `/api/v1`. Use locally configured admin credentials for login requests.

---

## 🛠️ Troubleshooting

- **Database connection fails:** Confirm PostgreSQL is running, the database exists locally, and `DATABASE_URL` points to the local development database.
- **Admin login fails:** Confirm that the schema is loaded and an admin was created with `node scripts/create-admin.js`.
- **Image upload fails:** Confirm that the backend has a valid `CLOUDINARY_URL` and that the Cloudinary account is reachable.
- **CORS errors:** Confirm `FRONTEND_BASE_URL` matches the frontend origin, usually `http://localhost:5173`.
- **Demo server is slow:** The Render service may need 30–60 seconds to wake after inactivity.

---

## 👨‍💻 Author

### Shahadat Hossain

- **GitHub:** [https://github.com/muhammad-shahadat](https://github.com/muhammad-shahadat)
- **Email:** [shahadat6640@gmail.com](mailto:shahadat6640@gmail.com)

---
