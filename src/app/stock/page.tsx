import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { stockList } from "@/lib/queries";
import { NoDb, Panel, PageHeader, Empty, Sku, StockBar, Swatch } from "@/components/ui";

export default async function Stock({ searchParams }: PageProps<"/stock">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const sp = await searchParams;
  const low = sp.low === "1";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const rows = await stockList(low, q);
  return (
    <div>
      <PageHeader
        title="Stock"
        sub={<>{rows.length} SKUs{low ? " at or below their reorder level" : ""}. Stock changes only when a purchase order is received or a sales order is confirmed.</>}
      >
        <form className="flex flex-wrap items-center gap-2 text-sm" role="search">
          <input name="q" defaultValue={q} placeholder="Search SKU or design" aria-label="Search stock" className="field w-56" />
          <label className="flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2"><input type="checkbox" name="low" value="1" defaultChecked={low} className="accent-[var(--ink)]" /> Low stock only</label>
          <button className="btn">Apply</button>
        </form>
      </PageHeader>
      <Panel>
        {rows.length === 0 ? <Empty>No SKUs match. Clear the search to see all stock.</Empty> : (
          <table className="grid">
            <thead><tr><th>SKU</th><th>Product</th><th>Size</th><th className="num">On hand</th><th className="num">Reorder at</th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td><Sku sku={s.sku} /></td>
                  <td><span className="flex items-center gap-2"><Swatch code={s.colour_code} size={18} />{s.design}, {s.colour.toLowerCase()}</span></td>
                  <td>{s.size}</td>
                  <td><StockBar onHand={s.on_hand} reorder={s.reorder_level} /></td>
                  <td className="num text-muted">{s.reorder_level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
