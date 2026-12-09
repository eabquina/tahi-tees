// Each migration is a list of single statements, applied in order, once.
export const migrations: { name: string; statements: string[] }[] = [
  {
    name: "0001_init",
    statements: [
      `create table products (id serial primary key, design text not null, design_code text not null, colour text not null, colour_code text not null)`,
      `create table skus (id serial primary key, sku text not null unique, product_id integer not null references products(id), size text not null, size_rank integer not null, cost integer not null, price integer not null, reorder_level integer not null, on_hand integer not null default 0 check (on_hand >= 0))`,
      `create table suppliers (id serial primary key, name text not null, contact text not null, phone text not null, city text not null)`,
      `create table customers (id serial primary key, name text not null, contact text not null, phone text not null, city text not null)`,
      `create table purchase_orders (id serial primary key, number text generated always as ('PO-' || lpad(id::text, 4, '0')) stored, supplier_id integer not null references suppliers(id), status text not null check (status in ('draft','ordered','received')), created_at timestamptz not null default now(), ordered_at timestamptz, received_at timestamptz)`,
      `create table po_lines (id serial primary key, po_id integer not null references purchase_orders(id), sku_id integer not null references skus(id), qty integer not null check (qty > 0), unit_cost integer not null)`,
      `create table sales_orders (id serial primary key, number text generated always as ('SO-' || lpad(id::text, 4, '0')) stored, customer_id integer not null references customers(id), status text not null check (status in ('draft','confirmed','delivered')), created_at timestamptz not null default now(), confirmed_at timestamptz, delivered_at timestamptz)`,
      `create table so_lines (id serial primary key, so_id integer not null references sales_orders(id), sku_id integer not null references skus(id), qty integer not null check (qty > 0), unit_price integer not null, unit_cost integer not null)`,
      `create table stock_movements (id serial primary key, at timestamptz not null default now(), sku_id integer not null references skus(id), change integer not null, reason text not null, order_number text not null)`,
      `create index stock_movements_sku on stock_movements (sku_id, at)`,
      `create index po_lines_po on po_lines (po_id)`,
      `create index so_lines_so on so_lines (so_id)`,
      `create table app_meta (key text primary key, value text not null)`,
    ],
  },
];

export const latestMigration = migrations[migrations.length - 1].name;
