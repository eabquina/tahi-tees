import Link from "next/link";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { dashboard } from "@/lib/queries";
import { money, day } from "@/lib/format";
import { NoDb, Panel, PageHeader, Status, Empty } from "@/components/ui";

export default async function Dashboard() {
  await connection();
  const notice = <p className="mb-4 text-sm text-muted">A demo with fictional data: Tahi Tees, a T-shirt trading company in Quezon City. There is no sign-in.</p>;
  if (!hasDb()) return <>{notice}<NoDb /></>;
  const { totals, low, recent } = await dashboard();
  const gp = totals.month - totals.month_cost;
  const tiles = [
    ["Sales today", money(totals.today)],
    ["Sales this month", money(totals.month)],
    ["Gross profit this month", money(gp)],
    ["Open orders", `${totals.open_so} sales · ${totals.open_po} purchase`],
  ];
  return (
    <div className="space-y-6">
      {notice}
      <PageHeader title="Dashboard" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line bg-panel p-4">
            <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={`At or below reorder level (${low.length})`}>
          {low.length === 0 ? <Empty>Every SKU is above its reorder level.</Empty> : (
            <table className="grid">
              <thead><tr><th>SKU</th><th>Product</th><th className="num">On hand</th><th className="num">Reorder at</th></tr></thead>
              <tbody>
                {low.slice(0, 12).map((s) => (
                  <tr key={s.id}>
                    <td><Link className="link font-mono text-xs" href={`/stock/${s.sku}`}>{s.sku}</Link></td>
                    <td>{s.design} · {s.colour} · {s.size}</td>
                    <td className="num">{s.on_hand}</td>
                    <td className="num">{s.reorder_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {low.length > 12 && <p className="px-4 py-2 text-sm"><Link className="link" href="/stock?low=1">All {low.length} low-stock SKUs</Link></p>}
        </Panel>
        <Panel title="Latest sales orders">
          <table className="grid">
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Status</th><th className="num">Total</th></tr></thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.id}>
                  <td><Link className="link font-mono text-xs" href={`/sales-orders/${o.id}`}>{o.number}</Link></td>
                  <td>{day(o.created_at)}</td>
                  <td>{o.customer}</td>
                  <td><Status status={o.status} /></td>
                  <td className="num">{money(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </div>
  );
}
