"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PackageCheck, ShoppingBasket, Store } from "lucide-react";
import { DrawerTrigger } from "@ui-sdk/react/drawer";
import { useBasket } from "@/components/basket-context";
import { formatPrice } from "@/lib/catalog";
import { cx, focusRing } from "@/lib/ui";

function NavLink({
  href,
  active,
  icon: Icon,
  children,
}: {
  href: string;
  active: boolean;
  icon: typeof Store;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx(
        "inline-flex h-8 items-center gap-1.5 rounded-md px-3 font-medium transition-colors",
        active ? "bg-neutral-100 text-ink" : "text-ink-muted hover:bg-neutral-100 hover:text-ink",
        focusRing,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {children}
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const { itemCount, subtotal } = useBasket();
  const isOps = pathname.startsWith("/ops");

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className={cx("flex items-center gap-2 rounded-md font-semibold tracking-tight text-ink", focusRing)}
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-md bg-ink text-xs font-bold text-white"
            >
              AE
            </span>
            <span>AE Market</span>
          </Link>

          <nav aria-label="Main" className="flex items-center gap-1 text-sm">
            <NavLink href="/" active={!isOps} icon={Store}>
              Storefront
            </NavLink>
            <NavLink href="/ops" active={isOps} icon={PackageCheck}>
              Store Ops
            </NavLink>
          </nav>
        </div>

        <DrawerTrigger
          aria-label={`Open basket, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
          className={cx(
            "inline-flex h-8 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-sm font-medium text-ink shadow-2xs transition-colors hover:bg-neutral-50",
            focusRing,
          )}
        >
          <ShoppingBasket className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <span>Basket</span>
          <span className="rounded-full bg-ink px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
            {itemCount}
          </span>
          {subtotal > 0 && (
            <span className="hidden font-mono text-xs text-ink-muted tabular-nums sm:inline">
              {formatPrice(subtotal)}
            </span>
          )}
        </DrawerTrigger>
      </div>
    </header>
  );
}
