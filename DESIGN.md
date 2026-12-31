# Frontend Design Guide

## Visual Direction

Use a clean, modern, retail-focused design with bright white surfaces, subtle borders, soft shadows, and generous breathing room. Keep product imagery prominent and the shopping flow fast and uncluttered.

## Colors

- **Primary:** `#2563EB` (blue 600) for links, active states, key actions, and focus.
- **Primary Hover:** `#1D4ED8` (blue 700).
- **Accent/Sale:** `#FF4433` (coral red) for discounts, urgent actions, and status highlights.
- **Text:** `#111827` (gray 900) for headings; `#374151` (gray 700) for body copy.
- **Muted Text:** `#6B7280` (gray 500).
- **Surfaces:** `#FFFFFF` for cards/header; `#F9FAFB` (gray 50) for image areas and page sections.
- **Borders:** `#F3F4F6` (gray 100); use `#E5E7EB` (gray 200) for stronger dividers.
- **Status:** green for success/stock, amber for warnings, red for errors and sale states.

## Typography

- Use **Poppins** as the primary sans-serif font.
- Headings: `700-800`, compact tracking, 24-40px on desktop and 20-28px on mobile.
- Body: `400-500`, 14-16px with 1.5 line height.
- Labels and metadata: `500-700`, 12-14px.
- Buttons: `600-700`, sentence case or concise uppercase labels for compact controls.

## Spacing

- Base spacing unit: 4px.
- Use 8, 12, 16, 24, and 32px for most layout spacing.
- Page gutters: 16px on mobile and 32-64px on desktop.
- Section spacing: 48-72px on desktop; 32-40px on mobile.
- Card padding: 16px on mobile and 20-24px on desktop.

## Buttons

- Use 10-12px corner radius, 44px minimum height for touch targets, and clear hover/focus states.
- **Primary:** blue fill with white text.
- **Secondary:** white fill, gray or blue border, dark text.
- **Danger/Sale:** coral red fill for destructive or limited-time actions.
- Include loading, disabled, and keyboard-focus styles; avoid overly small or ambiguous icon-only controls.

## Loading States

- Place a spinner inside the clicked button and disable that button while loading.
- Use skeleton loaders for product grids, product detail pages, and tables instead of full-page spinners.
- On page navigation, keep the current page visible and show a thin top progress bar until the new page data is ready.

## Cards

- White background, 1px light border, 12-16px radius, and subtle shadow.
- Use restrained elevation: `shadow-sm` at rest, slightly stronger on hover.
- Product cards should use a 3:4 image area, object-cover images, title, price, old price, and optional rating/badge.
- Keep card content aligned and actions within a consistent footer.

## Mobile Layout

- Build mobile-first with a maximum content width of about 1280px.
- Use a fixed header, compact logo, icon actions, and a full-width search row below the main navigation.
- Use a 2-column product grid at small widths and 3-4 columns on larger screens.
- Convert dense desktop tables and filters into drawers, accordions, or stacked cards.
- Stack form actions and keep primary actions full-width when a mobile screen is narrower than 640px.
- Maintain at least 44px tap targets and 16px side gutters.
