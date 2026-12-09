import { describe, it, expect } from "vitest";
import { receive, confirm, orderTotal, grossProfit, canMovePo, canMoveSo } from "./stock";

const lines = [
  { skuId: 1, sku: "TT-KALYE-BLK-M", qty: 5 },
  { skuId: 2, sku: "TT-KALYE-BLK-L", qty: 3 },
];

describe("receive", () => {
  it("adds quantities to stock and records movements", () => {
    const r = receive(new Map([[1, 2]]), lines, "PO-0001");
    expect(r.stock.get(1)).toBe(7);
    expect(r.stock.get(2)).toBe(3);
    expect(r.movements).toEqual([
      { skuId: 1, change: 5, reason: "Received", orderNumber: "PO-0001" },
      { skuId: 2, change: 3, reason: "Received", orderNumber: "PO-0001" },
    ]);
  });
  it("does not change the stock it was given", () => {
    const s = new Map([[1, 2]]);
    receive(s, lines, "PO-0001");
    expect(s.get(1)).toBe(2);
  });
  it("rejects zero or negative quantities", () => {
    expect(() => receive(new Map(), [{ skuId: 1, sku: "X", qty: 0 }], "PO-0002")).toThrow();
  });
});

describe("confirm", () => {
  it("takes quantities from stock", () => {
    const r = confirm(new Map([[1, 10], [2, 3]]), lines, "SO-0001");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.stock.get(1)).toBe(5);
      expect(r.stock.get(2)).toBe(0);
      expect(r.movements.map((m) => m.change)).toEqual([-5, -3]);
    }
  });
  it("refuses more than is on hand, with a plain sentence, and changes nothing", () => {
    const s = new Map([[1, 10], [2, 2]]);
    const r = confirm(s, lines, "SO-0002");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe("SO-0002 cannot be confirmed: TT-KALYE-BLK-L has 2 on hand but the order needs 3.");
    expect(s.get(2)).toBe(2);
  });
  it("checks repeated SKUs together", () => {
    const r = confirm(new Map([[1, 6]]), [lines[0], { ...lines[0], qty: 2 }], "SO-0003");
    expect(r.ok).toBe(false);
  });
  it("refuses an order with no lines", () => {
    expect(confirm(new Map(), [], "SO-0004").ok).toBe(false);
  });
});

describe("totals", () => {
  it("sums qty × unit", () => {
    expect(orderTotal([{ qty: 3, unit: 22000 }, { qty: 2, unit: 35050 }])).toBe(136100);
  });
  it("gross profit is sales minus buying cost", () => {
    expect(grossProfit([{ qty: 4, unitPrice: 35000, unitCost: 18000 }, { qty: 1, unitPrice: 22000, unitCost: 12000 }])).toBe(78000);
  });
});

describe("status changes", () => {
  it("purchase orders go draft → ordered → received", () => {
    expect(canMovePo("draft", "ordered")).toBe(true);
    expect(canMovePo("ordered", "received")).toBe(true);
    expect(canMovePo("draft", "received")).toBe(false);
    expect(canMovePo("received", "ordered")).toBe(false);
  });
  it("sales orders go draft → confirmed → delivered", () => {
    expect(canMoveSo("draft", "confirmed")).toBe(true);
    expect(canMoveSo("confirmed", "delivered")).toBe(true);
    expect(canMoveSo("draft", "delivered")).toBe(false);
  });
});
