# AE Market

Minimal supermarket storefront and store/supplier back-office, seeded with real product metadata from [Open Food Facts](https://world.openfoodfacts.org/) and designed to evolve incrementally through `ae-factory`.

## What's in v1

- **`/` — Online Storefront:** Browse supermarket aisles, search products, inspect Nutri-Score and stock badges, and manage a shopping basket.
- **`/products/[barcode]` — Product Detail:** Real barcode, Nutri-Score, allergens, ingredients, supplier, and stock status.
- **`/ops` — Store & Supplier Back-Office:** Inventory on hand vs. reorder thresholds, supplier/provider mapping, unit cost vs. retail gross margin, and a Low Stock filter.
- **`/api/products` — JSON API:** Filterable catalog endpoint (`?aisle=`, `?q=`, `?lowStock=true`) for storefront, ops, and future agent workflows.

## Commands

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm test
pnpm build
```
