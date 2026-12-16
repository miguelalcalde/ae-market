import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { BasketProvider } from "@/components/basket-context";
import { SiteHeader } from "@/components/site-header";
import { getProducts } from "@/lib/catalog";
import "./globals.css";

export const metadata: Metadata = {
  title: "AE Market — Supermarket Storefront & Operations",
  description:
    "Minimal supermarket storefront and store/supplier back-office seeded with Open Food Facts data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const products = getProducts();

  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans antialiased selection:bg-neutral-900 selection:text-white">
        <BasketProvider products={products}>
          <SiteHeader />
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
          <footer className="mt-12 border-t border-neutral-200 bg-white">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p>
                AE Market <span className="font-mono text-neutral-400">v0.1.1</span> · Seeded with{" "}
                <a
                  href="https://world.openfoodfacts.org/"
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-neutral-800"
                >
                  Open Food Facts
                </a>{" "}
                · Managed by <span className="font-mono text-neutral-700">ae-factory</span>
              </p>
              <div className="flex items-center gap-4 font-mono">
                <a href="/ops" className="hover:text-neutral-900">
                  /ops
                </a>
                <a href="/api/products" className="hover:text-neutral-900">
                  /api/products
                </a>
              </div>
            </div>
          </footer>
        </BasketProvider>
      </body>
    </html>
  );
}
