import Link from "next/link";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { productList } from "@/lib/queries";
import { money } from "@/lib/format";
import { NoDb, Panel, PageHeader, Empty, Swatch } from "@/components/ui";

export default async function Products({ searchParams }: PageProps<"/products">) {
  await connection();
  if (!hasDb()) return <NoDb />;
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const rows = await productList(q);
  return (
    <div>
      <PageHeader title="Products" sub="Each design comes in several colours, and each colour in several sizes.">
        <form className="flex gap-2" role="search">
          <input name="q" defaultValue={q} placeholder="Search design, colour or SKU" aria-label="Search products" className="field w-64" />
          <button className="btn">Search</button>
        </form>
      </PageHeader>
      <Panel>
        {rows.length === 0 ? <Empty>No product matches “{q}”.</Empty> : (
          <table className="grid">
            <thead><tr><th>Product</th><th>SKU prefix</th><th className="num">On hand</th><th className="num">Price</th><th className="num">Sizes to reorder</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="flex items-center gap-3">
                      <Swatch code={p.colour_code} size={28} />
                      <span>
                        <Link className="link font-semibold" href={`/products/${p.id}`}>{p.design}</Link>
                        <span className="block text-xs text-muted">{p.colour}</span>
                      </span>
                    </span>
                  </td>
                  <td><span className="tag">TT-{p.design_code}-{p.colour_code}</span></td>
                  <td className="num">{p.on_hand}</td>
                  <td className="num">{p.min_price === p.max_price ? money(p.min_price) : `${money(p.min_price)}–${money(p.max_price)}`}</td>
                  <td className="num">{p.low > 0 ? <span className="font-bold text-red">{p.low}</span> : <span className="text-muted">0</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
