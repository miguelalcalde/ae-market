import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { stockStatus, type Product } from "@/lib/catalog";

const STYLES = {
  in: "bg-stock-ok-bg text-stock-ok",
  low: "bg-stock-low-bg text-stock-low",
  out: "bg-stock-out-bg text-stock-out",
} as const;

const ICONS = { in: CheckCircle2, low: AlertTriangle, out: XCircle } as const;

/** Stock state in words and color (never color alone), from lib/catalog's stockStatus. */
export function StockBadge({
  product,
  variant = "shopper",
}: {
  product: Product;
  variant?: "shopper" | "detail" | "ops";
}) {
  const status = stockStatus(product);
  const Icon = ICONS[status];

  const text = {
    shopper: { in: "In stock", low: `Only ${product.stock} left`, out: "Out of stock" },
    detail: {
      in: `In stock — ${product.stock} on shelf`,
      low: `Low stock — ${product.stock} on shelf`,
      out: "Out of stock",
    },
    ops: { in: "Healthy", low: "Reorder", out: "Out of stock" },
  }[variant][status];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {text}
    </span>
  );
}
