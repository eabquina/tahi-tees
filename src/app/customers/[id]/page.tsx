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
      <PageHeader title={p.name} sub="Customer" />
      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line text-sm sm:grid-cols-3">
        {[["Contact", p.contact], ["Phone", p.phone], ["City", p.city]].map(([label, value]) => (
          <div key={label} className="bg-panel px-4 py-3">
            <dt className="text-muted">{label}</dt>
            <dd className="mt-0.5 font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <Panel title="Orders">
        <OrderTable kind="so" partyId={p.id} />
      </Panel>
    </div>
  );
}
