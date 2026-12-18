import type { Metadata } from "next";
import Link from "next/link";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { AgentBridge } from "@/components/agent-bridge";
import { BasketProvider } from "@/components/basket-context";
import { AppToastRegion } from "@/components/basket-toast";
import { SiteHeader } from "@/components/site-header";
import { getProducts } from "@/lib/catalog";
import { focusRing } from "@/lib/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "AE Market — Supermarket Storefront & Operations",
  description:
    "Minimal supermarket storefront and store/supplier back-office seeded with Open Food Facts data.",
};

const footerLink = `rounded underline-offset-2 hover:text-ink hover:underline ${focusRing}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const products = getProducts();

  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans text-ink antialiased selection:bg-ink selection:text-white">
        <a
          href="#main"
          className={`sr-only rounded-lg bg-ink px-3 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 ${focusRing}`}
        >
          Skip to content
        </a>
        <AgentBridge />
        <BasketProvider products={products}>
          <SiteHeader />
          <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            {children}
          </main>
          <footer className="mt-12 border-t border-neutral-200 bg-white">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p>
                AE Market <span className="font-mono">v0.2.0</span> · Seeded with{" "}
                <a
                  href="https://world.openfoodfacts.org/"
                  target="_blank"
                  rel="noreferrer"
                  className={`underline ${footerLink}`}
                >
                  Open Food Facts
                </a>{" "}
                · Managed by <span className="font-mono text-ink">ae-factory</span>
              </p>
              <div className="flex items-center gap-4 font-mono">
                <Link href="/ops" className={footerLink}>
                  /ops
                </Link>
                <a href="/api/products" className={footerLink}>
                  /api/products
                </a>
              </div>
            </div>
          </footer>
          <AppToastRegion />
        </BasketProvider>
      </body>
    </html>
  );
}
