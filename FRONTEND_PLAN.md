# Frontend Implementation Plan

## Purpose

This plan upgrades the existing React/Vite frontend to match `DESIGN.md` and the backend `/api/v1` contract without changing implementation code. Work proceeds in small batches:

1. Fix API integration and data contracts.
2. Add required auth, settings, tracking, and guest-checkout behavior.
3. Redesign pages and components in isolated batches.
4. Finish with responsive, accessibility, and end-to-end verification.

Locked scope: admin-only authentication, public guest checkout, COD only, dynamic product attributes, attribute-wise images, and server-calculated order totals.

## Source of Truth

- Visual specification: `DESIGN.md`
- API contract: `API_PLAN.md`
- Backend mount and middleware: `backend/src/app.js`
- Backend route modules:
  - `backend/src/routes/authRoute.js`
  - `backend/src/routes/categoryRoute.js`
  - `backend/src/routes/productRoute.js`
  - `backend/src/routes/orderRoute.js`
  - `backend/src/routes/dashboardRoute.js`
  - `backend/src/routes/inventoryRoute.js`
  - `backend/src/routes/settingsRoute.js`
- Existing frontend entry: `frontend/src/App.jsx`
- Existing frontend API client: `frontend/src/api/api.js`
- Existing data hooks: `frontend/src/hooks/`

## Batch 0 — Shared Integration Foundation

### Scope

- Update every frontend API call from legacy `/api/...` URLs to `/api/v1/...`.
- Keep `withCredentials: true` and do not move the JWT into JavaScript storage.
- Standardize hook extraction from `res.data.payload`.
- Add shared handling for `401`, `403`, `409`, `422/400`, `429`, and `5xx` responses.
- Centralize loading, empty, error, retry, and mutation-disabled states.
- Confirm that only the public storefront and `/admin/login` remain accessible without auth.
- Add TanStack Query invalidation conventions for products, categories, orders, dashboard, and settings.

### Shared components

- Add a button loading state that shows a spinner inside the clicked button and disables it while loading.
- Add product grid, product detail, and table skeleton loaders instead of full-page spinners.
- Add a thin top page progress bar that preserves the current page until navigation data is ready.

### Required URL updates

| Area | Existing hook call | Correct endpoint |
| --- | --- | --- |
| Categories | `/api/categories` | `/api/v1/categories` |
| Products | `/api/products` | `/api/v1/products` |
| Related products | `/api/products/related/:categoryId` | `/api/v1/products/related/:categoryId` |
| Product detail | `/api/products/:slug` | `/api/v1/products/:slug` |
| Admin product mutations | `/api/products/...` | `/api/v1/products/...` |
| Orders | `/api/orders` | `/api/v1/orders` |
| Dashboard | `/api/admin/dashboard/...` | `/api/v1/admin/dashboard/...` |
| Low stock | `/api/admin/inventory/low-stock` | `/api/v1/admin/inventory/low-stock` |
| Auth | none | `/api/v1/auth/login`, `/api/v1/auth/me`, `/api/v1/auth/logout` |
| Settings | none | `/api/v1/settings`, `/api/v1/admin/settings` |
| Tracking | none | `/api/v1/orders/track` |

### Acceptance

- No legacy `/api/...` product, category, order, dashboard, inventory, auth, or settings call remains.
- One shared Axios instance owns all API calls.
- A backend success always exposes the existing `{ success, message, payload }` envelope.
- No frontend code trusts or persists prices, totals, or shipping amounts.

## Batch 1 — Admin Authentication and Route Guard

### Scope

- Replace the current shared `/login` registration-style page with an admin login page.
- Add TanStack auth state backed by `GET /api/v1/auth/me`.
- On login, submit `{ identifier, password }` to `POST /api/v1/auth/login`.
- Protect all `/admin/*` routes except the login route.
- Add logout using `POST /api/v1/auth/logout`.
- Keep the HTTP-only JWT cookie browser-managed.

### Design

- Login card on a soft-gray surface.
- Poppins typography, 44px minimum controls, password visibility control, clear loading/disabled/error states.
- Remove name, terms, account creation, and customer-registration UI.

### Acceptance

- No customer account concept remains.
- Refreshing `/admin/*` restores the admin session through `/auth/me`.
- Logout clears the session and redirects to `/admin/login`.
- Direct unauthenticated access to admin routes is blocked.

## Batch 2 — Store Settings and Shared Store Header/Footer

### Scope

- Add a settings query hook for `GET /api/v1/settings`.
- Use store name, currency code/symbol, contact details, shipping fees, free-shipping threshold, and low-stock threshold where exposed.
- Update shared header, footer, cart summary, and checkout copy to use settings instead of hardcoded values.
- Replace display placeholder assets with resilient image fallbacks.

### Acceptance

- Currency and store identity come from settings.
- COD is the only payment option shown.
- Shipping totals are presented only after server-side order creation or from settings, never guessed as the order total.

## Batch 3 — Public Shell and Home

### Pages/components

- `frontend/src/pages/user/Home.jsx`
- `frontend/src/components/user/Header.jsx`
- `frontend/src/components/user/Footer.jsx`
- `frontend/src/components/user/Hero.jsx`
- `frontend/src/components/user/Popular.jsx`
- `frontend/src/components/user/NewCollection.jsx`
- `frontend/src/components/user/Offer.jsx`
- `frontend/src/components/user/NewsLetter.jsx`
- `frontend/src/layouts/UserLayout.jsx`

### Work

- Redesign fixed/compact responsive header and mobile search row.
- Wire categories and search navigation to `/shop`.
- Replace static/asset-only home collections with live public product queries.
- Apply the DESIGN.md white/gray/blue/coral palette and Poppins hierarchy.
- Keep newsletter copy decorative only unless a real API endpoint is later added; do not invent customer data storage.

### Acceptance

- Home has responsive product sections, working search, category navigation, loading, and empty states.
- Header and footer work across desktop and mobile.
- No customer registration or account UI remains.

## Batch 4 — Shop Catalog

### Page/component

- `frontend/src/pages/user/Shop.jsx`
- `frontend/src/components/user/Item.jsx`

### Work

- Fix catalog query parameters and pagination payloads.
- Add category, `search`, `sort`, price range, `inStock`, and bounded page controls using the API-supported fields.
- Update sort choices to `new`, `popular`, `bestseller`, `price_asc`, and `price_desc` only if they exist in the final backend query.
- Convert desktop filters to an accessible drawer/accordion on mobile.
- Build 2-column mobile and 3-4-column desktop product grids with 3:4 image cards.

### Acceptance

- Search/filter/page state is reflected in the URL and TanStack Query key.
- Pagination follows `data.pagination`.
- Products render server-provided image, price, discount, and stock data consistently.

## Batch 5 — Product Detail and Attribute-Wise Images

### Page/components

- `frontend/src/pages/user/Product.jsx`
- `frontend/src/components/user/ProductDisplay.jsx`
- `frontend/src/components/user/Breadcrumbs/Breadcrumbs.jsx`
- `frontend/src/components/user/DescriptionBox/DescriptionBox.jsx`
- `frontend/src/components/user/RelatedProducts.jsx`

### Work

- Consume `{ product, images, variants, categoryTree }`.
- Add dynamic option groups by `option_name`; never hardcode only Color or Size.
- Select the matching variant and its available stock.
- Switch image sets by `option_name`/`option_value` and preserve `sort_order` and `is_main`.
- Recalculate display price locally only for preview; server recalculates checkout prices.
- Preserve add-to-cart and buy-now flows but require an existing in-stock variant.
- Redesign gallery, variant controls, descriptions, stock feedback, and related products.

### Acceptance

- A variant with no stock cannot be added or bought.
- Switching an attribute updates the matching image set and selected variant where applicable.
- Single-product and variant-product layouts both work.
- Attribute labels come from API data, not hardcoded frontend names.

## Batch 6 — Cart and Guest Checkout

### Page/components

- `frontend/src/pages/user/Cart.jsx`
- `frontend/src/components/user/CartItemsProduct/CartItemsProduct.jsx`
- `frontend/src/components/user/CartItemsTotal/CartItemsTotal.jsx`
- `frontend/src/components/user/OrderModal.jsx`

### Work

- Redesign empty cart, line items, quantity controls, totals card, and checkout modal.
- Remove `price`, `total`, and `shipping_charge` from checkout request item/total fields.
- Send only customer/shipping fields accepted by the order backend plus:
  - `items: [{ product_id, product_variant_id, quantity }]`
- Restrict payment UI and payload to `COD`.
- Fetch and display settings-based shipping/currency information; never present a client-calculated final total as authoritative.
- Preserve cart variants and block duplicate or out-of-stock quantities.

### Acceptance

- Guest checkout has no account/login requirement.
- Product variant quantities cannot exceed returned stock.
- Order success receives and displays server `order_number` and `tracking_token`.
- Cart clears only after a successful order response.

## Batch 7 — Order Success and Guest Tracking

### Pages/components

- `frontend/src/pages/user/OrderSuccess.jsx`
- New order tracking route and page/component, if not already present

### Work

- Redesign order confirmation around server order number, status, items, total, and tracking token.
- Add public tracking search by token or order number plus phone.
- Display only public status/shipping/courier/item snapshot fields.
- Never render admin notes or expose unrelated order data.

### Acceptance

- Success and tracking pages work after browser refresh using route state or tracking token.
- Invalid tracking input has a clear public error state.
- COD and shipping status copy remain accurate.

## Batch 8 — Admin Shell and Dashboard

### Pages/components

- `frontend/src/pages/admin/Dashboard.jsx`
- `frontend/src/layouts/AdminLayout.jsx`
- `frontend/src/components/admin/Header.jsx`
- `frontend/src/components/admin/Sidebar.jsx`

### Work

- Add or refine `/admin/login`, dashboard, orders, products, categories, and future settings navigation.
- Redesign the authenticated shell for desktop and mobile.
- Use dashboard stat payload keys:
  - `totalRevenue`
  - `totalOrders`
  - `totalProducts`
  - `totalCategories`
  - `pendingOrders`
- Update chart payload consumers for `salesTrend`, `ordersByStatus`, `topProducts`, and the final backend chart shape.
- Add low-stock widget from `/api/v1/admin/inventory/low-stock`.

### Acceptance

- Tables collapse into cards/drawers on mobile.
- Sidebar, header, auth state, and page navigation are consistent.
- Dashboard numbers and charts use API payload values.

## Batch 9 — Admin Product List

### Page

- `frontend/src/pages/admin/ProductList.jsx`

### Work

- Switch to `GET /api/v1/admin/products` for both active and inactive/draft products.
- Keep public `GET /api/v1/products` only in storefront hooks.
- Add search, category, active-status, pagination, stock, and sort controls.
- Redesign table rows with image, status, category, price, stock, view/sold data, and actions.
- Use confirmation and mutation feedback for delete.

### Acceptance

- Admin list can distinguish active, inactive, and draft products.
- Delete/blocked-FK failures are shown as actionable messages.
- Pagination and filters work from URL state.

## Batch 10 — Admin Add/Edit Products

### Pages/components

- `frontend/src/pages/admin/AddProduct.jsx`
- `frontend/src/pages/admin/ProductEditPage.jsx`
- `frontend/src/components/admin/addProduct/*`
- `frontend/src/components/admin/ProductBasicInfoForm.jsx`
- `frontend/src/components/admin/ProductImagesForm.jsx`
- `frontend/src/components/admin/ProductVariantsForm.jsx`
- `frontend/src/components/admin/InventoryForm.jsx`

### Work

- Split the add page into clear Basic Info, Variants/Inventory, and Images steps.
- Send dynamic `option_name`/`option_value` pairs rather than fixed fields.
- Support main image and sub-images, image sort order, and image attribute linking.
- Preserve one main image invariant in UI.
- For edit flows, use PATCH basic-info, images, variants, and inventory endpoints.
- Remove or clearly scope the refactor-only page from normal navigation.

### Acceptance

- Dynamic attribute names and values can be entered and edited.
- Image linkage matches `option_name` and `option_value`.
- Duplicate attribute names/variant values surface clear conflict errors.
- Inventory updates accept only non-negative integers.

## Batch 11 — Admin Categories

### Page

- `frontend/src/pages/admin/CreateCategory.jsx`

### Work

- Add list, create, update, and delete flows for `/api/v1/categories`.
- Support parent-category and subcategory selection.
- Validate name and code limits, UUID parent IDs, self-parent prevention, duplicate conflicts, and referenced-record delete conflicts.
- Redesign with a list/editor layout or modal and a mobile-friendly stacked form.

### Acceptance

- Category hierarchy is readable and can be created/edited.
- Delete blocked by subcategories/products produces a clear 409 message.
- Category cache invalidates after every mutation.

## Batch 12 — Admin Orders

### Page/components

- `frontend/src/pages/admin/Orders.jsx`
- `frontend/src/components/admin/orders/*`
- `frontend/src/components/admin/InvoicePrint.jsx`
- `frontend/src/components/admin/orders/OrderDetailModal.jsx`

### Work

- Integrate paginated order list with status/search filtering and server search fields.
- Support order detail fields including order number, snapshots, subtotal, shipping, stock-restored flag, admin note, courier name, and tracking ID.
- Update status with the allowed transition rules enforced by the backend.
- Add admin note and courier fields to the mutation payload.
- Add print-ready invoice styling.

### Acceptance

- Invalid status transitions show the backend message instead of an optimistic success.
- Cancel/restock/cancel flags and completed/sold-count behavior are reflected after refresh.
- Mobile order table becomes cards or a drawer.
- Invoice print contains no PII beyond the order's normal display fields.

## Batch 13 — Admin Settings

### Scope

- Add an admin settings route and page because no complete settings UI currently exists.
- GET public settings and PATCH `/api/v1/admin/settings`.
- Allow store name, currency, shipping fees, free-shipping threshold, low-stock threshold, email, and phone.
- Include save, reset, loading, validation, and conflict/error feedback.

### Acceptance

- Non-negative numeric settings and integer stock threshold are enforced.
- Public header, footer, checkout, dashboard low-stock defaults, and admin settings use the same data.
- Settings cache is invalidated after updates.

## Batch 14 — Responsive and Accessibility Pass

### Scope

- Audit every public/admin page at mobile, tablet, and desktop widths.
- Apply 16px mobile gutters and 44px minimum touch targets.
- Standardize 12-16px card radii, 10-12px button radii, restrained shadows, and focus rings.
- Use semantic headings, labels, table captions, dialogs, keyboard navigation, icon labels, alt text, loading text, and reduced-motion behavior.
- Add route-level scroll reset and consistent toaster placement.

### Acceptance

- No horizontal overflow at 320px width.
- Dialogs close by keyboard, trap focus, and expose accessible names.
- Forms communicate invalid and loading states accessibly.
- Core storefront and admin actions remain usable without hover.

## Batch 15 — End-to-End Verification

### API flows

1. Admin login → `/auth/me` → protected dashboard.
2. Settings read/update.
3. Category create/update/delete.
4. Product create/edit variants/images/inventory.
5. Public catalog/detail/related.
6. Guest cart and COD order creation.
7. Order detail, tracking, status update, cancel/restock, complete.
8. Logout and protected-route rejection.

### UI flows

1. Mobile storefront browse/search/filter/cart/checkout/tracking.
2. Desktop storefront browse/filter/product options/cart/checkout.
3. Admin login/dashboard/orders/products/categories/settings.
4. Add/edit/delete product and category flows.
5. Print invoice.

### Final acceptance

- Every route starts with `/api/v1`, except `/health` and `/ready`.
- Guest and COD behavior is preserved.
- Dynamic options and attribute-wise images work in all forms and storefront views.
- Server order totals are authoritative; no frontend-supplied price or shipping total is sent.
- No customer account, Card, bKash, Nagad, SSLCommerz, or registration behavior is added.
