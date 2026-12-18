"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpDown, Check, ChevronDown, RotateCcw, Search, Tag, X } from "lucide-react";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { CardBasketControl } from "@/components/card-basket-control";
import { NutriScoreBadge } from "@/components/nutriscore-badge";
import { StockBadge } from "@/components/stock-badge";
import {
  DIETARY_FILTERS,
  PRODUCT_SORTS,
  WEEKLY_SPECIAL,
  filterProducts,
  formatPrice,
  isOnPromo,
  sortProducts,
  stockStatus,
  type DietaryFilter,
  type Product,
  type ProductSort,
} from "@/lib/catalog";
import { cx, focusRing } from "@/lib/ui";

const ALL = "All";

const chipClass = cx(
  "group inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors",
  "border-neutral-300 bg-white text-ink-muted hover:bg-neutral-50 hover:text-ink",
  "data-pressed:border-ink data-pressed:bg-ink data-pressed:text-white",
  focusRing,
);

export function Storefront({
  products,
  aisles,
}: {
  products: Product[];
  aisles: string[];
}) {
  const [selectedAisle, setSelectedAisle] = useState(ALL);
  const [query, setQuery] = useState("");
  const [dietary, setDietary] = useState<DietaryFilter[]>([]);
  const [sort, setSort] = useState<ProductSort>("featured");
  const [specialsDismissed, setSpecialsDismissed] = useState(false);

  const filtered = useMemo(
    () => sortProducts(filterProducts(products, { aisle: selectedAisle, query, dietary }), sort),
    [products, selectedAisle, query, dietary, sort],
  );
  const anyFilterActive = selectedAisle !== ALL || query.trim() !== "" || dietary.length > 0;

  function resetFilters() {
    setSelectedAisle(ALL);
    setQuery("");
    setDietary([]);
  }

  function shopSpecials() {
    setQuery("");
    setDietary([]);
    setSelectedAisle(WEEKLY_SPECIAL.aisle);
  }

  return (
    <div className="space-y-6">
      {specialsDismissed ? null : (
        <WeeklySpecialsBanner onShop={shopSpecials} onDismiss={() => setSpecialsDismissed(true)} />
      )}

      <section className="flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">
            Online Grocery &amp; Store Catalog
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            Fresh essentials, stocked from real suppliers
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Seeded with Open Food Facts barcodes, nutrition scores, and live store inventory.
          </p>
        </div>

        <Field className="w-full sm:w-72">
          <FieldLabel className="sr-only">Search products</FieldLabel>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onValueChange={(value) => setQuery(value)}
              placeholder="Search products, brands, barcodes…"
              className={cx(
                "h-10 w-full rounded-lg border border-neutral-500 bg-white pr-3 pl-9 text-sm text-ink placeholder:text-ink-subtle",
                focusRing,
              )}
            />
          </div>
        </Field>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup
          aria-label="Filter by aisle"
          value={[selectedAisle]}
          deselectable={false}
          onValueChange={(value) => setSelectedAisle(value[0] ?? ALL)}
          className="flex flex-wrap items-center gap-2"
        >
          {[ALL, ...aisles].map((aisle) => (
            <Toggle
              key={aisle}
              value={aisle}
              aria-label={aisle === ALL ? "Show all aisles" : `Show ${aisle}`}
              className={chipClass}
            >
              <Check className="hidden h-3.5 w-3.5 group-data-pressed:block" aria-hidden="true" />
              {aisle === ALL ? "All aisles" : aisle}
            </Toggle>
          ))}
        </ToggleGroup>
        <span className="hidden h-6 w-px bg-neutral-200 sm:block" aria-hidden="true" />
        <ToggleGroup
          multiple
          aria-label="Dietary filters"
          value={dietary}
          onValueChange={(value) => setDietary(value as DietaryFilter[])}
          className="flex flex-wrap items-center gap-2"
        >
          {DIETARY_FILTERS.map((filter) => (
            <Toggle key={filter.id} value={filter.id} aria-label={filter.label} className={chipClass}>
              <Check className="hidden h-3.5 w-3.5 group-data-pressed:block" aria-hidden="true" />
              {filter.label}
            </Toggle>
          ))}
        </ToggleGroup>
        {anyFilterActive ? (
          <Button
            onClick={resetFilters}
            className={cx(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-ink underline-offset-4 hover:underline",
              focusRing,
            )}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset filters
          </Button>
        ) : null}
        <div className="ml-auto flex items-center gap-3">
          <p aria-live="polite" className="font-mono text-xs text-ink-muted tabular-nums">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </p>
          <Field>
            <FieldLabel className="sr-only">Sort products</FieldLabel>
            <Select
              items={PRODUCT_SORTS.map((option) => ({ value: option.id, label: option.label }))}
              value={sort}
              onValueChange={(value) => setSort((value as ProductSort | null) ?? "featured")}
            >
              <SelectTrigger
                className={cx(
                  "inline-flex h-8 min-w-44 items-center justify-between gap-2 rounded-lg border border-neutral-500 bg-white px-3 text-xs font-medium text-ink",
                  focusRing,
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ArrowUpDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <SelectValue />
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="z-40 min-w-(--anchor-width) rounded-xl border border-neutral-200 bg-white p-1 text-xs text-ink shadow-xl outline-none">
                {PRODUCT_SORTS.map((option) => (
                  <SelectItem
                    key={option.id}
                    value={option.id}
                    className="flex h-8 cursor-default items-center justify-between gap-3 rounded-lg px-2.5 outline-none data-highlighted:bg-neutral-100 data-selected:font-semibold"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white py-12 text-center text-sm text-ink-muted">
          No products match {query.trim() ? <>&ldquo;{query}&rdquo;</> : "these filters"}
          {selectedAisle !== ALL ? ` in ${selectedAisle}` : ""}.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const out = stockStatus(product) === "out";
            return (
              <li key={product.barcode}>
                <article className="flex h-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-colors hover:border-neutral-300">
                  <Link
                    href={`/products/${product.barcode}`}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="flex h-44 items-center justify-center bg-neutral-50 p-4"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="max-h-36 max-w-full object-contain motion-safe:transition-transform motion-safe:hover:scale-[1.03]"
                      loading="lazy"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-ink-muted">
                        {product.brand} · {product.quantity}
                      </span>
                      <NutriScoreBadge score={product.nutriScore} />
                    </div>

                    <h2 className="mt-1.5 text-sm font-semibold text-ink">
                      <Link
                        href={`/products/${product.barcode}`}
                        className={cx("rounded hover:underline", focusRing)}
                      >
                        {product.name}
                      </Link>
                    </h2>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-ink-muted">
                        {product.aisle}
                      </span>
                      <StockBadge product={product} />
                      {isOnPromo(product, WEEKLY_SPECIAL) ? (
                        <span className="rounded bg-stock-ok-bg px-1.5 py-0.5 font-mono text-[11px] font-bold text-stock-ok">
                          −{WEEKLY_SPECIAL.percentOff}% this week
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-4">
                      <span className="font-mono text-base font-semibold text-ink tabular-nums">
                        {formatPrice(product.price)}
                      </span>
                      <CardBasketControl product={product} disabled={out} />
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Dismissible promo for this week's special; the discount itself applies in the basket. */
function WeeklySpecialsBanner({ onShop, onDismiss }: { onShop: () => void; onDismiss: () => void }) {
  const { aisle, percentOff } = WEEKLY_SPECIAL;
  return (
    <section
      aria-label="Weekly Specials"
      className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-stock-ok-bg text-stock-ok"
          aria-hidden="true"
        >
          <Tag className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">Weekly Specials</p>
          <p className="text-sm font-semibold text-ink">
            {percentOff}% off {aisle} this week{" "}
            <span className="ml-1 rounded bg-stock-ok-bg px-1.5 py-0.5 font-mono text-[11px] font-bold text-stock-ok">
              −{percentOff}%
            </span>
          </p>
          <p className="text-xs text-ink-muted">Taken off at the basket, no code needed.</p>
        </div>
      </div>
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <Button
          onClick={onShop}
          aria-label={`Shop ${aisle} specials`}
          className={cx(
            "inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3 text-xs font-medium text-white transition-colors hover:bg-neutral-800",
            focusRing,
          )}
        >
          Shop {aisle}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          onClick={onDismiss}
          aria-label="Dismiss Weekly Specials banner"
          className={cx(
            "inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-neutral-100 hover:text-ink",
            focusRing,
          )}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}
