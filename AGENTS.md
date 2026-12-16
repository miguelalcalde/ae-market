# AE Market — Agent Guidelines

AE Market is a deliberately minimal Next.js (App Router, TypeScript, Tailwind CSS v4) supermarket storefront and operations app designed to be extended incrementally via pull requests.

## Commands

```bash
pnpm install
pnpm typecheck   # tsc --noEmit
pnpm test        # node --test test/*.test.ts (runs with Node's native type stripping)
pnpm build       # next build
```

Always run `pnpm typecheck`, `pnpm test`, and `pnpm build` before opening or updating a pull request.

## Structure

- `data/products.json` — Curated supermarket catalog seeded with real Open Food Facts barcodes, Nutri-Score grades, allergens, ingredients, images, suppliers, unit costs, retail prices, and stock counts.
- `lib/catalog.ts` — Pure TypeScript domain helpers (filtering, low-stock checks, margin math, basket totals). Keep business logic here so it stays easy to unit test in `test/catalog.test.ts`.
- `components/` — Client UI components (`basket-context.tsx`, `site-header.tsx`, `storefront.tsx`, `product-actions.tsx`, `ops-table.tsx`).
- `app/` — Next.js App Router pages (`/`, `/products/[barcode]`, `/ops`) and JSON API (`/api/products`).

## Conventions

- Keep changes focused, minimal, and easy to demo live.
- Do not introduce required external databases or paid API keys unless a task explicitly asks for them; keep `pnpm test` self-contained with zero network calls.
- Preserve the clean monochrome-plus-semantic-status visual style (Geist typography, crisp borders, high contrast).
