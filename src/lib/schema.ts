import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

// Money is stored as integer centavos.

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  design: text("design").notNull(),
  designCode: text("design_code").notNull(),
  colour: text("colour").notNull(),
  colourCode: text("colour_code").notNull(),
});

export const skus = pgTable("skus", {
  id: serial("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  productId: integer("product_id").notNull(),
  size: text("size").notNull(),
  sizeRank: integer("size_rank").notNull(),
  cost: integer("cost").notNull(),
  price: integer("price").notNull(),
  reorderLevel: integer("reorder_level").notNull(),
  onHand: integer("on_hand").notNull().default(0),
});

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contact: text("contact").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contact: text("contact").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
});

export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  number: text("number"),
  supplierId: integer("supplier_id").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  orderedAt: timestamp("ordered_at", { withTimezone: true }),
  receivedAt: timestamp("received_at", { withTimezone: true }),
});

export const poLines = pgTable("po_lines", {
  id: serial("id").primaryKey(),
  poId: integer("po_id").notNull(),
  skuId: integer("sku_id").notNull(),
  qty: integer("qty").notNull(),
  unitCost: integer("unit_cost").notNull(),
});

export const salesOrders = pgTable("sales_orders", {
  id: serial("id").primaryKey(),
  number: text("number"),
  customerId: integer("customer_id").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
});

export const soLines = pgTable("so_lines", {
  id: serial("id").primaryKey(),
  soId: integer("so_id").notNull(),
  skuId: integer("sku_id").notNull(),
  qty: integer("qty").notNull(),
  unitPrice: integer("unit_price").notNull(),
  unitCost: integer("unit_cost").notNull(),
});

export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  at: timestamp("at", { withTimezone: true }).notNull(),
  skuId: integer("sku_id").notNull(),
  change: integer("change").notNull(),
  reason: text("reason").notNull(),
  orderNumber: text("order_number").notNull(),
});

export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
