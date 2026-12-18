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

export type DietaryFilter = "nutri-ab" | "gluten-free" | "dairy-free" | "nut-free";

/** Storefront quick filters, in display order. `label` is the chip's accessible name. */
export const DIETARY_FILTERS: ReadonlyArray<{
  id: DietaryFilter;
  label: string;
  test: (product: Product) => boolean;
}> = [
  {
    id: "nutri-ab",
    label: "Nutri-Score A & B only",
    test: (product) => product.nutriScore === "A" || product.nutriScore === "B",
  },
  { id: "gluten-free", label: "Gluten-free", test: (product) => !product.allergens.includes("gluten") },
  { id: "dairy-free", label: "Dairy-free", test: (product) => !product.allergens.includes("milk") },
  {
    id: "nut-free",
    label: "Nut-free",
    test: (product) => !product.allergens.includes("nuts") && !product.allergens.includes("peanuts"),
  },
];

/** True when the product passes every given dietary filter (all of them, not any). */
export function matchesDietaryFilters(product: Product, filters: readonly DietaryFilter[]): boolean {
  return filters.every((id) => DIETARY_FILTERS.find((filter) => filter.id === id)?.test(product) ?? true);
}

export function filterProducts(
  products: Product[],
  options: {
    aisle?: string;
    query?: string;
    lowStockOnly?: boolean;
    supplier?: string;
    dietary?: readonly DietaryFilter[];
  },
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
    if (options.dietary?.length && !matchesDietaryFilters(product, options.dietary)) {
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

export type ProductSort = "featured" | "price-asc" | "price-desc" | "nutri-score";

/** Storefront sort options, in display order. */
export const PRODUCT_SORTS: ReadonlyArray<{ id: ProductSort; label: string }> = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "nutri-score", label: "Best Nutri-Score" },
];

/**
 * Sorts a copy of `products` for the storefront. "featured" keeps catalog order, and ties
 * in the other sorts keep it too (Array.prototype.sort is stable).
 */
export function sortProducts(products: readonly Product[], sort: ProductSort): Product[] {
  const sorted = [...products];
  switch (sort) {
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "nutri-score":
      // "A" < "B" < … < "E", so the healthiest come first.
      return sorted.sort((a, b) => a.nutriScore.localeCompare(b.nutriScore));
    default:
      return sorted;
  }
}

export type InventorySortKey = "stock" | "price" | "margin";
export type SortDirection = "asc" | "desc";

/** Sorts a copy of `products` for the ops table by stock, retail price or gross margin. */
export function sortInventory(
  products: readonly Product[],
  key: InventorySortKey,
  direction: SortDirection,
): Product[] {
  const value = (product: Product) =>
    key === "stock" ? product.stock : key === "price" ? product.price : grossMarginPct(product);
  const sign = direction === "asc" ? 1 : -1;
  return [...products].sort((a, b) => sign * (value(a) - value(b)));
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
