import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { parties, skuOptions } from "@/lib/queries";
import { NoDb, PageHeader } from "@/components/ui";
import { OrderForm } from "@/components/OrderForm";

export default async function New() {
  await connection();
  if (!hasDb()) return <NoDb />;
  const [list, skus] = await Promise.all([parties("suppliers"), skuOptions()]);
  return (
    <div>
      <PageHeader title="New purchase order" />
      <OrderForm kind="po" parties={list.map((p) => ({ id: p.id, name: p.name }))} skus={skus} />
    </div>
  );
}
