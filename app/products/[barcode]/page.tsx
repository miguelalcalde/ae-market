import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Barcode, Building2 } from "lucide-react";
import { NutriScoreBadge } from "@/components/nutriscore-badge";
import { ProductActions } from "@/components/product-actions";
import {
  formatPrice,
  getProductByBarcode,
  getProducts,
  isLowStock,
} from "@/lib/catalog";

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

  const low = isLowStock(product);

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 transition hover:text-neutral-950"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Storefront
      </Link>

      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-neutral-200 bg-white p-6 md:grid-cols-2 md:p-8">
        <div className="flex min-h-72 items-center justify-center rounded-xl bg-neutral-50 p-8">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="max-h-64 max-w-full object-contain"
          />
        </div>

        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
            <span>{product.aisle}</span>
            <span>·</span>
            <span>{product.brand}</span>
            <span>·</span>
            <span>{product.quantity}</span>
          </div>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <NutriScoreBadge score={product.nutriScore} />
            {low ? (
              <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                Low stock — {product.stock} on shelf
              </span>
            ) : (
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                In stock — {product.stock} on shelf
              </span>
            )}
          </div>

          <p className="mt-5 font-mono text-2xl font-semibold text-neutral-950">
            {formatPrice(product.price)}
          </p>

          <div className="mt-5">
            <ProductActions barcode={product.barcode} />
          </div>

          <dl className="mt-8 space-y-4 border-t border-neutral-200 pt-6 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Allergens
              </dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {product.allergens.length === 0 ? (
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                    None declared
                  </span>
                ) : (
                  product.allergens.map((allergen) => (
                    <span
                      key={allergen}
                      className="rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs capitalize text-neutral-800"
                    >
                      {allergen}
                    </span>
                  ))
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Ingredients
              </dt>
              <dd className="mt-1 text-neutral-700">{product.ingredients}</dd>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3">
                <dt className="flex items-center gap-1.5 text-xs text-neutral-500">
                  <Building2 className="h-3.5 w-3.5" />
                  Supplier
                </dt>
                <dd className="mt-1 text-xs font-medium text-neutral-900">{product.supplier}</dd>
              </div>
              <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3">
                <dt className="flex items-center gap-1.5 text-xs text-neutral-500">
                  <Barcode className="h-3.5 w-3.5" />
                  Open Food Facts EAN
                </dt>
                <dd className="mt-1 font-mono text-xs font-medium text-neutral-900">
                  {product.barcode}
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
