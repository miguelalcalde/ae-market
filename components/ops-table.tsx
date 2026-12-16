"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  filterProducts,
  formatPrice,
  grossMarginPct,
  isLowStock,
  type Product,
} from "@/lib/catalog";

export function OpsTable({
  products,
  suppliers,
}: {
  products: Product[];
  suppliers: string[];
}) {
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [supplier, setSupplier] = useState("All");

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
        <p className="font-mono text-xs uppercase tracking-wider text-neutral-500">
          Store &amp; Supplier Back-Office
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">
          Inventory, Suppliers &amp; Margins
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Monitor shelf stock against reorder points across third-party food providers.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs text-neutral-500">Active SKUs</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-neutral-950">
            {products.length}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs text-neutral-500">Low Stock Alerts</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-600">
            {lowStockCount}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs text-neutral-500">Avg Gross Margin</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-neutral-950">
            {avgMargin}%
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs text-neutral-500">Stock at Cost</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-neutral-950">
            {formatPrice(inventoryValue)}
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setLowStockOnly((current) => !current)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            lowStockOnly
              ? "bg-amber-500 text-white"
              : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Low Stock Only ({lowStockCount})
        </button>

        <select
          value={supplier}
          onChange={(event) => setSupplier(event.target.value)}
          aria-label="Filter by supplier"
          className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 focus:border-neutral-400 focus:outline-none"
        >
          <option value="All">All Suppliers ({suppliers.length})</option>
          {suppliers.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>

        <span className="ml-auto font-mono text-xs text-neutral-500">
          Showing {filtered.length} of {products.length} SKUs
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium uppercase tracking-wider text-neutral-500">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3 text-right">Stock / Reorder</th>
              <th className="px-4 py-3 text-right">Unit Cost</th>
              <th className="px-4 py-3 text-right">Retail</th>
              <th className="px-4 py-3 text-right">Margin</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.map((product) => {
              const low = isLowStock(product);
              const margin = grossMarginPct(product);
              return (
                <tr key={product.barcode} className="hover:bg-neutral-50/70">
                  <td className="px-4 py-3">
                    <Link
                      href={`/products/${product.barcode}`}
                      className="font-medium text-neutral-950 hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="font-mono text-[11px] text-neutral-500">
                      {product.brand} · {product.barcode}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-700">{product.supplier}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    <span className={low ? "font-semibold text-amber-700" : "text-neutral-900"}>
                      {product.stock}
                    </span>
                    <span className="text-neutral-400"> / {product.reorderPoint}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-neutral-600">
                    {formatPrice(product.unitCost)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-medium text-neutral-900">
                    {formatPrice(product.price)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-neutral-700">
                    {margin}%
                  </td>
                  <td className="px-4 py-3">
                    {low ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        Reorder
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Healthy
                      </span>
                    )}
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
