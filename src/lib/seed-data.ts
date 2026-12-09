// Builds the fictional seed data. The same every time: a fixed random seed,
// with dates counted back from the day the seed runs (Asia/Manila).
import { receive, confirm, type Line, type StockLevels } from "./stock";

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DESIGNS = [
  { name: "Plain Crew", code: "PLAIN", cost: 12000, price: 22000, colours: ["BLK", "WHT", "GRY"] },
  { name: "Kalye", code: "KALYE", cost: 18000, price: 35000, colours: ["BLK", "WHT", "NVY"] },
  { name: "Jeepney", code: "JEEP", cost: 19500, price: 38000, colours: ["WHT", "MRN"] },
  { name: "Sampaguita", code: "SAMPA", cost: 18500, price: 36000, colours: ["WHT", "GRY"] },
  { name: "Alon", code: "ALON", cost: 20000, price: 39500, colours: ["NVY", "WHT", "BLK"] },
  { name: "Bahay Kubo", code: "KUBO", cost: 21000, price: 42000, colours: ["GRY", "MRN"] },
];
const COLOURS: Record<string, string> = { BLK: "Black", WHT: "White", GRY: "Heather Grey", NVY: "Navy", MRN: "Maroon" };
export const SIZES = ["XS", "S", "M", "L", "XL", "2XL"];
const SIZE_WEIGHT = [1, 3, 4, 4, 3, 1];
const BIG_PO = [8, 20, 30, 30, 20, 8];

export const SUPPLIERS = [
  { name: "Bulacan Knitworks", contact: "Marites Dela Cruz", phone: "0917 555 0101", city: "Marilao" },
  { name: "Divisoria Garment Supply", contact: "Ramon Uy", phone: "0918 555 0102", city: "Manila" },
  { name: "Mandaue Print House", contact: "Grace Villanueva", phone: "0919 555 0103", city: "Mandaue" },
];
export const CUSTOMERS = [
  { name: "Sari-Sari Threads", contact: "Joy Santos", phone: "0920 555 0201", city: "Marikina" },
  { name: "Loob Apparel Online", contact: "Paolo Reyes", phone: "0921 555 0202", city: "Pasig" },
  { name: "Kanto Tees", contact: "Bong Mercado", phone: "0922 555 0203", city: "Caloocan" },
  { name: "Bayan Streetwear", contact: "Ella Ramos", phone: "0923 555 0204", city: "Makati" },
  { name: "Isla Merch Co.", contact: "Migs Fernandez", phone: "0924 555 0205", city: "Taguig" },
  { name: "Tindahan ni Aling Rosa", contact: "Rosa Bautista", phone: "0925 555 0206", city: "Quezon City" },
  { name: "Hiraya Resellers", contact: "Dan Lopez", phone: "0926 555 0207", city: "Antipolo" },
  { name: "Pasalubong Corner", contact: "Liza Navarro", phone: "0927 555 0208", city: "Parañaque" },
];

const DAY = 86_400_000;
const MANILA_OFFSET = 8 * 3_600_000;

export function manilaMidnight(now: Date): number {
  const local = now.getTime() + MANILA_OFFSET;
  return local - (local % DAY) - MANILA_OFFSET;
}

export function buildSeed(now: Date) {
  const rnd = mulberry32(20261209);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
  const base = manilaMidnight(now);
  const sinceMidnight = now.getTime() - base;
  // A time on day d (0 = today, negative = past), never in the future.
  const at = (d: number, frac: number) =>
    new Date(d < 0 ? base + d * DAY + (8 + frac * 10) * 3_600_000 : base + frac * sinceMidnight * 0.9);

  const products: { id: number; design: string; designCode: string; colour: string; colourCode: string }[] = [];
  const skus: { id: number; sku: string; productId: number; size: string; sizeRank: number; cost: number; price: number; reorderLevel: number; onHand: number }[] = [];
  for (const d of DESIGNS) {
    for (const c of d.colours) {
      const pid = products.length + 1;
      products.push({ id: pid, design: d.name, designCode: d.code, colour: COLOURS[c], colourCode: c });
      SIZES.forEach((s, i) => {
        const big = s === "2XL";
        skus.push({
          id: skus.length + 1,
          sku: `TT-${d.code}-${c}-${s}`,
          productId: pid,
          size: s,
          sizeRank: i,
          cost: d.cost + (big ? 2000 : 0),
          price: d.price + (big ? 3000 : 0),
          reorderLevel: SIZE_WEIGHT[i] * 3,
          onHand: 0,
        });
      });
    }
  }
  const skusOf = (pid: number) => skus.filter((s) => s.productId === pid);
  const lineOf = (s: (typeof skus)[number], qty: number): Line => ({ skuId: s.id, sku: s.sku, qty });

  // Purchase orders: 6 opening orders cover every product, then 19 restocks.
  type Po = { id: number; supplierId: number; status: "draft" | "ordered" | "received"; createdAt: Date; orderedAt: Date | null; receivedAt: Date | null; day: number; lines: { skuId: number; qty: number; unitCost: number }[] };
  const pos: Po[] = [];
  const productIds = products.map((p) => p.id);
  for (let i = 0; i < 6; i++) {
    const day = -59 + Math.floor(i / 2);
    const mine = productIds.filter((_, k) => k % 6 === i);
    const lines = mine.flatMap((pid) => skusOf(pid).map((s) => ({ skuId: s.id, qty: BIG_PO[s.sizeRank], unitCost: s.cost })));
    pos.push({ id: 0, supplierId: (i % 3) + 1, status: "received", createdAt: at(day, rnd()), orderedAt: null, receivedAt: null, day, lines });
  }
  for (let i = 0; i < 19; i++) {
    const day = -52 + Math.round((i * 52) / 18);
    const count = int(1, 2);
    const chosen = new Set<number>();
    while (chosen.size < count) chosen.add(pick(productIds));
    const lines = [...chosen].flatMap((pid) => skusOf(pid).map((s) => ({ skuId: s.id, qty: SIZE_WEIGHT[s.sizeRank] * int(3, 5), unitCost: s.cost })));
    pos.push({ id: 0, supplierId: int(1, 3), status: "received", createdAt: at(day, rnd()), orderedAt: null, receivedAt: null, day, lines });
  }
  pos.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  pos.forEach((p, i) => {
    p.id = i + 1;
    const fromEnd = pos.length - i;
    if (fromEnd <= 2) p.status = "draft";
    else if (fromEnd <= 4) p.status = "ordered";
    if (p.status !== "draft") p.orderedAt = new Date(p.createdAt.getTime() + 2 * 3_600_000);
    if (p.status === "received") {
      // Received two days later (opening orders: the same day), never in the future.
      const r = p.createdAt.getTime() + (p.day <= -57 ? 6 : 48) * 3_600_000;
      p.receivedAt = new Date(Math.min(r, now.getTime() - 60_000));
    }
  });

  // Sales orders: 120 over the last 58 days, made only from stock on hand at the time.
  type So = { id: number; customerId: number; status: "draft" | "confirmed" | "delivered"; createdAt: Date; confirmedAt: Date | null; deliveredAt: Date | null; lines: { skuId: number; qty: number; unitPrice: number; unitCost: number }[] };
  const sos: So[] = [];
  const soTimes: Date[] = [];
  for (let i = 0; i < 120; i++) {
    const day = i >= 114 ? 0 : -57 + Math.floor((i * 57) / 114);
    soTimes.push(at(day, (i % 3) / 3 + rnd() / 3));
  }
  soTimes.sort((a, b) => a.getTime() - b.getTime());

  let stock: StockLevels = new Map();
  const movements: { at: Date; skuId: number; change: number; reason: string; orderNumber: string }[] = [];
  const receipts = pos.filter((p) => p.receivedAt).sort((a, b) => a.receivedAt!.getTime() - b.receivedAt!.getTime());
  let r = 0;
  const num = (prefix: string, id: number) => `${prefix}-${String(id).padStart(4, "0")}`;
  const applyReceiptsUntil = (t: number) => {
    while (r < receipts.length && receipts[r].receivedAt!.getTime() <= t) {
      const p = receipts[r++];
      const res = receive(stock, p.lines.map((l) => lineOf(skus[l.skuId - 1], l.qty)), num("PO", p.id));
      stock = res.stock;
      for (const m of res.movements) movements.push({ at: p.receivedAt!, ...m });
    }
  };

  soTimes.forEach((createdAt, i) => {
    const id = i + 1;
    const fromEnd = 120 - i;
    const status: So["status"] = fromEnd <= 3 ? "draft" : fromEnd <= 7 ? "confirmed" : "delivered";
    applyReceiptsUntil(createdAt.getTime());
    const available = skus.filter((s) => (stock.get(s.id) ?? 0) >= 2);
    const lineCount = int(1, 4);
    const chosen = new Map<number, number>();
    for (let k = 0; k < lineCount * 3 && chosen.size < lineCount; k++) {
      const s = pick(available);
      if (!chosen.has(s.id)) chosen.set(s.id, Math.min(int(2, 10), stock.get(s.id)!));
    }
    const lines = [...chosen].map(([skuId, qty]) => ({ skuId, qty, unitPrice: skus[skuId - 1].price, unitCost: skus[skuId - 1].cost }));
    let confirmedAt: Date | null = null;
    let deliveredAt: Date | null = null;
    if (status !== "draft") {
      confirmedAt = new Date(Math.min(createdAt.getTime() + 30 * 60_000, now.getTime() - 60_000));
      const res = confirm(stock, lines.map((l) => lineOf(skus[l.skuId - 1], l.qty)), num("SO", id));
      if (!res.ok) throw new Error(`Seed bug: ${res.error}`);
      stock = res.stock;
      for (const m of res.movements) movements.push({ at: confirmedAt, ...m });
      if (status === "delivered") deliveredAt = new Date(Math.min(confirmedAt.getTime() + int(1, 3) * DAY, now.getTime() - 60_000));
    }
    sos.push({ id, customerId: int(1, CUSTOMERS.length), status, createdAt, confirmedAt, deliveredAt, lines });
  });
  applyReceiptsUntil(now.getTime());

  for (const s of skus) s.onHand = stock.get(s.id) ?? 0;
  movements.sort((a, b) => a.at.getTime() - b.at.getTime());
  return { products, skus, suppliers: SUPPLIERS, customers: CUSTOMERS, pos, sos, movements };
}
