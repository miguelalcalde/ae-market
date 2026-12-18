"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ClipboardList, Copy, X } from "lucide-react";
import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { draftReorderPO, formatPrice, formatReorderPO, type Product } from "@/lib/catalog";
import { cx, focusRing } from "@/lib/ui";

/** How long the "Copied" confirmation stays before it clears. */
export const PO_COPIED_MS = 2000;

type CopyState = "idle" | "copied" | "failed";

const secondaryButton = cx(
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-ink transition-colors hover:bg-neutral-50",
  focusRing,
);
const primaryButton = cx(
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-ink px-3 text-xs font-medium text-white transition-colors hover:bg-neutral-800",
  focusRing,
);

/**
 * "Draft reorder PO": previews a purchase order for every low-stock SKU, grouped by
 * supplier, with suggested quantities and estimated cost, and copies it as text. Nothing is
 * sent anywhere, so it needs no data-agent-confirm. What the dialog shows comes from
 * `products`, not from the trigger.
 */
export function ReorderPODialog({ products }: { products: Product[] }) {
  const [open, setOpen] = useState(false);
  const [copy, setCopy] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const po = useMemo(() => draftReorderPO(products), [products]);
  const skuCount = po.groups.reduce((sum, group) => sum + group.lines.length, 0);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copyPO() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(formatReorderPO(po));
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
    timer.current = setTimeout(() => setCopy("idle"), PO_COPIED_MS);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          clearTimeout(timer.current);
          setCopy("idle");
        }
      }}
    >
      <DialogTrigger
        disabled={skuCount === 0}
        className={cx(primaryButton, "disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-ink-muted")}
      >
        <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
        Draft reorder PO
      </DialogTrigger>
      <DialogBackdrop className="fixed inset-0 z-50 bg-black/40" />
      <DialogContent className="fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-6 text-sm text-ink shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <DialogTitle className="text-lg font-semibold tracking-tight">Reorder PO</DialogTitle>
            <DialogDescription className="mt-1 text-xs text-ink-muted">
              Draft for {skuCount} low-stock {skuCount === 1 ? "SKU" : "SKUs"} across {po.groups.length}{" "}
              {po.groups.length === 1 ? "supplier" : "suppliers"}. Quantities refill to twice the reorder
              point; nothing is sent until you paste it.
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close reorder PO"
            className={cx(
              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-300 bg-white text-ink-muted transition-colors hover:bg-neutral-100 hover:text-ink",
              focusRing,
            )}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto">
          {po.groups.map((group) => (
            <section
              key={group.supplier}
              aria-label={`${group.supplier} order lines`}
              className="overflow-hidden rounded-xl border border-neutral-200"
            >
              <h3 className="border-b border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-ink">
                {group.supplier}
              </h3>
              <table className="w-full table-fixed border-collapse text-left text-xs">
                <caption className="sr-only">Order lines for {group.supplier}</caption>
                <thead>
                  <tr className="border-b border-neutral-200 text-ink-muted">
                    <th scope="col" className="px-3 py-1.5 font-medium">Product</th>
                    <th scope="col" className="w-32 whitespace-nowrap px-3 py-1.5 text-right font-medium">Stock / Reorder</th>
                    <th scope="col" className="w-14 px-3 py-1.5 text-right font-medium">Qty</th>
                    <th scope="col" className="w-24 px-3 py-1.5 text-right font-medium">Unit Cost</th>
                    <th scope="col" className="w-24 px-3 py-1.5 text-right font-medium">Est. Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {group.lines.map((line) => (
                    <tr key={line.barcode}>
                      <td className="px-3 py-2">
                        <span className="font-medium text-ink">{line.name}</span>
                        <span className="block font-mono text-[11px] text-ink-muted tabular-nums">
                          {line.barcode}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-ink-muted">
                        {line.stock} / {line.reorderPoint}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-ink">
                        {line.qty}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-ink-muted">
                        {formatPrice(line.unitCost)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-ink">
                        {formatPrice(line.cost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-neutral-200">
                    <th scope="row" colSpan={4} className="px-3 py-2 text-right font-medium text-ink-muted">
                      Subtotal
                    </th>
                    <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-ink">
                      {formatPrice(group.total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4">
          <p className="text-xs text-ink-muted">
            Estimated total{" "}
            <span data-testid="reorder-po-total" className="font-mono text-base font-semibold text-ink tabular-nums">
              {formatPrice(po.total)}
            </span>{" "}
            <span className="font-mono tabular-nums">({po.units} units)</span>
          </p>
          <div className="flex items-center gap-2">
            <span
              role="status"
              aria-live="polite"
              data-testid="reorder-po-copy-status"
              className={cx("text-xs font-medium", copy === "failed" ? "text-stock-out" : "text-stock-ok")}
            >
              {copy === "copied" ? "Copied" : copy === "failed" ? "Couldn't copy" : ""}
            </span>
            <Button onClick={copyPO} pendingAnnouncement="" className={secondaryButton}>
              {copy === "copied" ? (
                <Check className="h-3.5 w-3.5 text-stock-ok" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Copy PO text
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
