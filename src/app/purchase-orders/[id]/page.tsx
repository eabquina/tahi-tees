import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { NoDb } from "@/components/ui";
import { OrderDetail } from "@/components/Orders";

export default async function Detail({ params }: PageProps<"/purchase-orders/[id]">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  return <OrderDetail kind="po" id={Number((await params).id) || 0} />;
}
