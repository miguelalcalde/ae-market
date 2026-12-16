import { NextResponse } from "next/server";
import { filterProducts, getProducts, grossMarginPct, isLowStock } from "@/lib/catalog";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const aisle = searchParams.get("aisle") ?? undefined;
  const query = searchParams.get("q") ?? undefined;
  const supplier = searchParams.get("supplier") ?? undefined;
  const lowStockOnly = searchParams.get("lowStock") === "true";

  const filtered = filterProducts(getProducts(), {
    aisle,
    query,
    supplier,
    lowStockOnly,
  }).map((product) => ({
    ...product,
    lowStock: isLowStock(product),
    grossMarginPct: grossMarginPct(product),
  }));

  return NextResponse.json({
    count: filtered.length,
    products: filtered,
  });
}
