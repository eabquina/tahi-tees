import Link from "next/link";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { productList } from "@/lib/queries";
import { money } from "@/lib/format";
import { NoDb, Panel, PageHeader, Empty } from "@/components/ui";

export default async function Products({ searchParams }: PageProps<"/products">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const rows = await productList(q);
  return (
    <div>
      <PageHeader title="Products">
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Search design, colour or SKU" className="w-64 rounded-md border border-line bg-white px-3 py-1.5 text-sm" />
          <button className="rounded-md border border-line bg-panel px-3 py-1.5 text-sm">Search</button>
        </form>
      </PageHeader>
      <Panel>
        {rows.length === 0 ? <Empty>No product matches “{q}”.</Empty> : (
          <table className="grid">
            <thead><tr><th>Design</th><th>Colour</th><th>SKU prefix</th><th className="num">On hand</th><th className="num">Price</th><th className="num">Low sizes</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><Link className="link font-medium" href={`/products/${p.id}`}>{p.design}</Link></td>
                  <td>{p.colour}</td>
                  <td className="font-mono text-xs">TT-{p.design_code}-{p.colour_code}</td>
                  <td className="num">{p.on_hand}</td>
                  <td className="num">{p.min_price === p.max_price ? money(p.min_price) : `${money(p.min_price)}–${money(p.max_price)}`}</td>
                  <td className="num">{p.low > 0 ? <span className="text-accent">{p.low}</span> : 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
