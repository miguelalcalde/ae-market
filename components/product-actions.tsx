"use client";

import { Plus, ShoppingBasket } from "lucide-react";
import { Button } from "@ui-sdk/react/button";
import { useBasket } from "@/components/basket-context";
import { cx, focusRing } from "@/lib/ui";

export function ProductActions({
  barcode,
  name,
  outOfStock = false,
}: {
  barcode: string;
  name: string;
  outOfStock?: boolean;
}) {
  const { addItem, openBasket } = useBasket();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        onClick={() => addItem(barcode)}
        disabled={outOfStock}
        aria-label={`Add ${name} to basket`}
        className={cx(
          "inline-flex h-10 items-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800",
          "data-disabled:cursor-not-allowed data-disabled:bg-neutral-200 data-disabled:text-ink-muted",
          focusRing,
        )}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add to basket
      </Button>
      <Button
        onClick={() => {
          // The basket opens right away, so no toast.
          addItem(barcode, { toast: false });
          openBasket();
        }}
        disabled={outOfStock}
        aria-label={`Add ${name} and view basket`}
        className={cx(
          "inline-flex h-10 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-neutral-50",
          "data-disabled:cursor-not-allowed data-disabled:text-ink-muted",
          focusRing,
        )}
      >
        <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
        Add &amp; view basket
      </Button>
    </div>
  );
}
