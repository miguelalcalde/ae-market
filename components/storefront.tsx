"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useBasket } from "@/components/basket-context";
import { NutriScoreBadge } from "@/components/nutriscore-badge";
import {
  filterProducts,
  formatPrice,
  isLowStock,
  type Product,
} from "@/lib/catalog";

export function Storefront({
  products,
  aisles,
}: {
  products: Product[];
  aisles: string[];
}) {
  const [selectedAisle, setSelectedAisle] = useState("All");
  const [query, setQuery] = useState("");
  const { addItem } = useBasket();

  const filtered = useMemo(
    () => filterProducts(products, { aisle: selectedAisle, query }),
    [products, selectedAisle, query],
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-neutral-500">
            Online Grocery &amp; Store Catalog
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">
            Fresh essentials, stocked from real suppliers
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Seeded with Open Food Facts barcodes, nutrition scores, and live store inventory.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products, brands, barcodes…"
            className="w-full rounded-lg border border-neutral-200 bg-white py-2 pr-3 pl-9 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        {["All", ...aisles].map((aisle) => {
          const active = selectedAisle === aisle;
          return (
            <button
              key={aisle}
              type="button"
              onClick={() => setSelectedAisle(aisle)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-neutral-900 text-white"
                  : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50"
              }`}
            >
              {aisle}
            </button>
          );
        })}
        <span className="ml-auto font-mono text-xs text-neutral-500">
          {filtered.length} {filtered.length === 1 ? "item" : "items"}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white py-14 text-center text-sm text-neutral-500">
          No products match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const low = isLowStock(product);
            return (
              <article
                key={product.barcode}
                className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:border-neutral-300"
              >
                <Link
                  href={`/products/${product.barcode}`}
                  className="flex h-44 items-center justify-center bg-neutral-50/80 p-4"
                >
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="max-h-36 max-w-full object-contain transition hover:scale-[1.03]"
                    loading="lazy"
                  />
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-500">
                      {product.brand} · {product.quantity}
                    </span>
                    <NutriScoreBadge score={product.nutriScore} />
                  </div>

                  <Link
                    href={`/products/${product.barcode}`}
                    className="mt-1.5 text-sm font-semibold text-neutral-950 hover:underline"
                  >
                    {product.name}
                  </Link>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                    <span className="rounded bg-neutral-100 px-1.5 py-0.5">{product.aisle}</span>
                    {low ? (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">
                        Only {product.stock} left
                      </span>
                    ) : (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                        In stock ({product.stock})
                      </span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="font-mono text-base font-semibold text-neutral-950">
                      {formatPrice(product.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addItem(product.barcode)}
                      className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
