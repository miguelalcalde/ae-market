// Proves an agent can run the storefront and store ops through ui-sdk's bridge alone:
// agent.snapshot() to read the page, agent.act() to search, filter, add to basket and
// place an order (which waits for the person through data-agent-confirm).
import { window } from "./dom.ts";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createRoot, type Root } from "react-dom/client";
import { AgentBridge } from "../components/agent-bridge.tsx";
import { BasketProvider } from "../components/basket-context.tsx";
import { AppToastRegion } from "../components/basket-toast.tsx";
import { COPIED_MS, CopyBarcodeButton } from "../components/copy-barcode-button.tsx";
import { OpsTable } from "../components/ops-table.tsx";
import { PO_COPIED_MS } from "../components/reorder-po-dialog.tsx";
import { SiteHeader } from "../components/site-header.tsx";
import { Storefront } from "../components/storefront.tsx";
import { ProductActions } from "../components/product-actions.tsx";
import { toast } from "@ui-sdk/react/toast";
import {
  DIETARY_FILTERS,
  WEEKLY_SPECIAL,
  calculateBasketTotals,
  draftReorderPO,
  filterProducts,
  formatPrice,
  formatReorderPO,
  getAisles,
  getProducts,
  getSuppliers,
  isLowStock,
  sortInventory,
  sortProducts,
} from "../lib/catalog.ts";

type Agent = NonNullable<typeof window.agent>;
type Snapshot = ReturnType<Agent["snapshot"]>;

const products = getProducts();
const aisles = getAisles(products);
const suppliers = getSuppliers(products);

let confirmAnswer = false;
const confirmations: string[] = [];
window.confirm = (message?: string) => {
  confirmations.push(String(message));
  return confirmAnswer;
};

let container: HTMLDivElement;
let root: Root;

async function mount(page: React.ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  root.render(
    <BasketProvider products={products}>
      <AgentBridge />
      <SiteHeader />
      <main id="main">{page}</main>
      <AppToastRegion />
    </BasketProvider>,
  );
  for (let tries = 0; !window.agent && tries < 100; tries++) await settle();
  await settle();
}

/** Lets React commit and effects run. */
function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function unmount() {
  toast.dismiss();
  await settle();
  root.unmount();
  await settle();
  container.remove();
}

function agent(): Agent {
  assert.ok(window.agent, "AgentBridge should expose the bridge as window.agent");
  return window.agent;
}

async function run(steps: Array<{ ref: string; action: string; args?: unknown[] }>) {
  const result = await agent().act({ steps });
  await settle();
  return result;
}

function labels(snapshot: Snapshot): string[] {
  return snapshot.flatMap((entry) => (entry.label ? [entry.label] : []));
}

function find(snapshot: Snapshot, label: string) {
  const entry = snapshot.find((item) => item.label === label);
  assert.ok(entry, `snapshot has no control named "${label}"; it has: ${labels(snapshot).join(", ")}`);
  return entry;
}

/** Labels of the controls on the page now, leaving out ones the bridge remembers as gone. */
function onPage(snapshot: Snapshot): string[] {
  return snapshot.flatMap((entry) => (entry.label && !entry.offPage ? [entry.label] : []));
}

/** Product names on the storefront grid, in order. */
function shownProducts(): string[] {
  return Array.from(container.querySelectorAll("main article h2")).map(
    (node) => node.textContent?.trim() ?? "",
  );
}

function assertUniqueNames(snapshot: Snapshot) {
  const names = labels(snapshot);
  const dupes = names.filter((name, index) => names.indexOf(name) !== index);
  assert.deepEqual(dupes, [], `control names must be unique on the page: ${dupes.join(", ")}`);
}

describe("storefront is agent-operable", () => {
  before(() => mount(<Storefront products={products} aisles={aisles} />));
  after(unmount);

  test("snapshot lists every control with a unique, specific name", () => {
    const snapshot = agent().snapshot();
    assertUniqueNames(snapshot);

    assert.equal(find(snapshot, "Search products").component, "input");
    find(snapshot, "Filter by aisle");
    find(snapshot, "Show all aisles");
    for (const aisle of aisles) find(snapshot, `Show ${aisle}`);
    find(snapshot, "Dietary filters");
    for (const filter of DIETARY_FILTERS) assert.equal(find(snapshot, filter.label).component, "toggle");
    assert.ok(!labels(snapshot).includes("Reset filters"), "Reset filters shows only while a filter is on");
    for (const product of products) {
      const add = find(snapshot, `Add ${product.name} to basket`);
      assert.ok(add.actions.includes("press"), `${add.label} should be pressable`);
    }
    find(snapshot, "Open basket, 0 items");
    assert.equal(find(snapshot, "Shop Pantry specials").component, "button");
    assert.equal(find(snapshot, "Dismiss Weekly Specials banner").component, "button");
    const sort = find(snapshot, "Sort products");
    assert.equal(sort.component, "select");
    assert.equal(sort.value, "featured");
  });

  test("agent sorts the grid by price and Nutri-Score, then back to featured", async () => {
    const names = (sort: Parameters<typeof sortProducts>[1]) =>
      sortProducts(products, sort).map((product) => product.name);

    for (const sort of ["price-asc", "price-desc", "nutri-score"] as const) {
      const result = await run([{ ref: "Sort products", action: "setValue", args: [sort] }]);
      assert.equal(result.ok, true, JSON.stringify(result.error));
      assert.deepEqual(shownProducts(), names(sort), sort);
      assert.equal(find(agent().snapshot(), "Sort products").value, sort);
    }

    // Sorting applies to the filtered grid too.
    const pantry = await run([
      { ref: "Sort products", action: "setValue", args: ["price-desc"] },
      { ref: "Filter by aisle", action: "setValue", args: ["Pantry"] },
    ]);
    assert.equal(pantry.ok, true, JSON.stringify(pantry.error));
    assert.deepEqual(
      shownProducts(),
      sortProducts(filterProducts(products, { aisle: "Pantry" }), "price-desc").map((p) => p.name),
    );

    const reset = await run([
      { ref: "Filter by aisle", action: "setValue", args: ["All"] },
      { ref: "Sort products", action: "setValue", args: ["featured"] },
    ]);
    assert.equal(reset.ok, true, JSON.stringify(reset.error));
    assert.deepEqual(shownProducts(), names("featured"));
  });

  test("agent searches the catalog", async () => {
    const result = await run([{ ref: "Search products", action: "setValue", args: ["oatly"] }]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    assert.deepEqual(shownProducts(), ["Barista Edition Oat Drink"]);

    const cleared = await run([{ ref: "Search products", action: "setValue", args: [""] }]);
    assert.equal(cleared.ok, true, JSON.stringify(cleared.error));
    assert.equal(shownProducts().length, products.length);
  });

  test("agent filters by aisle", async () => {
    const result = await run([{ ref: "Filter by aisle", action: "setValue", args: ["Pantry"] }]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    const pantry = filterProducts(products, { aisle: "Pantry" }).map((product) => product.name);
    assert.deepEqual(shownProducts(), pantry);
    assert.deepEqual(find(agent().snapshot(), "Filter by aisle").value, ["Pantry"]);

    const reset = await run([{ ref: "Filter by aisle", action: "setValue", args: ["All"] }]);
    assert.equal(reset.ok, true, JSON.stringify(reset.error));
    assert.equal(shownProducts().length, products.length);
  });

  test("agent shops Pantry specials from the Weekly Specials banner", async () => {
    // Filters set beforehand give way, so the button lands on the whole Pantry aisle.
    const result = await run([
      { ref: "Search products", action: "setValue", args: ["cola"] },
      { ref: "Shop Pantry specials", action: "press" },
    ]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    const pantry = filterProducts(products, { aisle: "Pantry" }).map((product) => product.name);
    assert.deepEqual(shownProducts(), pantry);
    const snapshot = agent().snapshot();
    assert.deepEqual(find(snapshot, "Filter by aisle").value, ["Pantry"]);
    assert.equal(find(snapshot, "Search products").value, "");

    const reset = await run([{ ref: "Filter by aisle", action: "setValue", args: ["All"] }]);
    assert.equal(reset.ok, true, JSON.stringify(reset.error));
    assert.equal(shownProducts().length, products.length);
  });

  test("agent combines dietary chips with an aisle, then resets every filter", async () => {
    const result = await run([
      { ref: "Filter by aisle", action: "setValue", args: ["Dairy & Plant-Based"] },
      { ref: "Dairy-free", action: "setPressed", args: [true] },
      { ref: "Nut-free", action: "setPressed", args: [true] },
    ]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    const expected = filterProducts(products, {
      aisle: "Dairy & Plant-Based",
      dietary: ["dairy-free", "nut-free"],
    }).map((product) => product.name);
    assert.deepEqual(expected, ["Barista Edition Oat Drink"]);
    assert.deepEqual(shownProducts(), expected);
    assert.deepEqual(find(agent().snapshot(), "Dietary filters").value, ["dairy-free", "nut-free"]);

    const reset = await run([{ ref: "Reset filters", action: "press" }]);
    assert.equal(reset.ok, true, JSON.stringify(reset.error));
    assert.equal(shownProducts().length, products.length);
    const snapshot = agent().snapshot();
    assert.deepEqual(find(snapshot, "Filter by aisle").value, ["All"]);
    assert.deepEqual(find(snapshot, "Dietary filters").value, []);
    assert.ok(!labels(snapshot).includes("Reset filters"));
  });

  test("agent adds products to the basket", async () => {
    const result = await run([
      { ref: "Add Spaghetti Nº5 to basket", action: "press" },
      { ref: "Add Coca-Cola Zero Sugar to basket", action: "press" },
    ]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    find(agent().snapshot(), "Open basket, 2 items");
  });

  test("adding shows one bottom-right toast whose View basket opens the basket", async () => {
    const region = document.querySelector('[data-slot="toast-region"]');
    assert.ok(region, "the layout's ToastRegion is on the page");
    assert.equal(region.getAttribute("data-side"), "bottom");
    assert.equal(region.getAttribute("data-align"), "end");
    // Each add updates the one toast in place, so it names the latest product and names stay unique.
    const toasts = document.querySelectorAll('[data-slot="toast"]:not([data-ending-style])');
    assert.equal(toasts.length, 1);
    assert.equal(toasts[0].querySelector('[data-slot="toast-title"]')?.textContent, "Added Coca-Cola Zero Sugar to basket");

    const snapshot = agent().snapshot();
    assertUniqueNames(snapshot);
    const notice = find(snapshot, "Added Coca-Cola Zero Sugar to basket");
    assert.equal(notice.component, "toast");
    assert.ok(notice.actions.includes("press"));
    assert.deepEqual(notice.buttons, ["View basket", "Dismiss basket notification"]);

    const viewed = await run([{ ref: "Added Coca-Cola Zero Sugar to basket", action: "press", args: ["View basket"] }]);
    assert.equal(viewed.ok, true, JSON.stringify(viewed.error));
    assert.equal(find(agent().snapshot(), "Basket").open, true);
    await settle();
    assert.equal(
      document.querySelectorAll('[data-slot="toast"]:not([data-ending-style])').length,
      0,
      "View basket dismisses the toast",
    );

    const closed = await run([{ ref: "Close basket", action: "press" }]);
    assert.equal(closed.ok, true, JSON.stringify(closed.error));
  });

  test("a product in the basket swaps its Add button for a quantity stepper", async () => {
    let snapshot = agent().snapshot();
    assertUniqueNames(snapshot);
    assert.ok(!labels(snapshot).includes("Add Spaghetti Nº5 to basket"), "Add gives way to the stepper");
    const stepper = find(snapshot, "Quantity of Spaghetti Nº5");
    assert.equal(stepper.value, 1);
    for (const action of ["setValue", "increment", "decrement"]) {
      assert.ok(stepper.actions.includes(action), `the stepper should take ${action}`);
    }
    find(snapshot, "Add Pesto alla Genovese to basket");

    const stepped = await run([
      { ref: "Quantity of Spaghetti Nº5", action: "increment" },
      { ref: "Quantity of Spaghetti Nº5", action: "increment" },
      { ref: "Quantity of Spaghetti Nº5", action: "decrement" },
    ]);
    assert.equal(stepped.ok, true, JSON.stringify(stepped.error));
    snapshot = agent().snapshot();
    assert.equal(find(snapshot, "Quantity of Spaghetti Nº5").value, 2);
    find(snapshot, "Open basket, 3 items");

    const typed = await run([{ ref: "Quantity of Coca-Cola Zero Sugar", action: "setValue", args: [4] }]);
    assert.equal(typed.ok, true, JSON.stringify(typed.error));
    find(agent().snapshot(), "Open basket, 6 items");

    // At 1 the minus becomes Remove, which takes the item out and brings Add back.
    const one = await run([{ ref: "Quantity of Coca-Cola Zero Sugar", action: "setValue", args: [1] }]);
    assert.equal(one.ok, true, JSON.stringify(one.error));
    assert.equal(find(agent().snapshot(), "Quantity of Coca-Cola Zero Sugar").value, 1);
    const removed = await run([{ ref: "Remove Coca-Cola Zero Sugar from basket", action: "press" }]);
    assert.equal(removed.ok, true, JSON.stringify(removed.error));
    snapshot = agent().snapshot();
    assertUniqueNames(snapshot.filter((entry) => !entry.offPage));
    assert.ok(!onPage(snapshot).includes("Quantity of Coca-Cola Zero Sugar"), "Remove takes the item out");
    find(snapshot, "Add Coca-Cola Zero Sugar to basket");
    find(snapshot, "Open basket, 2 items");

    const back = await run([{ ref: "Add Coca-Cola Zero Sugar to basket", action: "press" }]);
    assert.equal(back.ok, true, JSON.stringify(back.error));
    find(agent().snapshot(), "Open basket, 3 items");
  });

  test("placing an order waits for the person (data-agent-confirm)", async () => {
    const opened = await run([
      { ref: "Open basket", action: "press" },
      { ref: "Place order", action: "press" },
    ]);
    assert.equal(opened.ok, true, JSON.stringify(opened.error));

    const dialog = find(agent().snapshot(), "Place this demo order?");
    assert.equal(dialog.component, "alert-dialog");
    assert.equal(dialog.open, true);
    assert.deepEqual(dialog.buttons, ["Keep shopping", "Confirm order"]);

    confirmAnswer = false;
    const refused = await run([{ ref: "Confirm order", action: "press" }]);
    assert.equal(refused.ok, false, "a refused confirmation must stop the step");
    assert.equal(confirmations.length, 1);
    // Spaghetti is in Pantry, so the order is for the discounted total.
    const spaghetti = products.find((product) => product.name === "Spaghetti Nº5")!;
    const cola = products.find((product) => product.name === "Coca-Cola Zero Sugar")!;
    const totals = calculateBasketTotals(
      [
        { barcode: spaghetti.barcode, quantity: 2 },
        { barcode: cola.barcode, quantity: 1 },
      ],
      products,
      WEEKLY_SPECIAL,
    );
    assert.ok(totals.savings > 0);
    const drawerText = [find(agent().snapshot(), "Basket").text ?? []].flat().join(" | ");
    assert.ok(drawerText.includes(`Pantry promo saves ${formatPrice(totals.savings)}`), drawerText);
    assert.equal(confirmations[0], `Places an order for 3 items totalling ${formatPrice(totals.total)}`);
    assert.equal(container.ownerDocument.body.textContent?.includes("received"), false);

    confirmAnswer = true;
    const placed = await run([{ ref: "Confirm order", action: "press" }]);
    assert.equal(placed.ok, true, JSON.stringify(placed.error));
    assert.match(document.body.textContent ?? "", /Order ORD-\d{5} received/);
    assert.ok(find(agent().snapshot(), "Basket").text?.includes("Your basket is empty."));

    const closed = await run([{ ref: "Close basket", action: "press" }]);
    assert.equal(closed.ok, true, JSON.stringify(closed.error));
    find(agent().snapshot(), "Open basket, 0 items");
  });

  test("agent dismisses the Weekly Specials banner", async () => {
    const result = await run([{ ref: "Dismiss Weekly Specials banner", action: "press" }]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    const names = onPage(agent().snapshot());
    assert.ok(!names.includes("Shop Pantry specials"), "the banner's controls go with it");
    assert.ok(!names.includes("Dismiss Weekly Specials banner"));
    assert.equal(container.querySelector('section[aria-label="Weekly Specials"]'), null);
  });
});

describe("store ops is agent-operable", () => {
  before(() => mount(<OpsTable products={products} suppliers={suppliers} />));
  after(unmount);

  function rowCount() {
    return container.querySelectorAll("main tbody tr").length;
  }

  /** Product names in the ops table, in order. */
  function shownRows(): string[] {
    return Array.from(container.querySelectorAll("main tbody tr td:first-child a")).map(
      (node) => node.textContent?.trim() ?? "",
    );
  }

  function ariaSort(): Record<string, string> {
    return Object.fromEntries(
      Array.from(container.querySelectorAll("main thead th[aria-sort]")).map((th) => [
        th.querySelector("button")?.getAttribute("aria-label") ?? "",
        th.getAttribute("aria-sort") ?? "",
      ]),
    );
  }

  test("snapshot names the low-stock toggle and supplier select", () => {
    const snapshot = agent().snapshot();
    assertUniqueNames(snapshot);
    assert.equal(find(snapshot, "Show low stock only").component, "toggle");
    assert.equal(find(snapshot, "Filter by supplier").component, "select");
    for (const name of ["Sort by stock", "Sort by retail price", "Sort by gross margin"]) {
      assert.ok(find(snapshot, name).actions.includes("press"), `${name} should be pressable`);
    }
  });

  test("agent sorts the table by stock, retail price and gross margin, both ways", async () => {
    const names = (key: Parameters<typeof sortInventory>[1], dir: "asc" | "desc") =>
      sortInventory(products, key, dir).map((product) => product.name);

    for (const [label, key] of [
      ["Sort by stock", "stock"],
      ["Sort by retail price", "price"],
      ["Sort by gross margin", "margin"],
    ] as const) {
      const asc = await run([{ ref: label, action: "press" }]);
      assert.equal(asc.ok, true, JSON.stringify(asc.error));
      assert.deepEqual(shownRows(), names(key, "asc"), `${key} ascending`);
      assert.equal(ariaSort()[label], "ascending");
      assert.equal(Object.values(ariaSort()).filter((value) => value !== "none").length, 1);

      const desc = await run([{ ref: label, action: "press" }]);
      assert.equal(desc.ok, true, JSON.stringify(desc.error));
      assert.deepEqual(shownRows(), names(key, "desc"), `${key} descending`);
      assert.equal(ariaSort()[label], "descending");
    }
  });

  test("agent filters to low-stock SKUs", async () => {
    const lowStock = products.filter(isLowStock).length;
    assert.ok(lowStock > 0 && lowStock < products.length);

    const result = await run([{ ref: "Show low stock only", action: "setPressed", args: [true] }]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    assert.equal(rowCount(), lowStock);
    assert.match(container.textContent ?? "", new RegExp(`Showing ${lowStock} of ${products.length} SKUs`));
  });

  test("agent narrows low-stock SKUs to one supplier", async () => {
    const supplier = "Nordic & Alpine Dairy Co.";
    const result = await run([{ ref: "Filter by supplier", action: "setValue", args: [supplier] }]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    const expected = filterProducts(products, { lowStockOnly: true, supplier }).length;
    assert.equal(rowCount(), expected);

    const reset = await run([
      { ref: "Show low stock only", action: "setPressed", args: [false] },
      { ref: "Filter by supplier", action: "setValue", args: ["All"] },
    ]);
    assert.equal(reset.ok, true, JSON.stringify(reset.error));
    assert.equal(rowCount(), products.length);
  });

  test("every SKU row has a stock meter against its reorder point", () => {
    for (const product of products) {
      const meter = container.querySelector(`[role="meter"][aria-label="${product.name} stock level"]`);
      assert.ok(meter, `${product.name} should have a stock meter`);
      assert.equal(meter.getAttribute("aria-valuenow"), String(Math.min(product.stock, product.reorderPoint * 2)));
      assert.equal(meter.getAttribute("aria-valuemax"), String(product.reorderPoint * 2));
      assert.match(
        meter.getAttribute("aria-valuetext") ?? "",
        new RegExp(`^${product.stock} on shelf, reorder point ${product.reorderPoint}`),
      );
    }
  });

  test("agent drafts a reorder PO grouped by supplier and copies it", async () => {
    const copied: string[] = [];
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text: string) => void copied.push(text) },
    });
    const po = draftReorderPO(products);
    assert.ok(po.groups.length > 1, "the catalog has low stock at more than one supplier");

    const opened = await run([{ ref: "Draft reorder PO", action: "press" }]);
    assert.equal(opened.ok, true, JSON.stringify(opened.error));
    const snapshot = agent().snapshot();
    assertUniqueNames(snapshot);
    const dialog = find(snapshot, "Reorder PO");
    assert.equal(dialog.component, "dialog");
    assert.equal(dialog.open, true);
    find(snapshot, "Copy PO text");
    assert.deepEqual(dialog.buttons, ["Close reorder PO", "Copy PO text"]);

    const sections = Array.from(document.querySelectorAll('[role="dialog"] section h3')).map(
      (heading) => heading.textContent,
    );
    assert.deepEqual(sections, po.groups.map((group) => group.supplier));
    assert.equal(document.querySelector('[data-testid="reorder-po-total"]')?.textContent, formatPrice(po.total));

    const copy = await run([{ ref: "Copy PO text", action: "press" }]);
    assert.equal(copy.ok, true, JSON.stringify(copy.error));
    assert.deepEqual(copied, [formatReorderPO(po)]);
    const status = () => document.querySelector('[data-testid="reorder-po-copy-status"]')?.textContent;
    assert.equal(status(), "Copied");
    await settle(PO_COPIED_MS + 50);
    assert.equal(status(), "");

    const closed = await run([{ ref: "Close reorder PO", action: "press" }]);
    assert.equal(closed.ok, true, JSON.stringify(closed.error));
    assert.equal(document.querySelector('[role="dialog"]'), null);
    find(agent().snapshot(), "Draft reorder PO");
  });
});

describe("product detail barcode is copyable by an agent", () => {
  const product = products[0]!;
  const copied: string[] = [];

  before(async () => {
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text: string) => void copied.push(text) },
    });
    await mount(<CopyBarcodeButton barcode={product.barcode} name={product.name} />);
  });
  after(unmount);

  function status() {
    return container.querySelector('[data-testid="copy-barcode-status"]')?.textContent ?? "";
  }

  test("agent copies the barcode and sees a brief Copied confirmation", async () => {
    const snapshot = agent().snapshot();
    assertUniqueNames(snapshot);
    const button = find(snapshot, `Copy ${product.name} barcode`);
    assert.ok(button.actions.includes("press"));
    assert.equal(status(), "");

    const result = await run([{ ref: `Copy ${product.name} barcode`, action: "press" }]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    assert.deepEqual(copied, [product.barcode]);
    assert.equal(status(), "Copied");
    // The name an agent finds it by doesn't change with the confirmation.
    find(agent().snapshot(), `Copy ${product.name} barcode`);

    await settle(COPIED_MS + 50);
    assert.equal(status(), "");
  });
});

describe("product detail add buttons and the basket toast", () => {
  const product = products.find((item) => item.stock > 0)!;

  before(() => mount(<ProductActions barcode={product.barcode} name={product.name} />));
  after(unmount);

  function liveToasts() {
    return document.querySelectorAll('[data-slot="toast"]:not([data-ending-style])');
  }

  test("Add to basket shows the toast; Add & view basket opens the basket without one", async () => {
    const added = await run([{ ref: `Add ${product.name} to basket`, action: "press" }]);
    assert.equal(added.ok, true, JSON.stringify(added.error));
    assert.equal(liveToasts().length, 1);
    assert.equal(liveToasts()[0].textContent?.includes(`Added ${product.name} to basket`), true);

    const dismissed = await run([{ ref: `Added ${product.name} to basket`, action: "press", args: ["Dismiss basket notification"] }]);
    assert.equal(dismissed.ok, true, JSON.stringify(dismissed.error));
    await settle();
    assert.equal(liveToasts().length, 0);

    const viewed = await run([{ ref: `Add ${product.name} and view basket`, action: "press" }]);
    assert.equal(viewed.ok, true, JSON.stringify(viewed.error));
    assert.equal(find(agent().snapshot(), "Basket").open, true);
    const drawerText = [find(agent().snapshot(), "Basket").text ?? []].flat().join(" | ");
    assert.ok(drawerText.includes("2 items"), drawerText);
    assert.equal(liveToasts().length, 0, "the basket opens anyway, so no toast");
  });
});
