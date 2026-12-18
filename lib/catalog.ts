import rawProducts from "../data/products.json" with { type: "json" };

export type NutriScore = "A" | "B" | "C" | "D" | "E";

export type Aisle = "Pantry" | "Dairy & Plant-Based" | "Beverages" | "Bakery & Snacks";

export interface Product {
  barcode: string;
  name: string;
  brand: string;
  quantity: string;
  aisle: Aisle;
  nutriScore: NutriScore;
  allergens: string[];
  ingredients: string;
  imageUrl: string;
  supplier: string;
  unitCost: number;
  price: number;
  stock: number;
  reorderPoint: number;
}

export interface BasketItem {
  barcode: string;
  quantity: number;
}

const catalog = rawProducts as Product[];

export function getProducts(): Product[] {
  return catalog;
}

export function getProductByBarcode(barcode: string): Product | undefined {
  return catalog.find((product) => product.barcode === barcode);
}

export function getAisles(products: Product[] = catalog): string[] {
  return Array.from(new Set(products.map((product) => product.aisle)));
}

export function getSuppliers(products: Product[] = catalog): string[] {
  return Array.from(new Set(products.map((product) => product.supplier)));
}

export function isLowStock(product: Product): boolean {
  return product.stock <= product.reorderPoint;
}

export type StockStatus = "in" | "low" | "out";

/** In stock above the reorder point, low at or below it, out at zero (DESIGN.md §1). */
export function stockStatus(product: Product): StockStatus {
  if (product.stock <= 0) return "out";
  return isLowStock(product) ? "low" : "in";
}

export function grossMarginPct(product: Product): number {
  if (product.price <= 0) return 0;
  return Math.round(((product.price - product.unitCost) / product.price) * 100);
}

export function filterProducts(
  products: Product[],
  options: { aisle?: string; query?: string; lowStockOnly?: boolean; supplier?: string },
): Product[] {
  const normalizedQuery = options.query?.trim().toLowerCase() ?? "";

  return products.filter((product) => {
    if (options.aisle && options.aisle !== "All" && product.aisle !== options.aisle) {
      return false;
    }
    if (options.supplier && options.supplier !== "All" && product.supplier !== options.supplier) {
      return false;
    }
    if (options.lowStockOnly && !isLowStock(product)) {
      return false;
    }
    if (normalizedQuery) {
      const haystack = `${product.name} ${product.brand} ${product.aisle} ${product.barcode} ${product.supplier}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });
}

export function calculateBasketTotals(items: BasketItem[], products: Product[] = catalog): {
  itemCount: number;
  subtotal: number;
} {
  let itemCount = 0;
  let subtotal = 0;

  for (const item of items) {
    if (item.quantity <= 0) continue;
    const product = products.find((entry) => entry.barcode === item.barcode);
    if (!product) continue;
    itemCount += item.quantity;
    subtotal += product.price * item.quantity;
  }

  return {
    itemCount,
    subtotal: Math.round(subtotal * 100) / 100,
  };
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}
