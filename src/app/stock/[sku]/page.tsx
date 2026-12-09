import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { skuHistory } from "@/lib/queries";
import { money, when } from "@/lib/format";
import { NoDb, Panel, PageHeader, Empty, Swatch } from "@/components/ui";

export default async function SkuPage({ params }: PageProps<"/stock/[sku]">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const s = await skuHistory(decodeURIComponent((await params).sku).toUpperCase());
  if (!s) notFound();
  const lowNow = s.on_hand <= s.reorder_level;
  const facts = [
    ["On hand", <span key="o" className={lowNow ? "text-red" : ""}>{s.on_hand}</span>],
    ["Reorder at", s.reorder_level],
    ["Cost", money(s.cost)],
    ["Price", money(s.price)],
  ] as const;
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-5">
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-xl border border-line bg-panel"><Swatch code={s.colour_code} size={56} /></span>
        <PageHeader
          title={s.sku}
          sub={<><Link className="link" href={`/products/${s.product_id}`}>{s.design}, {s.colour.toLowerCase()}</Link>, size {s.size}</>}
        />
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-panel px-4 py-3">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="figure mt-0.5 text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <Panel title="Movements">
        {s.moves.length === 0 ? <Empty>No movements yet.</Empty> : (
          <table className="grid">
            <thead><tr><th>Date</th><th>Reason</th><th>Order</th><th className="num">Change</th></tr></thead>
            <tbody>
              {s.moves.map((m) => (
                <tr key={m.id}>
                  <td className="whitespace-nowrap text-muted">{when(m.at)}</td>
                  <td>{m.reason}</td>
                  <td>{m.order_id ? <Link className="link" href={`/${m.kind === "po" ? "purchase-orders" : "sales-orders"}/${m.order_id}`}>{m.order_number}</Link> : m.order_number}</td>
                  <td className={`num font-semibold ${m.change > 0 ? "text-green" : "text-red"}`}>{m.change > 0 ? `+${m.change}` : m.change}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
