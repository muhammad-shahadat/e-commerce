# TECHNICAL FLOW — Production E-Commerce MVP

> **Source Document:** [FRS.md](file:///c:/Users/Shahadat%20Hossain/Desktop/old_E-commerce/FRS.md)  
> **Purpose:** Shows the high-level, step-by-step **technical flow** of how every core feature moves through the system (User/Admin Action → Client → Server Logic → Database / Storage → Result).  
> **Note:** Detailed Database Schema, API Contracts, and Frontend Component specs should be designed in separate focused plans derived from this flow.

---

## 1. Overall System Flow

```mermaid
flowchart LR
    U["Customer / Admin"] --> FE["Frontend App\n(UI & Local State)"]
    FE --> GW["Security Gate\n(CORS, Headers, Rate Limit, Auth)"]
    GW --> BL["Business Logic\n(Validation, Pricing, Stock Rules)"]
    BL --> DB["PostgreSQL\n(Persistent Data & Transactions)"]
    BL --> ST["Cloudinary\n(Product Images)"]
    DB --> RES["Standard Response"]
    ST --> RES
    RES --> FE
```

---

## 2. Module 1 — Admin Authentication & Access Control (`FR-1` to `FR-4`)

### 2.1 Admin Login Flow
1. Admin opens the Login screen and enters email/username and password.
2. Client sends credentials to the server.
3. Server looks up the admin account and verifies the password hash.
4. **If invalid:** Server rejects the request with an unauthorized error (without revealing whether email or password was wrong).
5. **If valid:** Server creates a signed session token and stores it in a secure, HTTP-only cookie.
6. Client redirects the admin into the Admin Panel.

### 2.2 Protected Admin Access Flow
1. Whenever an admin opens any Admin Panel page (or reloads the browser), the client checks the active session with the server.
2. Every protected server action verifies:
   - Is the session valid?
   - Does the account belong to an active (non-banned) `admin`?
3. **If missing/invalid:** Server blocks access; client redirects back to the Login screen.
4. **If valid:** Action proceeds normally.

### 2.3 Admin Logout Flow
1. Admin clicks Logout.
2. Server clears the session cookie.
3. Client clears cached admin state and redirects to Login.

---

## 3. Module 2 — Category Management (`FR-6` to `FR-11`)

### 3.1 Read Category Tree
1. Client requests categories (storefront menu or admin selector).
2. Server fetches all categories and preserves parent → child hierarchy.
3. Client renders navigation menus, shop filters, and breadcrumbs.

### 3.2 Create / Edit Category (Admin)
1. Admin submits category name, optional code, and optional parent category.
2. Server verifies admin access, validates inputs, checks parent existence, and generates a unique slug/code.
3. Server saves the record (rejecting duplicates cleanly).
4. Client refreshes the cached category list.

### 3.3 Delete Category (Admin)
1. Admin confirms deletion in a modal dialog.
2. Server checks whether any child categories or products depend on this category.
3. **If dependencies exist:** Server blocks deletion with a clear reason.
4. **If safe:** Server deletes the category and client refreshes the list.

---

## 4. Module 3 & 4 — Products, Dynamic Attributes & Attribute-Wise Images (`FR-12` to `FR-27`)

### 4.1 Create Product Flow (Admin)
```mermaid
flowchart TD
    A["Admin fills Basic Info,\nDynamic Attributes, Variants & Stock"] --> B["Admin tags Images:\nGeneral OR Attribute Value (e.g. Color: Red)"]
    B --> C["Security Check:\nAdmin Auth + File Signature Validation"]
    C --> D["Upload Images to Cloud Storage\n(Track uploaded IDs)"]
    D --> E["Single DB Transaction:\nSave Product → Variants → Options → Stock → Images"]
    E -->|"Success"| F["Commit & Return Created Product"]
    E -->|"Failure"| G["Rollback DB & Delete Uploaded Images"]
```

### 4.2 Update Product (Basic Info / Variants / Stock / Images)
1. **Basic Info:** Only changed fields are validated and updated; active/draft toggle controls storefront visibility.
2. **Dynamic Variants:** Admin can add/remove any custom attribute (`Color`, `Size`, `RAM`, `Storage`, `Weight`). Removing a variant that already appears in past orders is blocked to preserve order history.
3. **Stock Update:** Server verifies the quantity is a valid non-negative integer and updates that variant's stock directly.
4. **Images:** New images are validated and uploaded first; DB links are updated inside a transaction; replaced/removed old images are cleaned up from cloud storage after commit.

### 4.3 Delete Product Flow (Admin)
1. Admin confirms deletion.
2. Server checks whether the product exists in any historical order.
3. **If used in orders:** Deletion is blocked (admin should mark the product inactive instead).
4. **If unused:** Server deletes the product and its dependent records inside a transaction, then removes its cloud storage images.

---

## 5. Module 5 — Storefront Browsing, Dynamic Selection & Image Switching (`FR-28` to `FR-35`)

### 5.1 Browse, Search & Filter
1. Customer navigates to Homepage or Shop (showing skeleton loading & top progress bar while data fetches).
2. Typing in search is **debounced** before triggering a request.
3. Server filters only **active** products matching search terms, recursive category tree, price range, and stock availability, with bounded pagination.
4. Client updates the product grid without flickering the previous layout.

### 5.2 Product Detail & Attribute-Wise Image Switching
1. Customer opens a product page.
2. Server increments the view count asynchronously (non-blocking) and returns product info, breadcrumb tree, all variants with dynamic options, stock levels, and images with their attribute tags.
3. Client groups attributes into separate selector rows (e.g., `Color` row, `Size` row).
4. **When the customer selects an attribute value (e.g., `Color: Red`):**
   - Client checks if images are tagged with that attribute value.
   - **If yes:** Gallery switches immediately to those tagged images.
   - **If no:** Gallery falls back to general product images.
5. Client resolves the exact matching variant for the selected combination and updates price, discount, SKU, and stock button state (`Add to Cart` / `Buy Now` / `Out of Stock`).

---

## 6. Module 6 & 7 — Guest Cart & COD Checkout (`FR-37` to `FR-50`)

### 6.1 Guest Cart Flow (Client-Side)
1. Customer adds a specific product variant to cart.
2. Cart state persists in browser storage, uniquely keyed by product + variant.
3. Quantity cannot exceed the variant's available stock.
4. Shipping fee and currency display come from public store settings.

### 6.2 Guest Checkout & Order Placement Flow
```mermaid
flowchart TD
    A["Customer fills Shipping Info\n(Payment: COD only)"] --> B["Send ONLY product/variant IDs,\nquantities & shipping details"]
    B --> C["Server ignores any client price/total"]
    C --> D["Validate fields, unique variants,\npositive integer qty & COD rule"]
    D --> E["Start DB Transaction & Lock Variant/Stock Rows"]
    E --> F{"All items active &\nin stock?"}
    F -->|"No"| G["Rollback & return clear error\n(keep customer form filled)"]
    F -->|"Yes"| H["Compute Prices, Discounts,\nShipping Fee & Grand Total on Server"]
    H --> I["Reserve/Deduct Stock,\nSave Order + Tracking Token + Order Items"]
    I --> J["Commit Transaction & Return Summary"]
    J --> K["Clear Cart, Reset Form &\nShow Order Success Screen"]
```

---

## 7. Module 8 — Order Lifecycle & Inventory Consistency (`FR-52` to `FR-60`)

### 7.1 Order Status Transition Flow
```mermaid
stateDiagram-v2
    [*] --> pending : Guest Order Placed\n(stock reserved/deducted)
    pending --> paid : Admin Updates
    pending --> shipped : Admin Updates
    pending --> cancelled : Admin Cancels\n(stock restored once)
    paid --> shipped : Admin Updates
    paid --> completed : Admin Completes\n(sold count updated)
    paid --> cancelled : Admin Cancels\n(stock restored once)
    shipped --> completed : Admin Completes\n(sold count updated)
    shipped --> cancelled : Admin Cancels\n(stock restored once)
```

### 7.2 Concurrency Safety Flow
1. Inside a transaction, server **locks the order row** before checking its current status.
2. Server validates that the requested status change is an allowed transition.
3. **Double-click / parallel request protection:** Because the row is locked, a second simultaneous request waits and sees the updated status, preventing double stock deduction, double restock, or double sales counting.
4. Admin can also attach internal notes and courier tracking info during fulfillment.

### 7.3 Guest Order Tracking Flow
1. Customer enters their order reference + phone number (or opens their unique tracking link).
2. Server verifies the match and returns **non-sensitive** status & shipping progress only (never exposing other orders or internal notes).

---

## 8. Module 9, 10 & 11 — Dashboard, Settings & UX Resilience (`FR-61` to `FR-79`)

1. **Admin Dashboard:** Fetches aggregated KPIs, sales trend, order status breakdown, top-selling products, category volume, and low-stock radar (using configurable low-stock threshold from Store Settings).
2. **Store Settings:** Admin updates currency symbol, shipping fees (e.g., Inside/Outside city), free shipping threshold, and low-stock alert threshold in one place; storefront and checkout immediately consume those values.
3. **Frontend UX Flow:**
   - Initial app load renders layout immediately (no full-screen blocking spinner).
   - Route changes and background fetches display a thin **top horizontal progress bar**.
   - First-load data sections show **skeleton placeholders**.
   - Uncaught errors fall back cleanly to an **Error Boundary**; unknown URLs show a **404 page**.
   - Destructive admin actions require an accessible **confirmation modal**.

---

## 9. Next Step After Approving This Flow

Use this document as the bridge to create separate, focused implementation plans in order:
1. **Schema Plan** (final database structure & constraints)
2. **API Plan** (exact endpoints, auth rules, inputs/outputs)
3. **Frontend Plan** (routes, components, state, UX polish)
4. **Execution Order** (batch-by-batch coding checklist)
