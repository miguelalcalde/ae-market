"use client";

import { Plus, ShoppingBasket } from "lucide-react";
import { useBasket } from "@/components/basket-context";

export function ProductActions({ barcode }: { barcode: string }) {
  const { addItem, openBasket } = useBasket();

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={() => addItem(barcode)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
      >
        <Plus className="h-4 w-4" />
        Add to basket
      </button>
      <button
        type="button"
        onClick={() => {
          addItem(barcode);
          openBasket();
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-50"
      >
        <ShoppingBasket className="h-4 w-4" />
        Add &amp; view basket
      </button>
    </div>
  );
}
