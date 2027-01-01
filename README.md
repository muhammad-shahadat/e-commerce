# Shopper

Shopper is a modern, mid-scale full-stack e-commerce portfolio project built with React, Express, PostgreSQL, and Node.js. It includes a responsive storefront, guest checkout, and an admin dashboard for products, inventory, orders, categories, and sales analytics.

## Live Demo

- **Website:** [https://shahadat-ecommerce.netlify.app](https://shahadat-ecommerce.netlify.app)
- **Admin login:** Open the live website and choose **Guest Admin**
- **Backend:** Hosted on Render

The guest admin action signs in to a demo admin session. No credentials need to be entered.

## Features

- Dynamic product categories and product variants
- Dynamic options with variant-specific SKU, pricing, and inventory
- Attribute-linked product image switching
- Search, filtering, sorting, pagination, and cache synchronization
- Guest checkout with server-calculated order totals
- Admin dashboard for products, stock, categories, and orders
- PostgreSQL transactions and atomic inventory updates
- Cloudinary product image uploads
- Responsive customer and admin interfaces

## Tech Stack

**Frontend:** React 18, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, Axios, Recharts, Lucide React  
**Backend:** Node.js, Express 5, PostgreSQL, JWT, Cookie Parser, Multer, Cloudinary  
**Hosting:** Netlify and Render

## Local Setup

### Prerequisites

- Node.js 18 or newer
- PostgreSQL
- Git

### Backend

```bash
cd backend
npm install
npm start
```

The backend runs at `http://localhost:4000` by default.

### Database

Create a local PostgreSQL database, then load the schema from [dbSchema_v2.sql](dbSchema_v2.sql):

```bash
psql -d <database-name> -f dbSchema_v2.sql
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` by default.

## Environment Variables

### Backend

- `PORT`
- `NODE_ENV`
- `DATABASE_URL`
- `JWT_SECRET`
- `GUEST_LOGIN_ENABLED`
- `FRONTEND_BASE_URL`
- `BACKEND_HEALTH_URL`
- `CLOUDINARY_URL`
- `CLOUDINARY_FOLDER_NAME`
- `TEST_DATABASE_URL`
- `ADMIN_NAME`
- `ADMIN_USERNAME`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

### Frontend

- `VITE_CUSTOMER_SITE_URL`

Do not commit environment files or secrets.

## Deployment

- Deploy the React application from `frontend/` to **Netlify**.
- Deploy the Express application from `backend/` to **Render**.
- Configure the backend environment variables in Render and the frontend variables in Netlify.
- Set the Netlify API redirects to the Render backend URL.
- Set `GUEST_LOGIN_ENABLED` only in the demo environment where guest admin access is intended.
- Render free instances may take a short time to start after inactivity.

## Author

**Shahadat Hossain**

- GitHub: [https://github.com/muhammad-shahadat](https://github.com/muhammad-shahadat)
- Email: [shahadat6640@gmail.com](mailto:shahadat6640@gmail.com)
