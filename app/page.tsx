import { Storefront } from "@/components/storefront";
import { getAisles, getProducts } from "@/lib/catalog";

export default function HomePage() {
  const products = getProducts();
  const aisles = getAisles(products);

  return <Storefront products={products} aisles={aisles} />;
}
