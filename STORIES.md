# AE Market — Initial Stories Backlog

Incremental user stories designed to be turned into GitHub issues or Slack/board tasks and shipped through `ae-factory`.

## Story 1: Dietary & Nutri-Score Filters (Storefront)
**As a** shopper browsing `/`,
**I want** quick filter chips for Nutri-Score (`A & B only`) and allergen exclusions (`Gluten-free`, `Dairy-free`, `Nut-free`),
**So that** I can immediately find products matching my household's dietary needs.

**Acceptance criteria:**
- Filter controls sit cleanly next to the existing aisle pills on `/`.
- Filters compose with aisle selection and text search.
- Unit tests in `test/catalog.test.ts` cover allergen exclusion and Nutri-Score filtering.

## Story 2: Weekly Specials Banner & Basket Discount (Storefront)
**As a** merchandiser running weekly promotions,
**I want** a dismissible Weekly Specials banner highlighting 20% off one aisle (e.g. `Pantry`) and reflecting the discount in the basket subtotal,
**So that** shoppers see active supermarket promotions and savings at checkout.

**Acceptance criteria:**
- Banner shows on `/` with a clear call-to-action that filters to the promoted aisle.
- Basket drawer displays line-item or promo discount and final total.
- Discount math is pure and unit-tested in `lib/catalog.ts` and `test/catalog.test.ts`.

## Story 3: Draft Supplier Reorder PO (Store Ops)
**As a** store manager on `/ops`,
**I want** a "Draft Reorder PO" button on low-stock rows (or grouped by supplier) that generates a clean purchase order summary with suggested restock quantities and estimated cost,
**So that** I can quickly prepare restock orders for third-party providers.

**Acceptance criteria:**
- Low-stock items show a suggested reorder quantity (e.g., `2 * reorderPoint - stock`) and estimated PO cost (`unitCost * qty`).
- Clicking "Draft Reorder PO" opens a clean preview modal/panel with copyable PO text grouped by supplier.

## Story 4: Live Open Food Facts Barcode Lookup (Store Ops)
**As a** store operator on `/ops`,
**I want** a barcode lookup box that queries the Open Food Facts v2 API for any real EAN barcode and previews the product's brand, Nutri-Score, allergens, and photo,
**So that** staff can evaluate new supplier items before onboarding them to the catalog.

**Acceptance criteria:**
- Server route `/api/lookup/[barcode]` fetches Open Food Facts cleanly with timeout and error handling.
- `/ops` shows a lookup input with sample real barcodes to try in one click.
- Unit tests mock/avoid live network calls so `pnpm test` stays fast and offline-safe.

## Story 5: Margin & Category Health Summary (Finance / Ops)
**As a** retail finance lead on `/ops`,
**I want** a compact breakdown of average gross margin and stock value by aisle and by supplier,
**So that** I can spot low-margin categories or over-concentrated providers at a glance.

**Acceptance criteria:**
- Summary cards/mini-bars appear on `/ops` above or beside the SKU table.
- Pure aggregation helper in `lib/catalog.ts` with unit tests.

## Story 6: Beyond-SDLC Compliance Check (Quality / Regulatory)
**As a** food quality & compliance reviewer,
**I want** each product on `/ops` and `/products/[barcode]` to show an allergen & label completeness badge (e.g., verified ingredients, Nutri-Score present, allergen disclosure),
**So that** non-engineering compliance teams can audit catalog readiness before publishing new supplier goods.
