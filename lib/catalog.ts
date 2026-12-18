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

export interface Promo {
  /** Aisle whose items get the discount. */
  aisle: Aisle;
  /** Whole percent off, 0–100. */
  percentOff: number;
}

/** This week's storefront special: 20% off everything in Pantry. */
export const WEEKLY_SPECIAL: Promo = { aisle: "Pantry", percentOff: 20 };

function roundCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function isOnPromo(product: Product, promo: Promo | null | undefined): boolean {
  return !!promo && promo.percentOff > 0 && product.aisle === promo.aisle;
}

/** What `amount` is worth off at `percentOff`, rounded to the cent and clamped to 0–100%. */
export function discountAmount(amount: number, percentOff: number): number {
  const pct = Math.min(Math.max(percentOff, 0), 100);
  return roundCents((amount * pct) / 100);
}

export interface BasketTotals {
  itemCount: number;
  /** Before any promo. */
  subtotal: number;
  /** Taken off by the promo; 0 without one. */
  savings: number;
  /** What the customer pays: subtotal − savings. */
  total: number;
}

/**
 * Sums the basket. With a `promo`, items in its aisle are discounted: the discount is taken
 * on each line's total and rounded to the cent, so savings match what the lines show.
 */
export function calculateBasketTotals(
  items: BasketItem[],
  products: Product[] = catalog,
  promo: Promo | null = null,
): BasketTotals {
  let itemCount = 0;
  let subtotal = 0;
  let savings = 0;

  for (const item of items) {
    if (item.quantity <= 0) continue;
    const product = products.find((entry) => entry.barcode === item.barcode);
    if (!product) continue;
    const line = product.price * item.quantity;
    itemCount += item.quantity;
    subtotal += line;
    if (promo && isOnPromo(product, promo)) savings += discountAmount(line, promo.percentOff);
  }

  subtotal = roundCents(subtotal);
  savings = roundCents(savings);
  return { itemCount, subtotal, savings, total: roundCents(subtotal - savings) };
}

/**
 * How many units to order for a low-stock SKU: enough to get back to twice the reorder point,
 * and never less than one reorder point's worth.
 */
export function suggestedReorderQty(product: Product): number {
  return Math.max(product.reorderPoint * 2 - product.stock, product.reorderPoint);
}

export interface ReorderLine {
  barcode: string;
  name: string;
  brand: string;
  stock: number;
  reorderPoint: number;
  unitCost: number;
  qty: number;
  /** unitCost × qty, rounded to the cent. */
  cost: number;
}

export interface ReorderGroup {
  supplier: string;
  lines: ReorderLine[];
  /** Sum of the lines' cost. */
  total: number;
}

export interface ReorderPO {
  groups: ReorderGroup[];
  /** Units across every supplier. */
  units: number;
  /** Estimated cost across every supplier. */
  total: number;
}

/**
 * Drafts a reorder PO for the low-stock SKUs in `products`, grouped by supplier in the
 * order suppliers first appear, with each SKU's suggested quantity and estimated cost.
 */
export function draftReorderPO(products: readonly Product[]): ReorderPO {
  const bySupplier = new Map<string, ReorderGroup>();
  for (const product of products) {
    if (!isLowStock(product)) continue;
    const qty = suggestedReorderQty(product);
    const line: ReorderLine = {
      barcode: product.barcode,
      name: product.name,
      brand: product.brand,
      stock: product.stock,
      reorderPoint: product.reorderPoint,
      unitCost: product.unitCost,
      qty,
      cost: roundCents(product.unitCost * qty),
    };
    const group = bySupplier.get(product.supplier) ?? { supplier: product.supplier, lines: [], total: 0 };
    group.lines.push(line);
    group.total = roundCents(group.total + line.cost);
    bySupplier.set(product.supplier, group);
  }
  const groups = Array.from(bySupplier.values());
  return {
    groups,
    units: groups.reduce((sum, group) => sum + group.lines.reduce((n, line) => n + line.qty, 0), 0),
    total: roundCents(groups.reduce((sum, group) => sum + group.total, 0)),
  };
}

/** The PO as plain text, one section per supplier, for pasting into an email to suppliers. */
export function formatReorderPO(po: ReorderPO): string {
  if (po.groups.length === 0) return "Reorder PO\n\nNo low-stock SKUs to reorder.";
  const sections = po.groups.map((group) =>
    [
      `Supplier: ${group.supplier}`,
      ...group.lines.map(
        (line) =>
          `- ${line.name} (${line.brand}, EAN ${line.barcode}): ${line.qty} × ${formatPrice(line.unitCost)} = ${formatPrice(line.cost)}`,
      ),
      `Subtotal: ${formatPrice(group.total)}`,
    ].join("\n"),
  );
  return ["Reorder PO", ...sections, `Estimated total: ${formatPrice(po.total)} (${po.units} units)`].join("\n\n");
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}
