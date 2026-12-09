import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { product } from "@/lib/queries";
import { money } from "@/lib/format";
import { NoDb, Panel, PageHeader } from "@/components/ui";

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const p = await product(Number((await params).id) || 0);
  if (!p) notFound();
  return (
    <div>
      <PageHeader title={`${p.design} · ${p.colour}`} />
      <Panel title="Sizes">
        <table className="grid">
          <thead><tr><th>Size</th><th>SKU</th><th className="num">On hand</th><th className="num">Reorder at</th><th className="num">Cost</th><th className="num">Price</th><th className="num">Margin</th></tr></thead>
          <tbody>
            {p.sizes.map((s) => (
              <tr key={s.id}>
                <td className="font-medium">{s.size}</td>
                <td><Link className="link font-mono text-xs" href={`/stock/${s.sku}`}>{s.sku}</Link></td>
                <td className={`num ${s.on_hand <= s.reorder_level ? "font-semibold text-accent" : ""}`}>{s.on_hand}</td>
                <td className="num">{s.reorder_level}</td>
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
