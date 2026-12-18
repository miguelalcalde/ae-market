"use client";

import { useEffect, useRef } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { useBasket } from "@/components/basket-context";
import type { Product } from "@/lib/catalog";
import { cx, focusRing } from "@/lib/ui";

const stepButton = cx(
  "inline-flex h-10 w-10 shrink-0 items-center justify-center text-ink-muted transition-colors hover:bg-neutral-100 hover:text-ink",
  "data-disabled:cursor-not-allowed data-disabled:opacity-50",
  focusRing,
);

/**
 * A product card's basket control: "+ Add" until the product is in the basket, then an
 * inline "− <qty> +" stepper bound to the basket. At 1 the minus becomes a remove
 * button, which takes the item out and brings the Add button back.
 */
export function CardBasketControl({
  product,
  disabled = false,
}: {
  product: Product;
  disabled?: boolean;
}) {
  const { items, addItem, setQuantity } = useBasket();
  const quantity = items.find((item) => item.barcode === product.barcode)?.quantity ?? 0;
  const inBasket = quantity > 0;

  // Add swaps for the stepper, and at 1 the minus swaps for Remove (and back). When the
  // control a keyboard user was on goes away, put focus on the one that took its place.
  const wrapper = useRef<HTMLDivElement>(null);
  const holdsFocus = useRef(false);
  const atOne = quantity === 1;
  const wasInBasket = useRef(inBasket);
  useEffect(() => {
    const justAdded = inBasket && !wasInBasket.current;
    wasInBasket.current = inBasket;
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (!holdsFocus.current || !lost) return;
    // After Add, land on + so pressing again keeps adding; after − reaches 1, on Remove.
    const slot = !inBasket ? "add" : justAdded || !atOne ? "increment" : "remove";
    wrapper.current?.querySelector<HTMLElement>(`[data-card-step="${slot}"]`)?.focus({ preventScroll: true });
  }, [inBasket, atOne]);

  return (
    <div
      ref={wrapper}
      className="flex h-10 items-center"
      onFocus={() => (holdsFocus.current = true)}
      onBlur={(event) => {
        // A control that unmounts blurs with no relatedTarget; keep holdsFocus for that case.
        if (event.relatedTarget && !wrapper.current?.contains(event.relatedTarget)) {
          holdsFocus.current = false;
        }
      }}
    >
      {inBasket ? (
        <Field>
          <FieldLabel className="sr-only">{`Quantity of ${product.name}`}</FieldLabel>
          <NumberInput
            value={quantity}
            min={1}
            onValueChange={(value) => {
              if (value !== null) setQuantity(product.barcode, value);
            }}
          >
            <NumberInputGroup className="inline-flex h-10 items-center overflow-hidden rounded-lg border border-neutral-500 bg-white">
              {quantity === 1 ? (
                <Button
                  onClick={() => setQuantity(product.barcode, 0)}
                  data-card-step="remove"
                  aria-label={`Remove ${product.name} from basket`}
                  className={stepButton}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              ) : (
                <NumberInputDecrement aria-label={`Decrease quantity of ${product.name}`} className={stepButton}>
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </NumberInputDecrement>
              )}
              <NumberInputControl
                className={cx(
                  "h-10 w-10 border-x border-neutral-200 bg-white text-center font-mono text-sm font-medium text-ink tabular-nums",
                  focusRing,
                )}
              />
              <NumberInputIncrement
                data-card-step="increment"
                aria-label={`Increase quantity of ${product.name}`}
                className={stepButton}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </NumberInputIncrement>
            </NumberInputGroup>
          </NumberInput>
        </Field>
      ) : (
        <Button
          onClick={() => addItem(product.barcode)}
          data-card-step="add"
          disabled={disabled}
          aria-label={`Add ${product.name} to basket`}
          className={cx(
            "inline-flex h-8 items-center gap-1 rounded-lg bg-ink px-3 text-xs font-medium text-white transition-colors hover:bg-neutral-800",
            "data-disabled:cursor-not-allowed data-disabled:bg-neutral-200 data-disabled:text-ink-muted",
            focusRing,
          )}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </Button>
      )}
    </div>
  );
}
