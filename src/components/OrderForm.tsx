"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

type Sku = { sku: string; label: string; cost: number; price: number; on_hand: number };
type Party = { id: number; name: string };

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", minimumFractionDigits: 2 });
const money = (c: number) => peso.format(c / 100);

export function OrderForm({ kind, parties, skus }: { kind: "po" | "so"; parties: Party[]; skus: Sku[] }) {
  const router = useRouter();
  const [partyId, setPartyId] = useState("");
  const [lines, setLines] = useState([{ sku: "", qty: 1 }]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const bySku = useMemo(() => new Map(skus.map((s) => [s.sku, s])), [skus]);
  const unitOf = (sku: string) => {
    const s = bySku.get(sku);
    return s ? (kind === "po" ? s.cost : s.price) : 0;
  };
  const total = lines.reduce((sum, l) => sum + l.qty * unitOf(l.sku), 0);
  const isPo = kind === "po";

  function submit() {
    start(async () => {
      setError(null);
      const res = await fetch(isPo ? "/api/purchase-orders" : "/api/sales-orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ [isPo ? "supplierId" : "customerId"]: Number(partyId), lines: lines.filter((l) => l.sku) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.error ?? "That did not work.");
      router.push(`/${isPo ? "purchase-orders" : "sales-orders"}/${data.id}`);
    });
  }

  return (
    <div className="space-y-4 rounded-lg border border-line bg-panel p-4">
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{isPo ? "Supplier" : "Customer"}</span>
        <select value={partyId} onChange={(e) => setPartyId(e.target.value)} className="w-full max-w-sm rounded-md border border-line bg-white px-3 py-2">
          <option value="">Choose…</option>
          {parties.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>
      <datalist id="sku-list">
        {skus.map((s) => (
          <option key={s.sku} value={s.sku}>{s.label}</option>
        ))}
      </datalist>
      <table className="grid">
        <thead>
          <tr>
            <th>SKU</th>
            <th className="num">On hand</th>
            <th className="num">Qty</th>
            <th className="num">{isPo ? "Cost" : "Price"}</th>
            <th className="num">Line total</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => {
            const s = bySku.get(l.sku);
            return (
              <tr key={i}>
                <td>
                  <input
                    list="sku-list"
                    value={l.sku}
                    placeholder="TT-KALYE-BLK-M"
                    onChange={(e) => setLines(lines.map((x, k) => (k === i ? { ...x, sku: e.target.value.toUpperCase() } : x)))}
                    className="w-56 rounded-md border border-line px-2 py-1 font-mono text-xs"
                  />
                  {s && <div className="mt-1 text-xs text-muted">{s.label}</div>}
                </td>
                <td className="num">{s ? s.on_hand : "—"}</td>
                <td className="num">
                  <input
                    type="number"
                    min={1}
                    value={l.qty}
                    onChange={(e) => setLines(lines.map((x, k) => (k === i ? { ...x, qty: Math.max(1, Math.floor(Number(e.target.value) || 1)) } : x)))}
                    className="w-20 rounded-md border border-line px-2 py-1 text-right"
                  />
                </td>
                <td className="num">{s ? money(unitOf(l.sku)) : "—"}</td>
                <td className="num">{s ? money(l.qty * unitOf(l.sku)) : "—"}</td>
                <td>
                  {lines.length > 1 && (
                    <button type="button" onClick={() => setLines(lines.filter((_, k) => k !== i))} className="text-xs text-muted hover:text-ink">
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setLines([...lines, { sku: "", qty: 1 }])} className="rounded-md border border-line px-3 py-1.5 text-sm">
          Add line
        </button>
        <p className="text-sm">
          Total <span className="num ml-2 font-semibold">{money(total)}</span>
        </p>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="button" disabled={pending} onClick={submit} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {pending ? "Saving…" : `Save draft ${isPo ? "purchase" : "sales"} order`}
      </button>
    </div>
  );
}
