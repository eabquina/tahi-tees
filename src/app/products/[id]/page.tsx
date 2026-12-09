import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { product } from "@/lib/queries";
import { money } from "@/lib/format";
import { NoDb, Panel, PageHeader, Sku, StockBar, Swatch } from "@/components/ui";

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const p = await product(Number((await params).id) || 0);
  if (!p) notFound();
  return (
    <div>
      <div className="mb-6 flex items-center gap-5">
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-xl border border-line bg-panel"><Swatch code={p.colour_code} size={56} /></span>
        <PageHeader title={p.design} sub={p.colour} />
      </div>
      <Panel title="Sizes">
        <table className="grid">
          <thead><tr><th>Size</th><th>SKU</th><th className="num">On hand</th><th className="num">Reorder at</th><th className="num">Cost</th><th className="num">Price</th><th className="num">Margin</th></tr></thead>
          <tbody>
            {p.sizes.map((s) => (
              <tr key={s.id}>
                <td className="font-semibold text-ink">{s.size}</td>
                <td><Sku sku={s.sku} /></td>
                <td><StockBar onHand={s.on_hand} reorder={s.reorder_level} /></td>
                <td className="num text-muted">{s.reorder_level}</td>
                <td className="num">{money(s.cost)}</td>
                <td className="num">{money(s.price)}</td>
                <td className="num">{money(s.price - s.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
