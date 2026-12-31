# AGENTS.md — Project Rules & Context Guide

> Read this file first. Keep changes minimal, scoped to the requested task/phase, and aligned with the locked scope below.

## 1. Locked Project Scope (MVP → Production)
- **Auth:** Admin-only login (HTTP-only JWT cookie). Customers use **Guest Checkout** (no customer accounts/register/DB cart).
- **Payment:** **Cash on Delivery (COD)** only. (Do NOT build bKash/Nagad/SSLCommerz/Card gateways unless explicitly requested.)
- **Product Attributes:** Fully **dynamic attributes** (`option_name` + `option_value`, e.g., `Color`, `Size`, `RAM`, `Storage`, `Weight`). Never hardcode Color/Size as the only options.
- **Product Images:** **Attribute-wise image switching** (e.g., linking images to `option_name='Color', option_value='Red'` so `Red/S`, `Red/M`, `Red/L` share one photo set).

## 2. Key Docs in Root
- `FRS.md` — locked Functional Requirements Specification & readiness tracker
- `TECHNICAL_FLOW.md` — step-by-step technical flow across all modules
- `SCHEMA_PLAN.md` — database schema plan & PostgreSQL rules
- `dbSchema_v2.sql` — canonical MVP v2.0 PostgreSQL schema (10 active tables)
- `API_PLAN.md` — `/api/v1` endpoints, roles, FRs, DB tables, mod sizes & Batch 1–6 build order
- `architecture_report.md` — legacy system overview
- `SECURITY_AUDIT_REPORT.md` — security findings & severities
- `DESIGN.md` — UI design rules
- `FRONTEND_PLAN.md` — frontend batches and build order

## 3. Shared Conventions
- **API Versioning:** Prefix all API endpoints with `/api/v1/...`, **except** `/health` and `/ready` (unversioned).
- **Testing & Postman Workflow:** After implementing a batch (when requested), write automated test files, run them to verify fixes, and keep/update an importable `*.postman_collection.json` file with base URL variables (`{{baseUrl}}`) for manual API checks.
- Put test files in `backend/tests/` and the Postman collection in `backend/postman/`.

## 4. Database Safety (read before running any code or test)
- **Local only for now:** agents work against local PostgreSQL (managed with pgAdmin). Tests use the database `ecommerce_test`.
- **Neon holds old project data. Never connect to it** for dev, tests, scripts or schema changes. The new schema goes to Neon later, only when the user asks, after a backup and a reviewed migration plan.
- If `DATABASE_URL` points to a non-local host, stop and tell the user. Do not print the value.

## 5. Hard Rules (Safety & Workflow)
1. **Never** run database migrations, `DROP TABLE`, or destructive SQL unless the user explicitly asks. Only exception: the guarded test setup may reset the local `ecommerce_test` database.
2. **Never** read, print, or expose secret values from `.env`.
3. **Never** install/upgrade packages or make Git commits/pushes without asking first.
4. **Stay scoped:** When asked to fix a single phase or item, do NOT refactor unrelated files.
5. **End each task cleanly:** Summarize which files changed, what was fixed, and exact manual test steps (API/UI).

## 6. Token-Saving Instructions
- Rely on the root docs above instead of re-scanning the entire repo.
- Read only the files directly needed for the requested phase/item.
- Keep explanations concise and actionable.

## 7. Backend (`backend/`)
### Stack
- Node.js (ESM `"type": "module"`), Express 5, PostgreSQL (`pg.Pool`; Neon in production), Multer (`memoryStorage`), Cloudinary (`upload_stream`), `http-errors`, `slugify`, `morgan`, `cors`, `cookie-parser`, `dotenv`.
- Planned, install only after user approval: `vitest`, `supertest`.

### Conventions
- **API Envelope:** Always use `successResponse(res, { statusCode, message, payload })` and `errorResponse(res, { statusCode, message })` from `backend/src/controllers/responseController.js`.
- **Error Handling:** Forward errors via `next(createHttpError(status, message))`. Never leak raw DB/internal error strings on `500` responses in production.
- **SQL Safety:** Always use parameterized queries (`$1`, `$2`, ...). Never interpolate user input into SQL strings. Validate UUID params before querying.
- **Transactions:** Run queries inside a `pg` transaction **sequentially (`await` in a loop)** — do NOT use `Promise.all` on a single `pg` `Client`. Always `ROLLBACK` on error and `client.release()` in `finally`.
- **Pricing & Orders:** Always compute item prices, discounts, shipping charges, and order totals **on the server** from PostgreSQL. Never trust client-supplied prices or totals.
- **Uploads:** Restrict Cloudinary uploads to `resource_type: 'image'`, validate magic bytes (not just extension/MIME), and enforce auth + rate limits.

### Testing (local PostgreSQL only)
- Put `TEST_DATABASE_URL=postgresql://<user>:<password>@localhost:5432/ecommerce_test` in `backend/.env.test`. The user fills it in; keep the file in `.gitignore`.
- Test setup sets `DATABASE_URL` from `TEST_DATABASE_URL` **before** the DB pool is imported.
- **Guard:** abort unless the host is `localhost` or `127.0.0.1` AND the database name is exactly `ecommerce_test`. Never fall back to `.env`.
- Run the guard before any reset, truncate or seed.
- Load `dbSchema_v2.sql` (repo root) into `ecommerce_test` only.
- The pool must not force SSL for localhost.
- Mock Cloudinary in tests.

## 8. Frontend (`frontend/`)
### Stack
- React 18, Vite 6, React Router DOM v7, Tailwind CSS v4, TanStack Query v5 (server state), Zustand v5 (client state), Axios (`withCredentials: true`), Recharts, `react-hot-toast`, Lucide React.
- Planned, install only after user approval:
  - `shadcn/ui`, `react-hook-form` (+ `zod` / `@hookform/resolvers`)
  - `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`

### Conventions
- **State:** Put all API calls in `frontend/src/hooks/` using TanStack Query and the shared Axios client `frontend/src/api/api.js`. Keep Zustand strictly for client-only state (`useCartStore`, `useUIStore`, `useProductStore`).
- Follow `DESIGN.md` for all UI and `FRONTEND_PLAN.md` for the build order.

### Testing
- Frontend tests mock API calls. They never call a live backend or database.
