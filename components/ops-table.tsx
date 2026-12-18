"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, ChevronDown } from "lucide-react";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Toggle } from "@ui-sdk/react/toggle";
import { StockBadge } from "@/components/stock-badge";
import {
  filterProducts,
  formatPrice,
  grossMarginPct,
  isLowStock,
  type Product,
} from "@/lib/catalog";
import { cx, focusRing } from "@/lib/ui";

const ALL = "All";

export function OpsTable({
  products,
  suppliers,
}: {
  products: Product[];
  suppliers: string[];
}) {
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [supplier, setSupplier] = useState(ALL);

  const filtered = useMemo(
    () => filterProducts(products, { lowStockOnly, supplier }),
    [products, lowStockOnly, supplier],
  );

  const lowStockCount = useMemo(
    () => products.filter((product) => isLowStock(product)).length,
    [products],
  );

  const avgMargin = useMemo(() => {
    const total = products.reduce((sum, product) => sum + grossMarginPct(product), 0);
    return Math.round(total / Math.max(products.length, 1));
  }, [products]);

  const inventoryValue = useMemo(
    () =>
      Math.round(
        products.reduce((sum, product) => sum + product.stock * product.unitCost, 0) * 100,
      ) / 100,
    [products],
  );

  return (
    <div className="space-y-6">
      <section className="border-b border-neutral-200 pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">
          Store &amp; Supplier Back-Office
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          Inventory, Suppliers &amp; Margins
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Monitor shelf stock against reorder points across third-party food providers.
        </p>
      </section>

      <section aria-label="Inventory summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs text-ink-muted">Active SKUs</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
            {products.length}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs text-ink-muted">Low Stock Alerts</p>
          <p className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-semibold text-stock-low tabular-nums">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            {lowStockCount}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs text-ink-muted">Avg Gross Margin</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
            {avgMargin}%
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs text-ink-muted">Stock at Cost</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
            {formatPrice(inventoryValue)}
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-end gap-3">
        <Toggle
          pressed={lowStockOnly}
          onPressedChange={(pressed) => setLowStockOnly(pressed)}
          aria-label="Show low stock only"
          className={cx(
            "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors",
            "border-neutral-300 bg-white text-ink-muted hover:bg-neutral-50 hover:text-ink",
            "data-pressed:border-stock-low data-pressed:bg-stock-low-bg data-pressed:text-stock-low",
            focusRing,
          )}
        >
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          Low stock only <span className="font-mono tabular-nums">({lowStockCount})</span>
        </Toggle>

        <Field className="flex flex-col gap-1">
          <FieldLabel className="text-xs font-medium text-ink-muted">Filter by supplier</FieldLabel>
          <Select
            items={[
              { value: ALL, label: `All suppliers (${suppliers.length})` },
              ...suppliers.map((entry) => ({ value: entry, label: entry })),
            ]}
            value={supplier}
            onValueChange={(value) => setSupplier(value ?? ALL)}
          >
            <SelectTrigger
              className={cx(
                "inline-flex h-8 min-w-56 items-center justify-between gap-2 rounded-lg border border-neutral-500 bg-white px-3 text-xs font-medium text-ink",
                focusRing,
              )}
            >
              <SelectValue />
              <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            </SelectTrigger>
            <SelectContent className="z-40 min-w-(--anchor-width) rounded-xl border border-neutral-200 bg-white p-1 text-xs text-ink shadow-xl outline-none">
              {[ALL, ...suppliers].map((entry) => (
                <SelectItem
                  key={entry}
                  value={entry}
                  className="flex h-8 cursor-default items-center justify-between gap-3 rounded-lg px-2.5 outline-none data-highlighted:bg-neutral-100 data-selected:font-semibold"
                >
                  {entry === ALL ? `All suppliers (${suppliers.length})` : entry}
                  <SelectItemIndicator>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <p aria-live="polite" className="ml-auto font-mono text-xs text-ink-muted tabular-nums">
          Showing {filtered.length} of {products.length} SKUs
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Inventory by product</caption>
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium uppercase tracking-wider text-ink-muted">
              <th scope="col" className="px-4 py-3">Product</th>
              <th scope="col" className="px-4 py-3">Supplier</th>
              <th scope="col" className="px-4 py-3 text-right">Stock / Reorder</th>
              <th scope="col" className="px-4 py-3 text-right">Unit Cost</th>
              <th scope="col" className="px-4 py-3 text-right">Retail</th>
              <th scope="col" className="px-4 py-3 text-right">Margin</th>
              <th scope="col" className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {filtered.map((product) => {
              const low = isLowStock(product);
              const margin = grossMarginPct(product);
              return (
                <tr key={product.barcode} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/products/${product.barcode}`}
                      className={cx("rounded font-medium text-ink hover:underline", focusRing)}
                    >
                      {product.name}
                    </Link>
                    <p className="font-mono text-xs text-ink-muted tabular-nums">
                      {product.brand} · {product.barcode}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">{product.supplier}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    <span className={low ? "font-semibold text-stock-low" : "text-ink"}>
                      {product.stock}
                    </span>
                    <span className="text-ink-subtle"> / {product.reorderPoint}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-ink-muted">
                    {formatPrice(product.unitCost)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums font-medium text-ink">
                    {formatPrice(product.price)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-ink-muted">
                    {margin}%
                  </td>
                  <td className="px-4 py-3">
                    <StockBadge product={product} variant="ops" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
