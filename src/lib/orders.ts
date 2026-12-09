// Order actions against the database. The stock rules come from ./stock.
import { sql, eq, inArray, asc } from "drizzle-orm";
import { getDb } from "./db";
import * as t from "./schema";
import { receive, confirm, canMovePo, canMoveSo, type Line, type Movement, type PoStatus, type SoStatus } from "./stock";

export class UserError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export type LineInput = { sku: string; qty: number };

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

async function resolveLines(tx: Tx, input: unknown) {
  if (!Array.isArray(input) || input.length === 0) throw new UserError("Add at least one line.");
  const lines = input.map((l) => {
    const sku = typeof l?.sku === "string" ? l.sku.trim().toUpperCase() : "";
    const qty = Number(l?.qty);
    if (!sku) throw new UserError("Every line needs a SKU.");
    if (!Number.isInteger(qty) || qty <= 0 || qty > 10000) throw new UserError(`Quantity for ${sku} must be a whole number from 1 to 10000.`);
    return { sku, qty };
  });
  const rows = await tx.select().from(t.skus).where(inArray(t.skus.sku, [...new Set(lines.map((l) => l.sku))]));
  const bySku = new Map(rows.map((r) => [r.sku, r]));
  return lines.map((l) => {
    const s = bySku.get(l.sku);
    if (!s) throw new UserError(`There is no SKU ${l.sku}.`);
    return { ...l, row: s };
  });
}

export async function createSalesOrder(customerId: unknown, lines: unknown) {
  return getDb().transaction(async (tx) => {
    const [c] = await tx.select().from(t.customers).where(eq(t.customers.id, Number(customerId) || 0));
    if (!c) throw new UserError("Choose a customer.");
    const resolved = await resolveLines(tx, lines);
    const [so] = await tx.insert(t.salesOrders).values({ customerId: c.id, status: "draft", createdAt: new Date() }).returning();
    await tx.insert(t.soLines).values(resolved.map((l) => ({ soId: so.id, skuId: l.row.id, qty: l.qty, unitPrice: l.row.price, unitCost: l.row.cost })));
    return { id: so.id, number: so.number! };
  });
}

export async function createPurchaseOrder(supplierId: unknown, lines: unknown) {
  return getDb().transaction(async (tx) => {
    const [s] = await tx.select().from(t.suppliers).where(eq(t.suppliers.id, Number(supplierId) || 0));
    if (!s) throw new UserError("Choose a supplier.");
    const resolved = await resolveLines(tx, lines);
    const [po] = await tx.insert(t.purchaseOrders).values({ supplierId: s.id, status: "draft", createdAt: new Date() }).returning();
    await tx.insert(t.poLines).values(resolved.map((l) => ({ poId: po.id, skuId: l.row.id, qty: l.qty, unitCost: l.row.cost })));
    return { id: po.id, number: po.number! };
  });
}

// Locks the order's SKU rows (in id order) and returns their stock and lines.
async function lockStock(tx: Tx, lines: { skuId: number; qty: number }[]) {
  const ids = [...new Set(lines.map((l) => l.skuId))].sort((a, b) => a - b);
  const rows = await tx.select({ id: t.skus.id, sku: t.skus.sku, onHand: t.skus.onHand }).from(t.skus).where(inArray(t.skus.id, ids)).orderBy(asc(t.skus.id)).for("update");
  const skuName = new Map(rows.map((r) => [r.id, r.sku]));
  const stock = new Map(rows.map((r) => [r.id, r.onHand]));
  const ruleLines: Line[] = lines.map((l) => ({ skuId: l.skuId, sku: skuName.get(l.skuId)!, qty: l.qty }));
  return { stock, ruleLines };
}

async function applyStock(tx: Tx, stock: Map<number, number>, movements: Movement[], at: Date) {
  for (const m of movements) {
    await tx.update(t.skus).set({ onHand: stock.get(m.skuId)! }).where(eq(t.skus.id, m.skuId));
  }
  if (movements.length) await tx.insert(t.stockMovements).values(movements.map((m) => ({ ...m, at })));
}

export async function moveSalesOrder(id: number, to: SoStatus) {
  return getDb().transaction(async (tx) => {
    const [so] = await tx.select().from(t.salesOrders).where(eq(t.salesOrders.id, id)).for("update");
    if (!so) throw new UserError("That sales order does not exist.", 404);
    if (!canMoveSo(so.status as SoStatus, to)) throw new UserError(`${so.number} is ${so.status} and cannot be marked ${to}.`, 409);
    const now = new Date();
    if (to === "confirmed") {
      const lines = await tx.select().from(t.soLines).where(eq(t.soLines.soId, id));
      const { stock, ruleLines } = await lockStock(tx, lines);
      const res = confirm(stock, ruleLines, so.number!);
      if (!res.ok) throw new UserError(res.error, 409);
      await applyStock(tx, res.stock, res.movements, now);
      await tx.update(t.salesOrders).set({ status: "confirmed", confirmedAt: now }).where(eq(t.salesOrders.id, id));
    } else {
      await tx.update(t.salesOrders).set({ status: "delivered", deliveredAt: now }).where(eq(t.salesOrders.id, id));
    }
    return { id, number: so.number!, status: to };
  });
}

export async function movePurchaseOrder(id: number, to: PoStatus) {
  return getDb().transaction(async (tx) => {
    const [po] = await tx.select().from(t.purchaseOrders).where(eq(t.purchaseOrders.id, id)).for("update");
    if (!po) throw new UserError("That purchase order does not exist.", 404);
    if (!canMovePo(po.status as PoStatus, to)) throw new UserError(`${po.number} is ${po.status} and cannot be marked ${to}.`, 409);
    const now = new Date();
    if (to === "received") {
      const lines = await tx.select().from(t.poLines).where(eq(t.poLines.poId, id));
      const { stock, ruleLines } = await lockStock(tx, lines);
      const res = receive(stock, ruleLines, po.number!);
      await applyStock(tx, res.stock, res.movements, now);
      await tx.update(t.purchaseOrders).set({ status: "received", receivedAt: now }).where(eq(t.purchaseOrders.id, id));
    } else {
      await tx.update(t.purchaseOrders).set({ status: "ordered", orderedAt: now }).where(eq(t.purchaseOrders.id, id));
    }
    return { id, number: po.number!, status: to };
  });
}

export async function healthCheck() {
  const db = getDb();
  await db.execute(sql`select 1`);
  const mig = await db.execute<{ name: string }>(sql`select name from _migrations order by name desc limit 1`).catch(() => []);
  const seeded = await db.execute<{ value: string }>(sql`select value from app_meta where key = 'seeded_at'`).catch(() => []);
  return { migration: mig[0]?.name ?? null, seeded: seeded.length > 0 };
}
