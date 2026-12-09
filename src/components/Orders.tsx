import Link from "next/link";
import { notFound } from "next/navigation";
import { order, orderList } from "@/lib/queries";
import { money, when, day } from "@/lib/format";
import { Panel, Status, Empty, PageHeader } from "./ui";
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
            <td><Link className="link font-mono text-xs" href={`/${paths[kind]}/${r.id}`}>{r.number}</Link></td>
            <td>{day(r.created_at)}</td>
            {!partyId && <td><Link className="link" href={`/${partyPath}/${r.party_id}`}>{r.party}</Link></td>}
            <td><Status status={r.status} /></td>
            <td className="num">{r.units}</td>
            <td className="num">{money(r.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function StatusFilter({ kind, current }: { kind: "po" | "so"; current?: string }) {
  const statuses = kind === "po" ? ["draft", "ordered", "received"] : ["draft", "confirmed", "delivered"];
  const cls = (on: boolean) => `rounded-md border px-3 py-1 text-sm ${on ? "border-ink bg-ink text-white" : "border-line bg-panel"}`;
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      <Link href={`/${paths[kind]}`} className={cls(!current)}>All</Link>
      {statuses.map((s) => (
        <Link key={s} href={`/${paths[kind]}?status=${s}`} className={`${cls(current === s)} capitalize`}>{s}</Link>
      ))}
    </div>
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
          <dl className="grid grid-cols-3 gap-2 px-4 py-3 text-sm">
            {steps.map(([label, at]) => (
              <div key={label as string}>
                <dt className="text-xs text-muted">{label as string}</dt>
                <dd>{when(at as string | null)}</dd>
              </div>
            ))}
          </dl>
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
                <td><Link className="link font-mono text-xs" href={`/stock/${l.sku}`}>{l.sku}</Link></td>
                <td className="num">{l.qty}</td>
                <td className="num">{money(l.unit)}</td>
                <td className="num">{money(l.qty * l.unit)}</td>
                <td className="num">{l.on_hand}</td>
              </tr>
            ))}
            <tr>
              <td className="font-semibold">Total</td>
              <td className="num font-semibold">{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
              <td />
              <td className="num font-semibold">{money(total)}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </Panel>
      {action && <ActionButton url={`/api/${paths[kind]}/${o.id}/${action[0]}`} label={action[1]} />}
    </div>
  );
}
