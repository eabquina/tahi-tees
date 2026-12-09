import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { skuHistory } from "@/lib/queries";
import { money, when } from "@/lib/format";
import { NoDb, Panel, PageHeader, Empty } from "@/components/ui";

export default async function SkuPage({ params }: PageProps<"/stock/[sku]">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const s = await skuHistory(decodeURIComponent((await params).sku).toUpperCase());
  if (!s) notFound();
  return (
    <div className="space-y-4">
      <PageHeader title={s.sku} />
      <p className="text-sm">
        <Link className="link" href={`/products/${s.product_id}`}>{s.design} · {s.colour}</Link> · size {s.size} · cost {money(s.cost)} · price {money(s.price)}
      </p>
      <div className="grid grid-cols-2 gap-3 md:w-96">
        <div className="rounded-lg border border-line bg-panel p-4"><p className="text-xs uppercase text-muted">On hand</p><p className={`text-xl font-semibold ${s.on_hand <= s.reorder_level ? "text-accent" : ""}`}>{s.on_hand}</p></div>
        <div className="rounded-lg border border-line bg-panel p-4"><p className="text-xs uppercase text-muted">Reorder at</p><p className="text-xl font-semibold">{s.reorder_level}</p></div>
      </div>
      <Panel title="Movements">
        {s.moves.length === 0 ? <Empty>No movements yet.</Empty> : (
          <table className="grid">
            <thead><tr><th>Date</th><th>Reason</th><th>Order</th><th className="num">Change</th></tr></thead>
            <tbody>
              {s.moves.map((m) => (
                <tr key={m.id}>
                  <td>{when(m.at)}</td>
                  <td>{m.reason}</td>
                  <td>{m.order_id ? <Link className="link font-mono text-xs" href={`/${m.kind === "po" ? "purchase-orders" : "sales-orders"}/${m.order_id}`}>{m.order_number}</Link> : m.order_number}</td>
                  <td className={`num font-medium ${m.change > 0 ? "text-emerald-700" : "text-accent"}`}>{m.change > 0 ? `+${m.change}` : m.change}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
