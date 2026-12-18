"use client";

import { Meter, MeterIndicator, MeterTrack } from "@ui-sdk/react/meter";
import { stockStatus, type Product } from "@/lib/catalog";
import { cx } from "@/lib/ui";

const FILL = {
  in: "bg-stock-ok",
  low: "bg-stock-low",
  out: "bg-stock-out",
} as const;

/**
 * A compact bar of stock against the reorder point. The track runs to twice the reorder
 * point (the level a reorder refills to), so the tick at the middle is the reorder point:
 * a fill short of it is low. The color comes from lib/catalog's stockStatus, and the row's
 * numbers and status badge say the same in words, so color is never the only signal.
 */
export function StockMeter({ product }: { product: Product }) {
  const status = stockStatus(product);
  const max = Math.max(product.reorderPoint * 2, 1);
  return (
    <Meter
      value={product.stock}
      min={0}
      max={max}
      aria-label={`${product.name} stock level`}
      getValueLabel={(value) =>
        `${value} on shelf, reorder point ${product.reorderPoint}${status === "in" ? "" : status === "low" ? ", reorder" : ", out of stock"}`
      }
      className="ml-auto mt-1.5 w-24"
    >
      <MeterTrack className="relative h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
        <MeterIndicator className={cx("h-full rounded-full", FILL[status])} />
        <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-ink-muted" />
      </MeterTrack>
    </Meter>
  );
}
