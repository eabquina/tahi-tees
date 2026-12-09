import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { party } from "@/lib/queries";
import { NoDb, Panel, PageHeader } from "@/components/ui";
import { OrderTable } from "@/components/Orders";

export default async function Detail({ params }: PageProps<"/customers/[id]">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const p = await party("customers", Number((await params).id) || 0);
  if (!p) notFound();
  return (
    <div className="space-y-4">
      <PageHeader title={p.name} />
      <p className="text-sm text-muted">Customer · {p.contact} · {p.phone} · {p.city}</p>
      <Panel title="Orders">
        <OrderTable kind="so" partyId={p.id} />
      </Panel>
    </div>
  );
}
