"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { CheckCircle2, Minus, Plus, ShoppingBasket, Trash2, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import {
  WEEKLY_SPECIAL,
  calculateBasketTotals,
  formatPrice,
  isOnPromo,
  type BasketItem,
  type Product,
} from "@/lib/catalog";
import { showAddedToast } from "@/components/basket-toast";
import { focusRing } from "@/lib/ui";

interface BasketContextValue {
  items: BasketItem[];
  itemCount: number;
  subtotal: number;
  /** Taken off by the Weekly Special. */
  savings: number;
  /** What the customer pays. */
  total: number;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  openBasket: () => void;
  closeBasket: () => void;
  /** Adds one; shows the "Added … to basket" toast unless `toast: false` (e.g. the basket opens anyway). */
  addItem: (barcode: string, options?: { toast?: boolean }) => void;
  updateQuantity: (barcode: string, delta: number) => void;
  /** Sets an item's quantity outright; 0 or less removes it. */
  setQuantity: (barcode: string, quantity: number) => void;
  clearBasket: () => void;
}

const BasketContext = createContext<BasketContextValue | null>(null);

const primaryButton = `inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800 ${focusRing}`;
const secondaryButton = `inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-neutral-50 ${focusRing}`;
const stepperButton = `inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-300 bg-white text-ink-muted transition-colors hover:bg-neutral-100 hover:text-ink ${focusRing}`;
const dialogContent =
  "fixed inset-0 z-[60] m-auto flex h-fit w-[min(28rem,calc(100%-2rem))] flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-6 text-sm text-ink shadow-xl";

export function BasketProvider({
  products,
  children,
}: {
  products: Product[];
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<BasketItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [orderPlacedId, setOrderPlacedId] = useState<string | null>(null);

  const productByBarcode = useMemo(
    () => new Map(products.map((product) => [product.barcode, product])),
    [products],
  );

  const { itemCount, subtotal, savings, total } = useMemo(
    () => calculateBasketTotals(items, products, WEEKLY_SPECIAL),
    [items, products],
  );

  function addItem(barcode: string, { toast = true }: { toast?: boolean } = {}) {
    setOrderPlacedId(null);
    const product = productByBarcode.get(barcode);
    if (toast && product) showAddedToast(product.name, () => setIsOpen(true));
    setItems((current) => {
      const existing = current.find((item) => item.barcode === barcode);
      if (existing) {
        return current.map((item) =>
          item.barcode === barcode ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...current, { barcode, quantity: 1 }];
    });
  }

  function updateQuantity(barcode: string, delta: number) {
    setOrderPlacedId(null);
    setItems((current) =>
      current
        .map((item) =>
          item.barcode === barcode ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function setQuantity(barcode: string, quantity: number) {
    setOrderPlacedId(null);
    setItems((current) => {
      if (quantity <= 0) return current.filter((item) => item.barcode !== barcode);
      if (!current.some((item) => item.barcode === barcode)) {
        return [...current, { barcode, quantity }];
      }
      return current.map((item) => (item.barcode === barcode ? { ...item, quantity } : item));
    });
  }

  function clearBasket() {
    setItems([]);
  }

  function placeDemoOrder() {
    const id = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    setOrderPlacedId(id);
    setItems([]);
  }

  const itemsLabel = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;

  return (
    <BasketContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        savings,
        total,
        isOpen,
        setOpen: setIsOpen,
        openBasket: () => setIsOpen(true),
        closeBasket: () => setIsOpen(false),
        addItem,
        updateQuantity,
        setQuantity,
        clearBasket,
      }}
    >
      {/* The Drawer root renders no element, so the header's DrawerTrigger can sit anywhere below it. */}
      <Drawer side="right" open={isOpen} onOpenChange={(open) => setIsOpen(open)}>
        {children}

        <DrawerBackdrop className="fixed inset-0 z-50 bg-black/30" />
        <DrawerContent className="flex h-full w-full max-w-md flex-col border-l border-neutral-200 bg-white text-ink shadow-xl outline-none">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <ShoppingBasket className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <DrawerTitle className="text-lg font-semibold tracking-tight">Basket</DrawerTitle>
              <span className="font-mono text-xs text-ink-muted tabular-nums">({itemCount})</span>
            </div>
            <DrawerClose aria-label="Close basket" className={stepperButton}>
              <X className="h-4 w-4" aria-hidden="true" />
            </DrawerClose>
          </div>
          <DrawerDescription className="sr-only">
            {itemCount === 0
              ? "Your basket is empty."
              : savings > 0
                ? `${itemsLabel}, subtotal ${formatPrice(subtotal)}, Pantry promo saves ${formatPrice(savings)}, total ${formatPrice(total)}.`
                : `${itemsLabel}, total ${formatPrice(total)}.`}
          </DrawerDescription>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {orderPlacedId ? (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-stock-ok-bg p-4 text-sm text-stock-ok"
              >
                <p className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Order {orderPlacedId} received
                </p>
                <p className="mt-1.5">
                  Click &amp; collect demo order queued. Add persistent order storage or promo codes
                  anytime via <span className="font-mono text-xs">#ae-factory-ae-market</span>.
                </p>
              </div>
            ) : items.length === 0 ? (
              <p className="py-12 text-center text-sm text-ink-muted">
                Your basket is empty. Add items from the storefront to test checkout.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-200">
                {items.map((item) => {
                  const product = productByBarcode.get(item.barcode);
                  if (!product) return null;
                  const onPromo = isOnPromo(product, WEEKLY_SPECIAL);
                  return (
                    <li key={item.barcode} className="flex items-center gap-3 py-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
                        <img src={product.imageUrl} alt={product.name} className="h-10 w-10 object-contain" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{product.name}</p>
                        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted">
                          <span>
                            {product.brand} ·{" "}
                            <span className="font-mono tabular-nums">{formatPrice(product.price)}</span>
                          </span>
                          {onPromo ? (
                            <span className="rounded bg-stock-ok-bg px-1 font-mono text-[11px] font-bold text-stock-ok">
                              −{WEEKLY_SPECIAL.percentOff}% {WEEKLY_SPECIAL.aisle}
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          onClick={() => updateQuantity(item.barcode, -1)}
                          aria-label={`Remove one ${product.name}`}
                          className={stepperButton}
                        >
                          {item.quantity === 1 ? (
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </Button>
                        <span
                          className="w-6 text-center font-mono text-sm font-medium tabular-nums"
                          aria-label={`Quantity of ${product.name}: ${item.quantity}`}
                        >
                          {item.quantity}
                        </span>
                        <Button
                          onClick={() => updateQuantity(item.barcode, 1)}
                          aria-label={`Add one ${product.name}`}
                          className={stepperButton}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {items.length > 0 && (
            <div className="space-y-3 border-t border-neutral-200 bg-neutral-50 px-5 py-4">
              <dl className="space-y-1.5 text-sm">
                {savings > 0 ? (
                  <>
                    <div className="flex items-center justify-between">
                      <dt className="text-ink-muted">Subtotal</dt>
                      <dd className="font-mono tabular-nums">{formatPrice(subtotal)}</dd>
                    </div>
                    <div className="flex items-center justify-between text-stock-ok">
                      <dt>
                        Pantry promo{" "}
                        <span className="font-mono text-xs font-bold">(−{WEEKLY_SPECIAL.percentOff}%)</span>
                      </dt>
                      <dd className="font-mono tabular-nums">−{formatPrice(savings)}</dd>
                    </div>
                  </>
                ) : null}
                <div className="flex items-center justify-between">
                  <dt className={savings > 0 ? "font-medium text-ink" : "text-ink-muted"}>
                    {savings > 0 ? "Total" : "Subtotal"}
                  </dt>
                  <dd className="font-mono text-base font-semibold tabular-nums">{formatPrice(total)}</dd>
                </div>
              </dl>

              <div className="grid grid-cols-[auto_1fr] gap-2">
                <AlertDialog>
                  <AlertDialogTrigger className={secondaryButton}>Clear basket</AlertDialogTrigger>
                  <AlertDialogBackdrop className="fixed inset-0 z-[60] bg-black/40" />
                  <AlertDialogContent className={dialogContent}>
                    <AlertDialogTitle className="text-lg font-semibold tracking-tight">
                      Clear your basket?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-ink-muted">
                      This removes all {itemsLabel} from your basket.
                    </AlertDialogDescription>
                    <div className="flex justify-end gap-2">
                      <AlertDialogClose className={secondaryButton}>Keep items</AlertDialogClose>
                      <AlertDialogClose
                        value="confirm"
                        action={clearBasket}
                        data-agent-confirm={`Removes all ${itemsLabel} from the basket`}
                        className={primaryButton}
                      >
                        Remove all items
                      </AlertDialogClose>
                    </div>
                  </AlertDialogContent>
                </AlertDialog>

                <AlertDialog>
                  <AlertDialogTrigger className={primaryButton}>Place order</AlertDialogTrigger>
                  <AlertDialogBackdrop className="fixed inset-0 z-[60] bg-black/40" />
                  <AlertDialogContent className={dialogContent}>
                    <AlertDialogTitle className="text-lg font-semibold tracking-tight">
                      Place this demo order?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-ink-muted">
                      {itemsLabel} totalling{" "}
                      <span className="font-mono tabular-nums">{formatPrice(total)}</span>
                      {savings > 0 ? ` (${formatPrice(savings)} Pantry promo applied)` : ""}, for
                      click &amp; collect.
                    </AlertDialogDescription>
                    <div className="flex justify-end gap-2">
                      <AlertDialogClose className={secondaryButton}>Keep shopping</AlertDialogClose>
                      <AlertDialogClose
                        value="confirm"
                        action={placeDemoOrder}
                        data-agent-confirm={`Places an order for ${itemsLabel} totalling ${formatPrice(total)}`}
                        className={primaryButton}
                      >
                        Confirm order
                      </AlertDialogClose>
                    </div>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </BasketContext.Provider>
  );
}

export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error("useBasket must be used inside BasketProvider");
  return ctx;
}
