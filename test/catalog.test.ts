import assert from "node:assert/strict";
import test from "node:test";
import {
  DIETARY_FILTERS,
  WEEKLY_SPECIAL,
  calculateBasketTotals,
  discountAmount,
  draftReorderPO,
  formatPrice,
  formatReorderPO,
  filterProducts,
  getAisles,
  getProductByBarcode,
  getProducts,
  grossMarginPct,
  isLowStock,
  isOnPromo,
  matchesDietaryFilters,
  sortInventory,
  sortProducts,
  stockStatus,
  suggestedReorderQty,
  type Product,
} from "../lib/catalog.ts";

test("catalog has unique barcodes, valid Nutri-Scores, and positive margins", () => {
  const products = getProducts();
  assert.ok(products.length >= 10);

  const seen = new Set<string>();
  const validScores = new Set(["A", "B", "C", "D", "E"]);

  for (const product of products) {
    assert.ok(!seen.has(product.barcode), `duplicate barcode: ${product.barcode}`);
    seen.add(product.barcode);
    assert.ok(validScores.has(product.nutriScore), `invalid nutriScore: ${product.nutriScore}`);
    assert.ok(product.price > product.unitCost, `non-positive margin for ${product.name}`);
    assert.ok(grossMarginPct(product) > 0);
  }
});

test("filterProducts supports aisle, text search, supplier, and low-stock filtering", () => {
  const products = getProducts();
  const aisles = getAisles(products);
  assert.ok(aisles.includes("Pantry"));

  const pantry = filterProducts(products, { aisle: "Pantry" });
  assert.ok(pantry.length > 0);
  assert.ok(pantry.every((product) => product.aisle === "Pantry"));

  const oatly = filterProducts(products, { query: "oatly" });
  assert.equal(oatly.length, 1);
  assert.equal(oatly[0]?.barcode, "7394376616228");

  const lowStock = filterProducts(products, { lowStockOnly: true });
  assert.ok(lowStock.length > 0);
  assert.ok(lowStock.every((product) => isLowStock(product)));
});

test("calculateBasketTotals sums quantities and rounds currency cleanly", () => {
  const spaghetti = getProductByBarcode("8076800195057");
  const water = getProductByBarcode("3068320114453");
  assert.ok(spaghetti && water);

  const totals = calculateBasketTotals([
    { barcode: spaghetti.barcode, quantity: 2 },
    { barcode: water.barcode, quantity: 3 },
    { barcode: "unknown-barcode", quantity: 5 },
  ]);

  assert.equal(totals.itemCount, 5);
  assert.equal(totals.subtotal, Math.round((spaghetti.price * 2 + water.price * 3) * 100) / 100);
  assert.equal(totals.savings, 0, "no promo, no savings");
  assert.equal(totals.total, totals.subtotal);
});

test("discountAmount takes a percent off to the cent and clamps the percent", () => {
  assert.equal(discountAmount(10, 20), 2);
  assert.equal(discountAmount(1.99, 20), 0.4); // 0.398 rounds up
  assert.equal(discountAmount(3.33, 20), 0.67); // 0.666
  assert.equal(discountAmount(5, 0), 0);
  assert.equal(discountAmount(5, -10), 0);
  assert.equal(discountAmount(5, 150), 5);
});

test("the Weekly Special is 20% off Pantry and applies only to Pantry products", () => {
  assert.deepEqual(WEEKLY_SPECIAL, { aisle: "Pantry", percentOff: 20 });
  const products = getProducts();
  const pantry = products.filter((product) => isOnPromo(product, WEEKLY_SPECIAL));
  assert.ok(pantry.length > 0);
  assert.ok(pantry.every((product) => product.aisle === "Pantry"));
  assert.equal(isOnPromo(pantry[0]!, null), false);
  assert.equal(isOnPromo(pantry[0]!, { aisle: "Pantry", percentOff: 0 }), false);
});

test("calculateBasketTotals discounts Pantry lines and reports subtotal, savings and total", () => {
  const base = getProducts()[0] as Product;
  const products: Product[] = [
    { ...base, barcode: "p1", aisle: "Pantry", price: 1.99 },
    { ...base, barcode: "p2", aisle: "Pantry", price: 3.5 },
    { ...base, barcode: "b1", aisle: "Beverages", price: 2.25 },
  ];
  const items = [
    { barcode: "p1", quantity: 3 }, // 5.97, 20% = 1.194 → 1.19
    { barcode: "p2", quantity: 1 }, // 3.50 → 0.70
    { barcode: "b1", quantity: 2 }, // 4.50, not on promo
    { barcode: "p2", quantity: 0 }, // ignored
  ];

  const totals = calculateBasketTotals(items, products, WEEKLY_SPECIAL);
  assert.deepEqual(totals, { itemCount: 6, subtotal: 13.97, savings: 1.89, total: 12.08 });

  const noPantry = calculateBasketTotals([{ barcode: "b1", quantity: 2 }], products, WEEKLY_SPECIAL);
  assert.deepEqual(noPantry, { itemCount: 2, subtotal: 4.5, savings: 0, total: 4.5 });

  assert.deepEqual(calculateBasketTotals([], products, WEEKLY_SPECIAL), {
    itemCount: 0,
    subtotal: 0,
    savings: 0,
    total: 0,
  });
});

test("stockStatus is in above the reorder point, low at or below it, out at zero", () => {
  const base = getProducts()[0] as Product;
  assert.equal(stockStatus({ ...base, stock: 21, reorderPoint: 20 }), "in");
  assert.equal(stockStatus({ ...base, stock: 20, reorderPoint: 20 }), "low");
  assert.equal(stockStatus({ ...base, stock: 1, reorderPoint: 20 }), "low");
  assert.equal(stockStatus({ ...base, stock: 0, reorderPoint: 20 }), "out");
});

test("dietary filters keep Nutri-Score A–B and drop products with the excluded allergens", () => {
  const products = getProducts();

  const nutri = filterProducts(products, { dietary: ["nutri-ab"] });
  assert.ok(nutri.length > 0 && nutri.length < products.length);
  assert.ok(nutri.every((product) => product.nutriScore === "A" || product.nutriScore === "B"));

  const glutenFree = filterProducts(products, { dietary: ["gluten-free"] });
  assert.ok(glutenFree.length > 0 && glutenFree.length < products.length);
  assert.ok(glutenFree.every((product) => !product.allergens.includes("gluten")));

  const dairyFree = filterProducts(products, { dietary: ["dairy-free"] });
  assert.ok(dairyFree.length > 0 && dairyFree.length < products.length);
  assert.ok(dairyFree.every((product) => !product.allergens.includes("milk")));

  const nutFree = filterProducts(products, { dietary: ["nut-free"] });
  assert.ok(nutFree.length > 0 && nutFree.length < products.length);
  assert.ok(
    nutFree.every((product) => !product.allergens.includes("nuts") && !product.allergens.includes("peanuts")),
  );
});

test("nut-free excludes peanuts as well as tree nuts", () => {
  const base = getProducts()[0] as Product;
  assert.equal(matchesDietaryFilters({ ...base, allergens: ["peanuts"] }, ["nut-free"]), false);
  assert.equal(matchesDietaryFilters({ ...base, allergens: ["nuts"] }, ["nut-free"]), false);
  assert.equal(matchesDietaryFilters({ ...base, allergens: ["milk"] }, ["nut-free"]), true);
});

test("dietary filters combine with each other (all must match) and with aisle + search", () => {
  const products = getProducts();
  const all = DIETARY_FILTERS.map((filter) => filter.id);

  const strict = filterProducts(products, { dietary: all });
  assert.deepEqual(
    strict,
    products.filter((product) => DIETARY_FILTERS.every((filter) => filter.test(product))),
  );

  const pantryGlutenFree = filterProducts(products, { aisle: "Pantry", dietary: ["gluten-free"] });
  assert.ok(pantryGlutenFree.length > 0);
  assert.ok(
    pantryGlutenFree.every((product) => product.aisle === "Pantry" && !product.allergens.includes("gluten")),
  );

  // Oatly is dairy-free, so searching for it with Dairy-free on still finds it.
  assert.deepEqual(
    filterProducts(products, { query: "oatly", dietary: ["dairy-free"] }).map((product) => product.barcode),
    ["7394376616228"],
  );
  // Barilla pesto has milk: search + Dairy-free leaves nothing.
  assert.equal(filterProducts(products, { query: "pesto", dietary: ["dairy-free"] }).length, 0);

  // No dietary filters is the same as not passing the option.
  assert.deepEqual(filterProducts(products, { dietary: [] }), products);
});

test("sortProducts orders by price either way and by Nutri-Score, keeping catalog order for ties", () => {
  const products = getProducts();
  assert.deepEqual(sortProducts(products, "featured"), products);
  assert.notEqual(sortProducts(products, "featured"), products, "returns a copy");

  const asc = sortProducts(products, "price-asc").map((product) => product.price);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  const desc = sortProducts(products, "price-desc").map((product) => product.price);
  assert.deepEqual(desc, [...desc].sort((a, b) => b - a));

  const byScore = sortProducts(products, "nutri-score");
  assert.deepEqual(
    byScore.map((product) => product.nutriScore),
    products.map((product) => product.nutriScore).sort(),
  );
  const aGrades = products.filter((product) => product.nutriScore === "A");
  assert.deepEqual(byScore.slice(0, aGrades.length), aGrades, "ties keep catalog order");
});

test("sortInventory sorts by stock, retail price and gross margin in both directions", () => {
  const products = getProducts();
  for (const [key, value] of [
    ["stock", (product: Product) => product.stock],
    ["price", (product: Product) => product.price],
    ["margin", grossMarginPct],
  ] as const) {
    const asc = sortInventory(products, key, "asc").map(value);
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b), `${key} ascending`);
    const desc = sortInventory(products, key, "desc").map(value);
    assert.deepEqual(desc, [...desc].sort((a, b) => b - a), `${key} descending`);
  }
  assert.equal(products[0], getProducts()[0], "leaves the input alone");
});

test("suggestedReorderQty refills to twice the reorder point, and never less than one reorder point", () => {
  const base = getProducts()[0] as Product;
  assert.equal(suggestedReorderQty({ ...base, stock: 9, reorderPoint: 15 }), 21);
  assert.equal(suggestedReorderQty({ ...base, stock: 0, reorderPoint: 15 }), 30);
  assert.equal(suggestedReorderQty({ ...base, stock: 15, reorderPoint: 15 }), 15);
  // Above twice the reorder point the formula would go negative; the floor keeps one reorder point.
  assert.equal(suggestedReorderQty({ ...base, stock: 40, reorderPoint: 15 }), 15);
});

test("draftReorderPO groups low-stock SKUs by supplier with quantities and estimated cost", () => {
  const base = getProducts()[0] as Product;
  const sku = (barcode: string, supplier: string, stock: number, reorderPoint: number, unitCost: number) =>
    ({ ...base, barcode, name: `SKU ${barcode}`, supplier, stock, reorderPoint, unitCost }) as Product;
  const po = draftReorderPO([
    sku("1", "Acme", 9, 15, 2.15), // 21 × 2.15 = 45.15
    sku("2", "Beta", 50, 10, 1), // healthy: left out
    sku("3", "Beta", 0, 10, 0.95), // 20 × 0.95 = 19.00
    sku("4", "Acme", 7, 16, 1.65), // 25 × 1.65 = 41.25
  ]);
  assert.deepEqual(
    po.groups.map((group) => [group.supplier, group.lines.map((line) => [line.barcode, line.qty, line.cost]), group.total]),
    [
      ["Acme", [["1", 21, 45.15], ["4", 25, 41.25]], 86.4],
      ["Beta", [["3", 20, 19]], 19],
    ],
  );
  assert.equal(po.units, 66);
  assert.equal(po.total, 105.4);

  const text = formatReorderPO(po);
  assert.match(text, /^Reorder PO/);
  assert.ok(text.includes("Supplier: Acme"));
  assert.ok(text.includes(`- SKU 1 (${base.brand}, EAN 1): 21 × ${formatPrice(2.15)} = ${formatPrice(45.15)}`));
  assert.ok(text.includes(`Subtotal: ${formatPrice(86.4)}`));
  assert.ok(text.endsWith(`Estimated total: ${formatPrice(105.4)} (66 units)`));
});

test("draftReorderPO covers every low-stock SKU in the catalog and nothing else", () => {
  const products = getProducts();
  const po = draftReorderPO(products);
  const barcodes = po.groups.flatMap((group) => group.lines.map((line) => line.barcode)).sort();
  assert.deepEqual(barcodes, products.filter(isLowStock).map((product) => product.barcode).sort());
  assert.ok(po.groups.every((group) => group.lines.length > 0));
  assert.equal(formatReorderPO(draftReorderPO([])), "Reorder PO\n\nNo low-stock SKUs to reorder.");
});
