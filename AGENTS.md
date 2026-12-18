# AE Market — Agent Guidelines

AE Market is a deliberately minimal Next.js (App Router, TypeScript, Tailwind CSS v4) supermarket storefront and operations app designed to be extended incrementally via pull requests.

## Required reading for UI PRs

Read [`DESIGN.md`](./DESIGN.md) before any change to what people see. It sets the visual tokens and WCAG contrast minimums, requires `@ui-sdk/react` parts for every control, and defines the agent-operability rules (unique control names, `on*Change` state, `data-agent-confirm`, the `createAgent` + WebMCP bridge). Its checklist is part of the PR. Before using a ui-sdk part, read its page under `node_modules/@ui-sdk/react/docs/` (start at `docs/llms.txt`).

## Commands

```bash
pnpm install
pnpm typecheck   # tsc --noEmit
pnpm test        # tsx --test: catalog unit tests + the jsdom agent-operability test
pnpm build       # next build
```

Always run `pnpm typecheck`, `pnpm test`, and `pnpm build` before opening or updating a pull request.

## Structure

- `data/products.json` — Curated supermarket catalog seeded with real Open Food Facts barcodes, Nutri-Score grades, allergens, ingredients, images, suppliers, unit costs, retail prices, and stock counts.
- `lib/catalog.ts` — Pure TypeScript domain helpers (filtering, low-stock checks, stock status, margin math, basket totals, reorder PO drafting). Keep business logic here so it stays easy to unit test in `test/catalog.test.ts`.
- `lib/ui.ts` — Shared class helpers (`focusRing`, `cx`).
- `components/` — Client UI components built from `@ui-sdk/react` parts (`basket-context.tsx` with the basket `Drawer`, `basket-toast.tsx` with the "Added … to basket" toast and the one `ToastRegion` mounted in `app/layout.tsx`, `site-header.tsx`, `storefront.tsx`, `product-actions.tsx`, `ops-table.tsx` with `stock-meter.tsx` and `reorder-po-dialog.tsx`, `stock-badge.tsx`, `nutriscore-badge.tsx`) and `agent-bridge.tsx`, the one `createAgent` + WebMCP bridge mounted in `app/layout.tsx` (also exposed as `window.agent` for the dev console).
- `test/agent-operability.test.tsx` — Renders the storefront and ops in jsdom (`test/dom.ts`) and drives them only through `agent.snapshot()` / `agent.act()`: search, aisle filter, add to basket, a confirmed order, low-stock and supplier filters. A new control or flow should get a step here.
- `app/` — Next.js App Router pages (`/`, `/products/[barcode]`, `/ops`) and JSON API (`/api/products`).

## Conventions

- Keep changes focused, minimal, and easy to demo live.
- Do not introduce required external databases or paid API keys unless a task explicitly asks for them; keep `pnpm test` self-contained with zero network calls.
- Preserve the clean monochrome-plus-semantic-status visual style (Geist typography, crisp borders, high contrast); `DESIGN.md` has the specifics.

## Trying a change for real

Everything runs locally with no keys, database, or network beyond Open Food Facts images:

- `pnpm dev` serves the app on http://localhost:3000. Check `/` (storefront + basket), `/products/<barcode>` (e.g. `/products/8076809513753`), and `/ops` (back-office, Low Stock filter, supplier select).
- `curl 'localhost:3000/api/products?lowStock=true'` exercises the JSON API (`?aisle=`, `?q=`, `?lowStock=true`).
- Product images load from `images.openfoodfacts.org`; without network they'll be broken but everything else works.
- The basket (and "place order") is in-memory React state, so there is nothing to persist or seed; a reload clears it.
- `next dev` appends a Next.js agent-rules block to this file; commit it rather than reverting it.
- A Vercel preview behind Deployment Protection is closed to agents (it needs a Vercel login); use the local dev server.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
