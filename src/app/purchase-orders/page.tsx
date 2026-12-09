import Link from "next/link";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { NoDb, Panel, PageHeader } from "@/components/ui";
import { OrderTable, StatusFilter } from "@/components/Orders";

export default async function List({ searchParams }: PageProps<"/purchase-orders">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : undefined;
  return (
    <div>
      <PageHeader title="Purchase orders">
        <Link href="/purchase-orders/new" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white">New purchase order</Link>
      </PageHeader>
      <StatusFilter kind="po" current={status} />
      <Panel>
        <OrderTable kind="po" status={status} />
      </Panel>
    </div>
  );
}
