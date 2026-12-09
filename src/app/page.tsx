import Link from "next/link";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { dashboard } from "@/lib/queries";
import { money, day } from "@/lib/format";
import { NoDb, Panel, PageHeader, Status, Empty, Sku, StockBar, Swatch } from "@/components/ui";
import { SalesChart } from "@/components/SalesChart";

const notice = "A demo with fictional data: Tahi Tees, a T-shirt trading company in Quezon City. There is no sign-in.";

export default async function Dashboard() {
  await connection();
  if (!hasDb()) return <><PageHeader title="Dashboard" sub={notice} /><NoDb /></>;
  const { totals, low, recent, daily, top } = await dashboard();
  const gp = totals.month - totals.month_cost;
  const margin = totals.month > 0 ? Math.round((gp / totals.month) * 100) : 0;
  const last30 = daily.reduce((s, d) => s + d.total, 0);
  const topMax = Math.max(...top.map((t) => t.total), 1);
  const stats = [
    { label: "Sales today", value: money(totals.today), href: "/sales-orders?status=confirmed" },
    { label: "Open sales orders", value: totals.open_so, href: "/sales-orders?status=draft" },
    { label: "Open purchase orders", value: totals.open_po, href: "/purchase-orders?status=ordered" },
    { label: "SKUs to reorder", value: low.length, href: "/stock?low=1", warn: low.length > 0 },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" sub={notice}>
        <Link href="/purchase-orders/new" className="btn">New purchase order</Link>
        <Link href="/sales-orders/new" className="btn btn-yellow">New sales order</Link>
      </PageHeader>

      <section className="grid gap-6 rounded-xl border border-line bg-panel p-5 md:p-6 lg:grid-cols-[minmax(14rem,18rem)_1fr]">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-sm font-medium text-muted">Sales this month</h2>
            <p className="figure mt-1 text-4xl md:text-5xl">{money(totals.month)}</p>
          </div>
          <dl className="grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm lg:grid-cols-1">
            <div>
              <dt className="text-muted">Gross profit this month</dt>
              <dd className="figure mt-0.5 text-xl">{money(gp)}</dd>
            </div>
            <div>
              <dt className="text-muted">Margin</dt>
              <dd className="figure mt-0.5 text-xl">{margin}%</dd>
            </div>
            <div className="col-span-2 lg:col-span-1">
              <dt className="text-muted">Last 30 days</dt>
              <dd className="figure mt-0.5 text-xl">{money(last30)}</dd>
            </div>
          </dl>
        </div>
        <SalesChart days={daily} />
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="group rounded-xl border border-line bg-panel p-4 transition-colors hover:border-ink-2/40">
            <p className="text-sm text-muted group-hover:text-ink">{s.label}</p>
            <p className={`figure mt-1 text-2xl ${s.warn ? "text-red" : ""}`}>{s.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Panel
          className="xl:col-span-3"
          title={`At or below reorder level (${low.length})`}
          action={low.length > 0 && <Link className="link" href="/stock?low=1">See all</Link>}
        >
          {low.length === 0 ? <Empty>Every SKU is above its reorder level.</Empty> : (
            <table className="grid">
              <thead><tr><th>SKU</th><th>Product</th><th className="num">On hand</th><th className="num">Reorder at</th></tr></thead>
              <tbody>
                {low.slice(0, 8).map((s) => (
                  <tr key={s.id}>
                    <td><Sku sku={s.sku} /></td>
                    <td>
                      <span className="flex items-center gap-2"><Swatch code={s.colour_code} size={18} />{s.design}, {s.colour.toLowerCase()}, {s.size}</span>
                    </td>
                    <td><StockBar onHand={s.on_hand} reorder={s.reorder_level} /></td>
                    <td className="num text-muted">{s.reorder_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel className="xl:col-span-2" title="Best sellers, last 30 days">
          {top.length === 0 ? <Empty>No confirmed sales in the last 30 days.</Empty> : (
            <ol className="divide-y divide-line">
              {top.map((t) => (
                <li key={t.product_id} className="flex items-center gap-3 px-4 py-3">
                  <Swatch code={t.colour_code} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <Link className="link truncate" href={`/products/${t.product_id}`}>{t.design}, {t.colour.toLowerCase()}</Link>
                      <span className="num text-sm font-semibold">{money(t.total)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <div className="h-1.5 flex-1 rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-yellow" style={{ width: `${(t.total / topMax) * 100}%` }} />
                      </div>
                      <span className="num w-16 text-xs text-muted">{t.units} pcs</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <Panel title="Latest sales orders" action={<Link className="link" href="/sales-orders">All sales orders</Link>}>
        <table className="grid">
          <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Status</th><th className="num">Total</th></tr></thead>
          <tbody>
            {recent.map((o) => (
              <tr key={o.id}>
                <td><Link className="link" href={`/sales-orders/${o.id}`}>{o.number}</Link></td>
                <td className="whitespace-nowrap text-muted">{day(o.created_at)}</td>
                <td>{o.customer}</td>
                <td><Status status={o.status} /></td>
                <td className="num font-medium">{money(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
