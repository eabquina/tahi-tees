import Link from "next/link";
import { notFound } from "next/navigation";
import { order, orderList } from "@/lib/queries";
import { money, when, day } from "@/lib/format";
import { Panel, Status, Empty, PageHeader, Sku } from "./ui";
import { ActionButton } from "./ActionButton";

const paths = { po: "purchase-orders", so: "sales-orders" } as const;

export async function OrderTable({ kind, partyId, status }: { kind: "po" | "so"; partyId?: number; status?: string }) {
  let rows = await orderList(kind, { partyId });
  if (status) rows = rows.filter((r) => r.status === status);
  if (rows.length === 0) return <Empty>No orders.</Empty>;
  const partyPath = kind === "po" ? "suppliers" : "customers";
  return (
    <table className="grid">
      <thead>
        <tr>
          <th>Order</th>
          <th>Date</th>
          {!partyId && <th>{kind === "po" ? "Supplier" : "Customer"}</th>}
          <th>Status</th>
          <th className="num">Units</th>
          <th className="num">Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td><Link className="link font-semibold" href={`/${paths[kind]}/${r.id}`}>{r.number}</Link></td>
            <td className="whitespace-nowrap text-muted">{day(r.created_at)}</td>
            {!partyId && <td><Link className="link" href={`/${partyPath}/${r.party_id}`}>{r.party}</Link></td>}
            <td><Status status={r.status} /></td>
            <td className="num">{r.units}</td>
            <td className="num font-medium">{money(r.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function StatusFilter({ kind, current }: { kind: "po" | "so"; current?: string }) {
  const statuses = kind === "po" ? ["draft", "ordered", "received"] : ["draft", "confirmed", "delivered"];
  const cls = (on: boolean) =>
    `rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors ${on ? "bg-ink text-white" : "text-muted hover:bg-soft hover:text-ink"}`;
  return (
    <nav aria-label="Filter by status" className="mb-4 inline-flex flex-wrap gap-1 rounded-lg border border-line bg-panel p-1">
      <Link href={`/${paths[kind]}`} aria-current={!current ? "page" : undefined} className={cls(!current)}>All</Link>
      {statuses.map((s) => (
        <Link key={s} href={`/${paths[kind]}?status=${s}`} aria-current={current === s ? "page" : undefined} className={cls(current === s)}>{s}</Link>
      ))}
    </nav>
  );
}

export async function OrderDetail({ kind, id }: { kind: "po" | "so"; id: number }) {
  const o = await order(kind, id);
  if (!o) notFound();
  const total = o.lines.reduce((s, l) => s + l.qty * l.unit, 0);
  const isPo = kind === "po";
  const steps = isPo
    ? [["Created", o.created_at], ["Ordered", "ordered_at" in o ? o.ordered_at : null], ["Received", "received_at" in o ? o.received_at : null]]
    : [["Created", o.created_at], ["Confirmed", "confirmed_at" in o ? o.confirmed_at : null], ["Delivered", "delivered_at" in o ? o.delivered_at : null]];
  const action = isPo
    ? o.status === "draft" ? ["order", "Mark as ordered"] : o.status === "ordered" ? ["receive", "Receive into stock"] : null
    : o.status === "draft" ? ["confirm", "Confirm (takes stock)"] : o.status === "confirmed" ? ["deliver", "Mark as delivered"] : null;
  return (
    <div className="space-y-4">
      <PageHeader title={`${isPo ? "Purchase order" : "Sales order"} ${o.number}`}>
        <Status status={o.status} />
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-3">
        <Panel title={isPo ? "Supplier" : "Customer"}>
          <div className="px-4 py-3 text-sm">
            <Link className="link" href={`/${isPo ? "suppliers" : "customers"}/${o.party_id}`}>{o.party}</Link>
          </div>
        </Panel>
        <Panel title="Progress" className="md:col-span-2">
          <ol className="grid grid-cols-3 px-4 py-4 text-sm">
            {steps.map(([label, at], i) => {
              const done = Boolean(at);
              const next = !done && (i === 0 || Boolean(steps[i - 1][1]));
              return (
                <li key={label as string} className="relative flex flex-col items-start gap-2">
                  {i < steps.length - 1 && (
                    <span className={`absolute left-7 right-1 top-3 h-0.5 rounded ${steps[i + 1][1] ? "bg-green" : "bg-line"}`} aria-hidden />
                  )}
                  <span
                    className={`relative grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${
                      done ? "bg-green text-white" : next ? "border-2 border-yellow bg-panel text-ink" : "border-2 border-line bg-panel text-muted"
                    }`}
                  >
                    {done ? (
                      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    ) : i + 1}
                  </span>
                  <span>
                    <span className={`block font-semibold ${done ? "text-ink" : "text-muted"}`}>{label as string}</span>
                    <span className="block text-xs text-muted">{done ? when(at as string) : next ? "Next step" : "Not yet"}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>
      <Panel title="Lines">
        <table className="grid">
          <thead>
            <tr>
              <th>SKU</th>
              <th className="num">Qty</th>
              <th className="num">{isPo ? "Cost" : "Price"}</th>
              <th className="num">Line total</th>
              <th className="num">On hand now</th>
            </tr>
          </thead>
          <tbody>
            {o.lines.map((l) => (
              <tr key={l.id}>
                <td><Sku sku={l.sku} /></td>
                <td className="num">{l.qty}</td>
                <td className="num">{money(l.unit)}</td>
                <td className="num">{money(l.qty * l.unit)}</td>
                <td className="num">{l.on_hand}</td>
              </tr>
            ))}
            <tr className="total">
              <td>Total</td>
              <td className="num">{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
              <td />
              <td className="num">{money(total)}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </Panel>
      {action && <ActionButton url={`/api/${paths[kind]}/${o.id}/${action[0]}`} label={action[1]} />}
    </div>
  );
}
