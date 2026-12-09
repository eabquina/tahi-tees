// Stock rules as plain functions. No database here.

export type Line = { skuId: number; sku: string; qty: number };
export type Movement = { skuId: number; change: number; reason: string; orderNumber: string };
export type StockLevels = Map<number, number>;

export type PoStatus = "draft" | "ordered" | "received";
export type SoStatus = "draft" | "confirmed" | "delivered";

/** Receiving a purchase order adds each line's quantity to stock. */
export function receive(stock: StockLevels, lines: Line[], orderNumber: string) {
  const next = new Map(stock);
  const movements: Movement[] = [];
  for (const l of lines) {
    if (!Number.isInteger(l.qty) || l.qty <= 0) throw new Error(`Quantity for ${l.sku} must be a whole number above zero.`);
    next.set(l.skuId, (next.get(l.skuId) ?? 0) + l.qty);
    movements.push({ skuId: l.skuId, change: l.qty, reason: "Received", orderNumber });
  }
  return { stock: next, movements };
}

/** Confirming a sales order takes each line's quantity from stock, or is refused if any line needs more than is on hand. */
export function confirm(
  stock: StockLevels,
  lines: Line[],
  orderNumber: string,
): { ok: true; stock: StockLevels; movements: Movement[] } | { ok: false; error: string } {
  // Sum per SKU so two lines of the same SKU are checked together.
  const need = new Map<number, { sku: string; qty: number }>();
  for (const l of lines) {
    if (!Number.isInteger(l.qty) || l.qty <= 0) return { ok: false, error: `Quantity for ${l.sku} must be a whole number above zero.` };
    const cur = need.get(l.skuId);
    need.set(l.skuId, { sku: l.sku, qty: (cur?.qty ?? 0) + l.qty });
  }
  if (need.size === 0) return { ok: false, error: `${orderNumber} has no lines to confirm.` };
  for (const [skuId, n] of need) {
    const onHand = stock.get(skuId) ?? 0;
    if (n.qty > onHand) {
      return {
        ok: false,
        error: `${orderNumber} cannot be confirmed: ${n.sku} has ${onHand} on hand but the order needs ${n.qty}.`,
      };
    }
  }
  const next = new Map(stock);
  const movements: Movement[] = [];
  for (const [skuId, n] of need) {
    next.set(skuId, (next.get(skuId) ?? 0) - n.qty);
    movements.push({ skuId, change: -n.qty, reason: "Sold", orderNumber });
  }
  return { ok: true, stock: next, movements };
}

/** Sum of qty × unit amount, in centavos. */
export function orderTotal(lines: { qty: number; unit: number }[]): number {
  return lines.reduce((sum, l) => sum + l.qty * l.unit, 0);
}

/** Gross profit of sales lines: sales minus buying cost, in centavos. */
export function grossProfit(lines: { qty: number; unitPrice: number; unitCost: number }[]): number {
  return lines.reduce((sum, l) => sum + l.qty * (l.unitPrice - l.unitCost), 0);
}

const poNext: Record<PoStatus, PoStatus | null> = { draft: "ordered", ordered: "received", received: null };
const soNext: Record<SoStatus, SoStatus | null> = { draft: "confirmed", confirmed: "delivered", delivered: null };

export function canMovePo(from: PoStatus, to: PoStatus) {
  return poNext[from] === to;
}
export function canMoveSo(from: SoStatus, to: SoStatus) {
  return soNext[from] === to;
}
