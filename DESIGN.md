# AE Market — Design System

Required reading for every PR that touches UI. It covers the look (Geist + Tailwind v4), accessibility, and the rules that let an agent use the app as reliably as a person. When a rule here and existing code disagree, follow this file and fix the code you touch.

## 1. Visual system

**Aesthetic:** a clean, modern grocer. Monochrome surfaces, crisp 1px borders, generous white space; product photos bring the color. Color is reserved for **meaning** (Nutri-Score, stock, promos), never decoration.

### Typography (Geist Sans / Geist Mono)

| Role | Classes | Use |
| --- | --- | --- |
| Page title | `text-2xl font-semibold tracking-tight` | One `<h1>` per page |
| Section title | `text-lg font-semibold tracking-tight` | `<h2>` |
| Body / controls | `text-sm` (14px) | Default UI text |
| Meta / captions | `text-xs` (12px) | Brand, aisle, helper text |
| Badges | `font-mono text-[11px] font-bold` | Only for short status badges; never for sentences |
| Numbers | `font-mono` + `tabular-nums` | Prices, stock, margins, SKUs, barcodes |

### Spacing, radius, size

- 4px grid, Tailwind steps only: `1 · 1.5 · 2 · 3 · 4 · 6 · 8 · 12`. Card padding `p-4`, section gaps `space-y-6`, page `max-w-6xl px-4 sm:px-6`.
- Radius: `rounded` badges, `rounded-md` chips/nav, `rounded-lg` buttons & inputs, `rounded-xl` cards, tables, dialogs.
- Hit targets: at least 24×24px (WCAG 2.5.8); aim for 32px+ (`h-8`) on primary controls and 40px on touch-first ones (quantity steppers).
- Borders: `border-neutral-200` for surfaces. Elevation: `shadow-2xs` at most; dialogs and drawers may use `shadow-xl`.

### Color tokens

Define these once in `app/globals.css` (`@theme`) and use the token classes (`bg-nutri-a`, `text-stock-low`, …) instead of raw palette colors for anything with meaning. Every pair below is checked against WCAG 2.2.

| Token | Value | Pair | Contrast |
| --- | --- | --- | --- |
| `--color-ink` | `#0a0a0a` (neutral-950) | on white / `#fafafa` | 19.8 / 19.0 |
| `--color-ink-muted` | `#525252` (neutral-600) | on white | 7.8 |
| `--color-ink-subtle` | `#737373` (neutral-500) | on white — floor for any text | 4.7 |
| `--color-nutri-a` | `#047857` (emerald-700) | white text | 5.5 |
| `--color-nutri-b` | `#4d7c0f` (lime-700) | white text | 5.0 |
| `--color-nutri-c` | `#fbbf24` (amber-400) | `ink` text | 11.9 |
| `--color-nutri-d` | `#c2410c` (orange-700) | white text | 5.2 |
| `--color-nutri-e` | `#be123c` (rose-700) | white text | 6.3 |
| `--color-stock-ok` | `#065f46` on `#ecfdf5` (emerald-800/50) | badge | 7.3 |
| `--color-stock-low` | `#92400e` on `#fffbeb` (amber-800/50) | badge | 6.8 |
| `--color-stock-out` | `#9f1239` on `#fff1f2` (rose-800/50) | badge | 7.3 |
| `--color-focus` | `#0a0a0a` | ring on white | 19.8 |

Stock states come from `lib/catalog.ts`, not the component: **in stock** (`stock > reorderPoint`), **low / reorder** (`isLowStock`: `stock <= reorderPoint`), **out** (`stock === 0`). Promo/discount uses `stock-ok` green with a text label ("−20%").

**Fix on touch** (current code fails the minimums): Nutri-Score A/B/D badges (`emerald-600`, `lime-600`, `orange-500` with white text are 3.8 / 3.1 / 2.8:1), `text-amber-600` on the Low Stock KPI (3.2:1), `text-neutral-400` text in the footer (2.5:1).

### Contrast minimums (WCAG 2.2 AA)

- **4.5:1** for all text, including badges, placeholders and disabled-looking-but-readable text. No text lighter than `neutral-500` on white.
- **3:1** for control boundaries a person needs to find the control (input/select borders: `border-neutral-500`, or a filled `bg-neutral-100` field), icons that carry meaning, and focus indicators.
- Color is never the only signal (WCAG 1.4.1): Nutri-Score shows its letter, stock shows words ("Only 3 left", "Out of stock"), selected chips show a check icon or `aria-pressed` styling with a border change.

### Target `app/globals.css`

```css
@import "@ui-sdk/core/layer.css"; /* declares @layer ui-sdk first, so our styles win */
@import "tailwindcss";

@theme inline {
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace;
}

@theme {
  --color-ink: #0a0a0a;
  --color-ink-muted: #525252;
  --color-ink-subtle: #737373;
  --color-nutri-a: #047857;
  --color-nutri-b: #4d7c0f;
  --color-nutri-c: #fbbf24;
  --color-nutri-d: #c2410c;
  --color-nutri-e: #be123c;
  --color-focus: #0a0a0a;
}
```

We style ui-sdk parts ourselves with Tailwind and its `data-*` state attributes (`data-open`, `data-pressed`, `data-disabled`, …); don't import `@ui-sdk/core/web.css`.

## 2. Accessibility & ui-sdk first

### Controls come from ui-sdk

Every interactive control is a [`@ui-sdk/react`](https://ui-sdk.dev/docs/react) part (behavior, focus and ARIA from `@ui-sdk/core`); plain `<button>`, `<input>`, `<select>` are not allowed for controls, because the agent bridge can't see them. Links stay `next/link`.

| Need | Part | Import |
| --- | --- | --- |
| Any button (incl. submit, icon buttons) | `Button` | `@ui-sdk/react/button` |
| Text / search field | `Field` + `FieldLabel` + `Input` | `@ui-sdk/react/field`, `/input` |
| Quantity | `NumberInput` in a `Field` | `@ui-sdk/react/number-input` |
| Choice from a list (sort, supplier) | `Select` (+ `SelectLabel`) | `@ui-sdk/react/select` |
| Filter chip on/off | `Toggle` | `@ui-sdk/react/toggle` |
| Settings on/off | `Switch` in a `Field` | `@ui-sdk/react/switch` |
| Modal (Reorder PO), basket drawer | `Dialog` / `Drawer`; `AlertDialog` to confirm | `@ui-sdk/react/dialog`, `/drawer`, `/alert-dialog` |
| Aisle / view switching | `Tabs` | `@ui-sdk/react/tabs` |
| Feedback ("Added to basket") | `toast()` + one `ToastRegion` in the root layout | `@ui-sdk/react/toast` |
| Stock level bar | `Meter` (a level, not a task's progress) | `@ui-sdk/react/meter` |

Setup, done by the first PR that adds a ui-sdk part (pin the exact beta; it moves fast):

```bash
pnpm add @ui-sdk/react@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25
```

Then add the `layer.css` import above `@import "tailwindcss"` as shown in section 1. Before using a part, read its page in `node_modules/@ui-sdk/react/docs/components/` (index: `node_modules/@ui-sdk/react/docs/llms.txt`). Files using ui-sdk parts need `"use client"`.

### Keyboard, focus, landmarks

- Everything works with keyboard alone, in visual order. Never set a positive `tabIndex`; never trap focus outside a Dialog/Drawer (ui-sdk handles trap and return).
- Focus ring on every interactive element, visible only for keyboard: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`. Never `outline-none` without a replacement.
- Landmarks: `<header>` with `<nav aria-label="Main">`, one `<main id="main">`, `<footer>`; a "Skip to content" link as the first focusable element. Basket is a `Drawer` titled "Basket".
- Headings in order (`h1` → `h2` → `h3`), one `h1` per page. Product images: `alt` = product name; decorative icons `aria-hidden="true"`.
- Respect `prefers-reduced-motion`: use `motion-safe:` for transitions beyond color/opacity.
- Status changes that don't move focus (added to basket, filter results count) are announced: the Toast region does this; for counts, use `aria-live="polite"`.

## 3. Agent-operability rules

The app exposes its controls to agents through ui-sdk's bridge (`snapshot` / `act` / `query`). A step finds a control **by its accessible name**, so names are an API.

1. **Unique, specific names.** Every control's accessible name (visible text, `FieldLabel`, or `aria-label`) is unique on the page and says verb + object: `Add Barilla Spaghetti to basket`, not `Add`; `Remove one Barilla Spaghetti`, `Draft reorder PO for Coca-Cola`, `Dismiss Weekly Specials banner`. Keep the short visible text if you like, and put the full name in `aria-label`. Labels inside a dialog must differ from the page's ("Copy PO text", not "Copy"). Don't let one name be all the words of another ("Pantry" vs "Pantry specials"): name each with its own verb.
2. **State flows through change callbacks.** Keep app state in sync with `onValueChange` / `onCheckedChange` / `onOpenChange` / `onPressedChange`, never `onClick`/`onKeyDown` on a control or DOM listeners: agent changes call the component's API and skip pointer and keyboard handlers. What a Dialog shows comes from app state, not the trigger's `onClick`. `details.source === "agent"` identifies agent changes; `details.cancel()` refuses one.
3. **Mark what needs a person.** `data-agent-confirm="<sentence for the person>"` on anything destructive or transactional, written from app state: e.g. `Place order` → `data-agent-confirm={\`Places an order for ${itemCount} items totalling ${formatPrice(total)}\`}`; clear basket; anything that would send a PO to a supplier or change stock/prices. Put it on the confirming button (`AlertDialogClose value="confirm"`), not the trigger. Adding/removing a basket item, filtering, sorting and opening dialogs don't need it.
4. **One bridge, created in the browser, with WebMCP.** Mounted once in `app/layout.tsx`:

   ```tsx
   // components/agent-bridge.tsx
   "use client";
   import { useEffect } from "react";
   import { createAgent, registerTools } from "@ui-sdk/react/agent";

   let agent: ReturnType<typeof createAgent> | undefined;

   export function AgentBridge() {
     useEffect(() => {
       agent ??= createAgent({
         // A data-agent-confirm step waits for the person; everything else runs.
         allow: (step) => !step.confirm || window.confirm(step.confirm),
       });
       // The bridge already asks, so WebMCP doesn't ask twice.
       return registerTools(agent, { allow: () => true });
     }, []);
     return null;
   }
   ```

   `registerTools` is a no-op in browsers without `document.modelContext`. Never import `@ui-sdk/react/agent` from a server module; a server route that needs the tool schemas imports `agentTools` from `@ui-sdk/core/agent`.
5. **Hide what agents shouldn't touch** with `data-agent-hidden`; mark write-only fields with `data-agent-secret`. Decorative parts get `aria-hidden="true"`.

## 4. UI PR checklist

- [ ] Uses tokens from section 1; new text/background pairs meet 4.5:1, control borders and focus meet 3:1.
- [ ] Every new control is a ui-sdk part with a unique verb + object name; no plain `<button>`/`<input>`/`<select>`.
- [ ] Works by keyboard alone with a visible focus ring; landmarks and headings intact.
- [ ] State changes go through `on*Change`; destructive/transactional actions carry `data-agent-confirm`.
- [ ] Demo shows the change in the browser, and the agent can do it too: in the dev console, `agent.snapshot()` lists every new control with its name, and one `agent.act({ steps })` performs the task.

### Applying this to the open issues

| Issue | Parts and names |
| --- | --- |
| #1 filter chips | `Toggle` per chip: "Nutri-Score A & B only", "Gluten-free", "Dairy-free", "Nut-free"; result count in `aria-live` |
| #2 quantity stepper | `NumberInput` labelled "Quantity of <product>", or Buttons "Remove one <product>" / "Add one <product>" |
| #3 sort | `Select`: "Sort products" on `/`, "Sort inventory" on `/ops` |
| #4 Weekly Specials | Buttons "Shop Pantry specials", "Dismiss Weekly Specials banner"; discount shown as text, not color only |
| #5 stock bars + PO | `Meter` "<product> stock level"; Button "Draft reorder PO"; `Dialog` titled "Reorder PO" with "Copy PO text" |
| #6 toast | `toast("Added <product> to basket")`, one `ToastRegion` in the root layout |
