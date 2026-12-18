import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Barcode, Building2 } from "lucide-react";
import { CopyBarcodeButton } from "@/components/copy-barcode-button";
import { NutriScoreBadge } from "@/components/nutriscore-badge";
import { ProductActions } from "@/components/product-actions";
import { StockBadge } from "@/components/stock-badge";
import { formatPrice, getProductByBarcode, getProducts, stockStatus } from "@/lib/catalog";
import { focusRing } from "@/lib/ui";

export function generateStaticParams() {
  return getProducts().map((product) => ({ barcode: product.barcode }));
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ barcode: string }>;
}) {
  const { barcode } = await params;
  const product = getProductByBarcode(barcode);
  if (!product) notFound();


  return (
    <div className="space-y-6">
      <Link
        href="/"
        className={`inline-flex h-8 items-center gap-1.5 rounded-md text-sm font-medium text-ink-muted transition-colors hover:text-ink ${focusRing}`}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Storefront
      </Link>

      <div className="grid grid-cols-1 gap-8 rounded-xl border border-neutral-200 bg-white p-6 md:grid-cols-2 md:p-8">
        <div className="flex min-h-72 items-center justify-center rounded-xl bg-neutral-50 p-8">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="max-h-64 max-w-full object-contain"
          />
        </div>

        <div className="flex flex-col">
          <p className="text-xs font-medium text-ink-muted">
            {product.aisle} · {product.brand} · {product.quantity}
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <NutriScoreBadge score={product.nutriScore} />
            <StockBadge product={product} variant="detail" />
          </div>

          <p className="mt-5 font-mono text-2xl font-semibold text-ink tabular-nums">
            {formatPrice(product.price)}
          </p>

          <div className="mt-5">
            <ProductActions
              barcode={product.barcode}
              name={product.name}
              outOfStock={stockStatus(product) === "out"}
            />
          </div>

          <dl className="mt-8 space-y-4 border-t border-neutral-200 pt-6 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Allergens
              </dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {product.allergens.length === 0 ? (
                  <span className="rounded bg-stock-ok-bg px-2 py-0.5 text-xs font-medium text-stock-ok">
                    None declared
                  </span>
                ) : (
                  product.allergens.map((allergen) => (
                    <span
                      key={allergen}
                      className="rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs capitalize text-ink"
                    >
                      {allergen}
                    </span>
                  ))
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Ingredients
              </dt>
              <dd className="mt-1 text-ink-muted">{product.ingredients}</dd>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Supplier
                </dt>
                <dd className="mt-1 text-xs font-medium text-ink">{product.supplier}</dd>
              </div>
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <Barcode className="h-3.5 w-3.5" aria-hidden="true" />
                  Open Food Facts EAN
                </dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-medium text-ink tabular-nums">
                    {product.barcode}
                  </span>
                  <CopyBarcodeButton barcode={product.barcode} name={product.name} />
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
