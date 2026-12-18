import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateBasketTotals,
  filterProducts,
  getAisles,
  getProductByBarcode,
  getProducts,
  grossMarginPct,
  isLowStock,
  stockStatus,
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
});

test("stockStatus is in above the reorder point, low at or below it, out at zero", () => {
  const base = getProducts()[0] as Product;
  assert.equal(stockStatus({ ...base, stock: 21, reorderPoint: 20 }), "in");
  assert.equal(stockStatus({ ...base, stock: 20, reorderPoint: 20 }), "low");
  assert.equal(stockStatus({ ...base, stock: 1, reorderPoint: 20 }), "low");
  assert.equal(stockStatus({ ...base, stock: 0, reorderPoint: 20 }), "out");
});
