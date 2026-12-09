import Link from "next/link";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { stockList } from "@/lib/queries";
import { NoDb, Panel, PageHeader, Empty } from "@/components/ui";

export default async function Stock({ searchParams }: PageProps<"/stock">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const sp = await searchParams;
  const low = sp.low === "1";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const rows = await stockList(low, q);
  return (
    <div>
      <PageHeader title="Stock">
        <form className="flex flex-wrap items-center gap-2 text-sm">
          <input name="q" defaultValue={q} placeholder="Search SKU or design" className="w-56 rounded-md border border-line bg-white px-3 py-1.5" />
          <label className="flex items-center gap-1"><input type="checkbox" name="low" value="1" defaultChecked={low} /> Low stock only</label>
          <button className="rounded-md border border-line bg-panel px-3 py-1.5">Apply</button>
        </form>
      </PageHeader>
      <p className="mb-3 text-sm text-muted">{rows.length} SKUs{low ? " at or below their reorder level" : ""}. Stock changes only when a purchase order is received or a sales order is confirmed.</p>
      <Panel>
        {rows.length === 0 ? <Empty>No SKUs.</Empty> : (
          <table className="grid">
            <thead><tr><th>SKU</th><th>Design</th><th>Colour</th><th>Size</th><th className="num">On hand</th><th className="num">Reorder at</th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td><Link className="link font-mono text-xs" href={`/stock/${s.sku}`}>{s.sku}</Link></td>
                  <td>{s.design}</td>
                  <td>{s.colour}</td>
                  <td>{s.size}</td>
                  <td className={`num ${s.on_hand <= s.reorder_level ? "font-semibold text-accent" : ""}`}>{s.on_hand}</td>
                  <td className="num">{s.reorder_level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
