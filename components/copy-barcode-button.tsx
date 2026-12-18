"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@ui-sdk/react/button";
import { cx, focusRing } from "@/lib/ui";

/** How long the "Copied" confirmation stays before the button resets. */
export const COPIED_MS = 2000;

type CopyState = "idle" | "copied" | "failed";

/**
 * Copies a product's EAN/UPC to the clipboard. The button's name stays the same in every
 * state (an agent finds it by name); the "Copied" confirmation is a polite live region
 * beside it, so screen readers hear it without focus moving.
 */
export function CopyBarcodeButton({ barcode, name }: { barcode: string; name: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(barcode);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), COPIED_MS);
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <Button
        onClick={copy}
        aria-label={`Copy ${name} barcode`}
        pendingAnnouncement=""
        className={cx(
          "inline-flex h-7 items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2 text-xs font-medium text-ink transition-colors hover:bg-neutral-100",
          focusRing,
        )}
      >
        {state === "copied" ? (
          <Check className="h-3.5 w-3.5 text-stock-ok" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>Copy</span>
      </Button>
      <span
        role="status"
        aria-live="polite"
        data-testid="copy-barcode-status"
        className={cx("text-xs font-medium", state === "failed" ? "text-stock-out" : "text-stock-ok")}
      >
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : ""}
      </span>
    </span>
  );
}
