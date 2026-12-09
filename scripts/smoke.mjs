// Usage: node scripts/smoke.mjs https://tahi-tees.bosslabs.sh
// Plain fetch only. Prints one PASS/FAIL line per check; exits 1 on any failure.
const base = (process.argv[2] || "").replace(/\/$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error("Usage: node scripts/smoke.mjs <base-url>");
  process.exit(2);
}
let failed = 0;
const report = (ok, name, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
async function check(name, fn) {
  try {
    const r = await fn();
    report(r.ok, name, r.detail);
  } catch (e) {
    report(false, name, String(e?.message ?? e));
  }
}
const get = (p) => fetch(base + p, { redirect: "follow", headers: { "cache-control": "no-cache" } });
const post = (p, b) => fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b ?? {}) });
const json = async (res) => { try { return await res.json(); } catch { return null; } };

await check("health ok and seeded", async () => {
  const res = await get("/api/health");
  const j = await json(res);
  return { ok: res.status === 200 && j?.db === "ok" && j?.seeded === true && j?.migration === j?.latestMigration, detail: `${res.status} ${JSON.stringify(j)}` };
});

const pages = [
  ["/", ["Dashboard", "fictional", "Sales this month"]],
  ["/products", ["Kalye", "Jeepney"]],
  ["/stock", ["TT-KALYE-"]],
  ["/purchase-orders", ["PO-00", "Bulacan Knitworks"]],
  ["/sales-orders", ["SO-0", "Sari-Sari Threads"]],
  ["/customers", ["Sari-Sari Threads"]],
  ["/suppliers", ["Mandaue Print House"]],
];
for (const [path, needles] of pages) {
  await check(`page ${path} 200 with seeded names`, async () => {
    const res = await get(path);
    const html = await res.text();
    const missing = needles.filter((n) => !html.includes(n));
    return { ok: res.status === 200 && missing.length === 0, detail: `${res.status}${missing.length ? ` missing ${missing.join(", ")}` : ""}` };
  });
}

let customerId;
let sku;
await check("customers API lists seeded customers", async () => {
  const res = await get("/api/customers");
  const list = await json(res);
  customerId = Array.isArray(list) ? list[0]?.id : undefined;
  return { ok: res.status === 200 && Array.isArray(list) && list.length >= 8, detail: `${res.status} ${Array.isArray(list) ? list.length : "?"} customers` };
});

await check("create + confirm SO lowers stock by the ordered amount", async () => {
  // Find a SKU with stock to spare.
  for (const code of ["TT-PLAIN-BLK-M", "TT-PLAIN-WHT-M", "TT-PLAIN-BLK-L", "TT-PLAIN-WHT-L", "TT-KALYE-BLK-M"]) {
    const r = await json(await get(`/api/skus/${code}`));
    if (r?.onHand >= 3) { sku = r; break; }
  }
  if (!sku) return { ok: false, detail: "no SKU with at least 3 on hand" };
  const qty = 2;
  const created = await post("/api/sales-orders", { customerId, lines: [{ sku: sku.sku, qty }] });
  const so = await json(created);
  if (created.status !== 201) return { ok: false, detail: `create ${created.status} ${JSON.stringify(so)}` };
  const confirmed = await post(`/api/sales-orders/${so.id}/confirm`);
  if (confirmed.status !== 200) return { ok: false, detail: `confirm ${confirmed.status} ${JSON.stringify(await json(confirmed))}` };
  const after = await json(await get(`/api/skus/${sku.sku}`));
  return { ok: after?.onHand === sku.onHand - qty, detail: `${so.number} ${sku.sku}: ${sku.onHand} → ${after?.onHand}` };
});

await check("confirming more than on hand is refused", async () => {
  if (!sku) return { ok: false, detail: "no SKU from previous check" };
  const before = await json(await get(`/api/skus/${sku.sku}`));
  const qty = before.onHand + 1000;
  const so = await json(await post("/api/sales-orders", { customerId, lines: [{ sku: sku.sku, qty }] }));
  const res = await post(`/api/sales-orders/${so?.id}/confirm`);
  const j = await json(res);
  const after = await json(await get(`/api/skus/${sku.sku}`));
  const sentence = typeof j?.error === "string" && j.error.includes("cannot be confirmed");
  return { ok: res.status === 409 && sentence && after?.onHand === before.onHand, detail: `${res.status} "${j?.error}"; stock ${before.onHand} → ${after?.onHand}` };
});

console.log(failed ? `${failed} check(s) failed` : "All checks passed");
process.exit(failed ? 1 : 0);
