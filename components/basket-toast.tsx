"use client";

import { CheckCircle2, X } from "lucide-react";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastRegion,
  ToastTitle,
  toast,
} from "@ui-sdk/react/toast";
import { cx, focusRing } from "@/lib/ui";

/** One id, so adding again updates the toast in place instead of stacking copies. */
export const BASKET_TOAST_ID = "basket-added";
export const BASKET_TOAST_MS = 4000;

/** Says an item went into the basket, with a quick way to open it. */
export function showAddedToast(productName: string, openBasket: () => void) {
  toast(`Added ${productName} to basket`, {
    id: BASKET_TOAST_ID,
    duration: BASKET_TOAST_MS,
    action: { label: "View basket", onAction: openBasket },
  });
}

/** The app's one ToastRegion, mounted in the root layout: bottom-right, newest in front. */
export function AppToastRegion() {
  return (
    <ToastRegion side="bottom" align="end" aria-label="Notifications">
      {(item) => (
        <Toast className="app-toast flex items-center gap-3 rounded-xl border border-neutral-200 bg-white py-2.5 pr-2 pl-3.5 text-sm text-ink shadow-xl">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-stock-ok" aria-hidden="true" />
          <ToastTitle className="min-w-0 flex-1 font-medium line-clamp-2" />
          {item.action ? (
            <ToastAction
              className={cx(
                "inline-flex h-8 shrink-0 items-center rounded-lg px-2.5 text-sm font-medium text-ink underline-offset-2 transition-colors hover:bg-neutral-100 hover:underline",
                focusRing,
              )}
            />
          ) : null}
          <ToastClose
            aria-label="Dismiss basket notification"
            className={cx(
              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-neutral-100 hover:text-ink",
              focusRing,
            )}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}
