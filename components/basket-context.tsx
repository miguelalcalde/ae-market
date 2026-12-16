"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { CheckCircle2, Minus, Plus, ShoppingBasket, Trash2, X } from "lucide-react";
import { calculateBasketTotals, formatPrice, type BasketItem, type Product } from "@/lib/catalog";

interface BasketContextValue {
  items: BasketItem[];
  itemCount: number;
  subtotal: number;
  isOpen: boolean;
  openBasket: () => void;
  closeBasket: () => void;
  addItem: (barcode: string) => void;
  updateQuantity: (barcode: string, delta: number) => void;
  clearBasket: () => void;
}

const BasketContext = createContext<BasketContextValue | null>(null);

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

  const { itemCount, subtotal } = useMemo(
    () => calculateBasketTotals(items, products),
    [items, products],
  );

  function addItem(barcode: string) {
    setOrderPlacedId(null);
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

  function clearBasket() {
    setItems([]);
  }

  function placeDemoOrder() {
    const id = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    setOrderPlacedId(id);
    setItems([]);
  }

  return (
    <BasketContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        isOpen,
        openBasket: () => setIsOpen(true),
        closeBasket: () => setIsOpen(false),
        addItem,
        updateQuantity,
        clearBasket,
      }}
    >
      {children}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-md flex-col border-l border-neutral-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBasket className="h-4 w-4 text-neutral-700" />
                <h2 className="text-sm font-semibold tracking-tight text-neutral-900">
                  Your Basket ({itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-md p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                aria-label="Close basket"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {orderPlacedId ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Order {orderPlacedId} received
                  </div>
                  <p className="mt-1.5 text-emerald-800">
                    Click &amp; collect demo order queued. Add persistent order storage or promo
                    codes anytime via <span className="font-mono text-xs">#ae-factory-ae-market</span>.
                  </p>
                </div>
              ) : items.length === 0 ? (
                <div className="py-12 text-center text-sm text-neutral-500">
                  Your basket is empty. Add items from the storefront to test checkout.
                </div>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {items.map((item) => {
                    const product = productByBarcode.get(item.barcode);
                    if (!product) return null;
                    return (
                      <li key={item.barcode} className="flex items-center gap-3 py-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-10 w-10 object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-neutral-900">
                            {product.name}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {product.brand} · {formatPrice(product.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.barcode, -1)}
                            className="rounded border border-neutral-200 p-1 text-neutral-600 hover:bg-neutral-100"
                            aria-label={`Remove one ${product.name}`}
                          >
                            {item.quantity === 1 ? (
                              <Trash2 className="h-3.5 w-3.5" />
                            ) : (
                              <Minus className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <span className="w-6 text-center font-mono text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.barcode, 1)}
                            className="rounded border border-neutral-200 p-1 text-neutral-600 hover:bg-neutral-100"
                            aria-label={`Add one ${product.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-neutral-200 bg-neutral-50 px-5 py-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-600">Subtotal</span>
                  <span className="font-mono text-base font-semibold text-neutral-900">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={placeDemoOrder}
                  className="mt-3 w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
                >
                  Place demo order
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </BasketContext.Provider>
  );
}

export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error("useBasket must be used inside BasketProvider");
  return ctx;
}
