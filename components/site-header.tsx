"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PackageCheck, ShoppingBasket, Store } from "lucide-react";
import { useBasket } from "@/components/basket-context";
import { formatPrice } from "@/lib/catalog";

export function SiteHeader() {
  const pathname = usePathname();
  const { itemCount, subtotal, openBasket } = useBasket();
  const isOps = pathname.startsWith("/ops");

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-neutral-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-xs font-bold text-white">
              AE
            </span>
            <span>AE Market</span>
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                !isOps
                  ? "bg-neutral-100 text-neutral-950"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              Storefront
            </Link>
            <Link
              href="/ops"
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                isOps
                  ? "bg-neutral-100 text-neutral-950"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              }`}
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Store Ops
            </Link>
          </nav>
        </div>

        <button
          type="button"
          onClick={openBasket}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 shadow-2xs transition hover:border-neutral-300 hover:bg-neutral-50"
        >
          <ShoppingBasket className="h-4 w-4 text-neutral-700" />
          <span>Basket</span>
          <span className="rounded-full bg-neutral-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
            {itemCount}
          </span>
          {subtotal > 0 && (
            <span className="hidden font-mono text-xs text-neutral-500 sm:inline">
              {formatPrice(subtotal)}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
