// Migrations and seed, run at server start under a Postgres advisory lock.
// Both are safe to run again.
import { sql } from "drizzle-orm";
import { getDb } from "./db";
import { migrations } from "./migrations";
import { buildSeed } from "./seed-data";
import * as t from "./schema";

const LOCK_KEY = 8_244_7001;

function chunks<T>(rows: T[], size = 500): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

export async function setup() {
  const db = getDb();
  const started = Date.now();
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);
    await tx.execute(sql`create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())`);
    const done = new Set((await tx.execute<{ name: string }>(sql`select name from _migrations`)).map((r) => r.name));
    for (const m of migrations) {
      if (done.has(m.name)) continue;
      for (const s of m.statements) await tx.execute(sql.raw(s));
      await tx.execute(sql`insert into _migrations (name) values (${m.name})`);
      console.log(`[setup] applied migration ${m.name}`);
    }

    const seeded = await tx.execute<{ value: string }>(sql`select value from app_meta where key = 'seeded_at'`);
    if (seeded.length > 0) return;

    const s = buildSeed(new Date());
    await tx.insert(t.products).values(s.products);
    await tx.insert(t.skus).values(s.skus);
    await tx.insert(t.suppliers).values(s.suppliers.map((x, i) => ({ id: i + 1, ...x })));
    await tx.insert(t.customers).values(s.customers.map((x, i) => ({ id: i + 1, ...x })));
    await tx.insert(t.purchaseOrders).values(s.pos.map(({ id, supplierId, status, createdAt, orderedAt, receivedAt }) => ({ id, supplierId, status, createdAt, orderedAt, receivedAt })));
    for (const c of chunks(s.pos.flatMap((p) => p.lines.map((l) => ({ poId: p.id, ...l }))))) await tx.insert(t.poLines).values(c);
    await tx.insert(t.salesOrders).values(s.sos.map(({ id, customerId, status, createdAt, confirmedAt, deliveredAt }) => ({ id, customerId, status, createdAt, confirmedAt, deliveredAt })));
    for (const c of chunks(s.sos.flatMap((o) => o.lines.map((l) => ({ soId: o.id, ...l }))))) await tx.insert(t.soLines).values(c);
    for (const c of chunks(s.movements)) await tx.insert(t.stockMovements).values(c);
    for (const table of ["products", "skus", "suppliers", "customers", "purchase_orders", "po_lines", "sales_orders", "so_lines", "stock_movements"]) {
      await tx.execute(sql.raw(`select setval(pg_get_serial_sequence('${table}', 'id'), (select max(id) from ${table}))`));
    }
    await tx.insert(t.appMeta).values({ key: "seeded_at", value: new Date().toISOString() });
    console.log(`[setup] seeded ${s.skus.length} SKUs, ${s.pos.length} purchase orders, ${s.sos.length} sales orders in ${Date.now() - started} ms`);
  });
}
