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
        </BasketProvider>
      </body>
    </html>
  );
}
