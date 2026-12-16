import { OpsTable } from "@/components/ops-table";
import { getProducts, getSuppliers } from "@/lib/catalog";

export default function OpsPage() {
  const products = getProducts();
  const suppliers = getSuppliers(products);

  return <OpsTable products={products} suppliers={suppliers} />;
}
