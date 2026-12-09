import Link from "next/link";
import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { parties } from "@/lib/queries";
import { NoDb, Panel, PageHeader } from "@/components/ui";

export default async function List() {
  await connection();
  if (!hasDb()) return <NoDb />;
  const rows = await parties("customers");
  return (
    <div>
      <PageHeader title="Customers" />
      <Panel>
        <table className="grid">
          <thead><tr><th>Name</th><th>Contact</th><th>Phone</th><th>City</th><th className="num">Orders</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td><Link className="link font-medium" href={`/customers/${p.id}`}>{p.name}</Link></td>
                <td>{p.contact}</td>
                <td className="whitespace-nowrap">{p.phone}</td>
                <td>{p.city}</td>
                <td className="num">{p.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
