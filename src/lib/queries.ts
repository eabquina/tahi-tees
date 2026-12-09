import { sql } from "drizzle-orm";
import { getDb } from "./db";

const q = <T extends Record<string, unknown>>(s: ReturnType<typeof sql>) => getDb().execute<T>(s) as unknown as Promise<T[]>;

const sold = sql`so.status in ('confirmed','delivered')`;
const manilaDay = (col: ReturnType<typeof sql>) => sql`(${col} at time zone 'Asia/Manila')::date`;
const today = sql`(now() at time zone 'Asia/Manila')::date`;

export async function dashboard() {
  const [totals] = await q<{ today: number; month: number; month_cost: number; open_po: number; open_so: number }>(sql`
    select
      coalesce(sum(l.qty * l.unit_price) filter (where ${manilaDay(sql`so.confirmed_at`)} = ${today}), 0)::float8 as today,
      coalesce(sum(l.qty * l.unit_price) filter (where date_trunc('month', so.confirmed_at at time zone 'Asia/Manila') = date_trunc('month', now() at time zone 'Asia/Manila')), 0)::float8 as month,
      coalesce(sum(l.qty * l.unit_cost) filter (where date_trunc('month', so.confirmed_at at time zone 'Asia/Manila') = date_trunc('month', now() at time zone 'Asia/Manila')), 0)::float8 as month_cost,
      (select count(*) from purchase_orders where status in ('draft','ordered'))::int as open_po,
      (select count(*) from sales_orders where status in ('draft','confirmed'))::int as open_so
    from sales_orders so join so_lines l on l.so_id = so.id
    where ${sold}`);
  const low = await lowStock();
  const recent = await q<{ id: number; number: string; customer: string; status: string; created_at: string; total: number }>(sql`
    select so.id, so.number, c.name as customer, so.status, so.created_at, sum(l.qty * l.unit_price)::float8 as total
    from sales_orders so join customers c on c.id = so.customer_id join so_lines l on l.so_id = so.id
    group by so.id, c.name order by so.created_at desc limit 8`);
  // Confirmed sales per Manila day for the last 30 days, days without sales included.
  const daily = await q<{ day: string; total: number; orders: number }>(sql`
    with days as (select generate_series(${today} - 29, ${today}, interval '1 day')::date as day)
    select to_char(d.day, 'YYYY-MM-DD') as day,
      coalesce(sum(l.qty * l.unit_price), 0)::float8 as total,
      count(distinct so.id)::int as orders
    from days d
    left join sales_orders so on ${manilaDay(sql`so.confirmed_at`)} = d.day and ${sold}
    left join so_lines l on l.so_id = so.id
    group by d.day order by d.day`);
  const top = await q<{ product_id: number; design: string; colour: string; colour_code: string; units: number; total: number }>(sql`
    select p.id as product_id, p.design, p.colour, p.colour_code, sum(l.qty)::int as units, sum(l.qty * l.unit_price)::float8 as total
    from sales_orders so join so_lines l on l.so_id = so.id join skus s on s.id = l.sku_id join products p on p.id = s.product_id
    where ${sold} and so.confirmed_at >= now() - interval '30 days'
    group by p.id order by total desc limit 5`);
  return { totals, low, recent, daily, top };
}

export function lowStock() {
  return q<{ id: number; sku: string; design: string; colour: string; size: string; on_hand: number; reorder_level: number; colour_code: string }>(sql`
    select s.id, s.sku, p.design, p.colour, p.colour_code, s.size, s.on_hand, s.reorder_level
    from skus s join products p on p.id = s.product_id
    where s.on_hand <= s.reorder_level order by (s.on_hand - s.reorder_level), s.sku`);
}

export function productList(search: string) {
  const like = `%${search}%`;
  return q<{ id: number; design: string; colour: string; design_code: string; colour_code: string; on_hand: number; min_price: number; max_price: number; low: number }>(sql`
    select p.id, p.design, p.colour, p.design_code, p.colour_code, sum(s.on_hand)::int as on_hand,
      min(s.price)::int as min_price, max(s.price)::int as max_price, count(*) filter (where s.on_hand <= s.reorder_level)::int as low
    from products p join skus s on s.product_id = p.id
    where ${search ? sql`(p.design ilike ${like} or p.colour ilike ${like} or s.sku ilike ${like})` : sql`true`}
    group by p.id order by p.design, p.colour`);
}

export async function product(id: number) {
  const [p] = await q<{ id: number; design: string; colour: string; design_code: string; colour_code: string }>(sql`select * from products where id = ${id}`);
  if (!p) return null;
  const sizes = await q<{ id: number; sku: string; size: string; cost: number; price: number; on_hand: number; reorder_level: number }>(sql`
    select id, sku, size, cost, price, on_hand, reorder_level from skus where product_id = ${id} order by size_rank`);
  return { ...p, sizes };
}

export function stockList(lowOnly: boolean, search: string) {
  const like = `%${search}%`;
  return q<{ id: number; sku: string; design: string; colour: string; size: string; on_hand: number; reorder_level: number; colour_code: string }>(sql`
    select s.id, s.sku, p.design, p.colour, p.colour_code, s.size, s.on_hand, s.reorder_level
    from skus s join products p on p.id = s.product_id
    where ${lowOnly ? sql`s.on_hand <= s.reorder_level` : sql`true`}
      and ${search ? sql`(s.sku ilike ${like} or p.design ilike ${like})` : sql`true`}
    order by p.design, p.colour, s.size_rank`);
}

export async function skuHistory(sku: string) {
  const [s] = await q<{ id: number; sku: string; design: string; colour: string; size: string; on_hand: number; reorder_level: number; product_id: number; cost: number; price: number; colour_code: string }>(sql`
    select s.*, p.design, p.colour, p.colour_code from skus s join products p on p.id = s.product_id where s.sku = ${sku}`);
  if (!s) return null;
  const moves = await q<{ id: number; at: string; change: number; reason: string; order_number: string; order_id: number | null; kind: string }>(sql`
    select m.id, m.at, m.change, m.reason, m.order_number,
      coalesce(po.id, so.id) as order_id, case when po.id is not null then 'po' else 'so' end as kind
    from stock_movements m
    left join purchase_orders po on po.number = m.order_number
    left join sales_orders so on so.number = m.order_number
    where m.sku_id = ${s.id} order by m.at desc, m.id desc`);
  return { ...s, moves };
}

export function orderList(kind: "po" | "so", filter?: { partyId?: number }) {
  if (kind === "po") {
    return q<{ id: number; number: string; party: string; party_id: number; status: string; created_at: string; units: number; total: number }>(sql`
      select o.id, o.number, s.name as party, s.id as party_id, o.status, o.created_at, sum(l.qty)::int as units, sum(l.qty * l.unit_cost)::float8 as total
      from purchase_orders o join suppliers s on s.id = o.supplier_id join po_lines l on l.po_id = o.id
      where ${filter?.partyId ? sql`o.supplier_id = ${filter.partyId}` : sql`true`}
      group by o.id, s.id order by o.id desc`);
  }
  return q<{ id: number; number: string; party: string; party_id: number; status: string; created_at: string; units: number; total: number }>(sql`
    select o.id, o.number, c.name as party, c.id as party_id, o.status, o.created_at, sum(l.qty)::int as units, sum(l.qty * l.unit_price)::float8 as total
    from sales_orders o join customers c on c.id = o.customer_id join so_lines l on l.so_id = o.id
    where ${filter?.partyId ? sql`o.customer_id = ${filter.partyId}` : sql`true`}
    group by o.id, c.id order by o.id desc`);
}

export async function order(kind: "po" | "so", id: number) {
  if (kind === "po") {
    const [o] = await q<{ id: number; number: string; party: string; party_id: number; status: string; created_at: string; ordered_at: string | null; received_at: string | null }>(sql`
      select o.*, s.name as party, s.id as party_id from purchase_orders o join suppliers s on s.id = o.supplier_id where o.id = ${id}`);
    if (!o) return null;
    const lines = await q<{ id: number; sku: string; qty: number; unit: number; on_hand: number }>(sql`
      select l.id, s.sku, l.qty, l.unit_cost as unit, s.on_hand from po_lines l join skus s on s.id = l.sku_id where l.po_id = ${id} order by l.id`);
    return { ...o, lines };
  }
  const [o] = await q<{ id: number; number: string; party: string; party_id: number; status: string; created_at: string; confirmed_at: string | null; delivered_at: string | null }>(sql`
    select o.*, c.name as party, c.id as party_id from sales_orders o join customers c on c.id = o.customer_id where o.id = ${id}`);
  if (!o) return null;
  const lines = await q<{ id: number; sku: string; qty: number; unit: number; unit_cost: number; on_hand: number }>(sql`
    select l.id, s.sku, l.qty, l.unit_price as unit, l.unit_cost, s.on_hand from so_lines l join skus s on s.id = l.sku_id where l.so_id = ${id} order by l.id`);
  return { ...o, lines };
}

export function parties(kind: "customers" | "suppliers") {
  const table = kind === "customers" ? sql`customers` : sql`suppliers`;
  const orders = kind === "customers" ? sql`(select count(*) from sales_orders o where o.customer_id = t.id)` : sql`(select count(*) from purchase_orders o where o.supplier_id = t.id)`;
  return q<{ id: number; name: string; contact: string; phone: string; city: string; orders: number }>(sql`
    select t.*, ${orders}::int as orders from ${table} t order by t.name`);
}

export async function party(kind: "customers" | "suppliers", id: number) {
  const table = kind === "customers" ? sql`customers` : sql`suppliers`;
  const [p] = await q<{ id: number; name: string; contact: string; phone: string; city: string }>(sql`select * from ${table} where id = ${id}`);
  return p ?? null;
}

export function skuOptions() {
  return q<{ sku: string; label: string; cost: number; price: number; on_hand: number }>(sql`
    select s.sku, p.design || ', ' || lower(p.colour) || ', size ' || s.size as label, s.cost, s.price, s.on_hand
    from skus s join products p on p.id = s.product_id order by p.design, p.colour, s.size_rank`);
}
