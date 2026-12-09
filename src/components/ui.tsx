import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="display text-3xl md:text-4xl">{title}</h1>
        {sub && <div className="mt-2 max-w-2xl text-sm text-muted">{sub}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`overflow-hidden rounded-xl border border-line bg-panel ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          {title && <h2 className="text-[0.95rem] font-bold text-ink [font-stretch:110%]">{title}</h2>}
          {action && <div className="text-sm">{action}</div>}
        </div>
      )}
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

const tone: Record<string, [string, string]> = {
  draft: ["bg-slate-100 text-slate-700", "bg-slate-400"],
  ordered: ["bg-sky-50 text-sky-800", "bg-sky-500"],
  confirmed: ["bg-amber-50 text-amber-800", "bg-amber-500"],
  received: ["bg-emerald-50 text-emerald-800", "bg-emerald-500"],
  delivered: ["bg-emerald-50 text-emerald-800", "bg-emerald-500"],
};

export function Status({ status }: { status: string }) {
  const [box, dot] = tone[status] ?? ["bg-slate-100 text-slate-700", "bg-slate-400"];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${box}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {status}
    </span>
  );
}

export function Sku({ sku }: { sku: string }) {
  return <Link className="tag" href={`/stock/${sku}`}>{sku}</Link>;
}

/** On hand against the reorder level: the tick marks the reorder level. */
export function StockBar({ onHand, reorder }: { onHand: number; reorder: number }) {
  const scale = Math.max(reorder * 3, onHand, 1);
  const low = onHand <= reorder;
  const pct = Math.min(100, (onHand / scale) * 100);
  return (
    <div className="flex items-center justify-end gap-3">
      <div className="relative hidden h-2 w-28 rounded-full bg-slate-100 sm:block" aria-hidden>
        <div className={`h-2 rounded-full ${low ? "bg-red" : "bg-ink-2"}`} style={{ width: `${pct}%` }} />
        <div className="absolute -top-1 h-4 w-0.5 rounded bg-yellow" style={{ left: `${(reorder / scale) * 100}%` }} />
      </div>
      <span className={`num w-10 ${low ? "font-bold text-red" : ""}`}>{onHand}</span>
    </div>
  );
}

const shirt: Record<string, string> = { BLK: "#1f1f24", WHT: "#ffffff", GRY: "#9aa0a8", NVY: "#1f2d5a", MRN: "#7a1f2e" };

/** A small T-shirt in the product's colour. */
export function Swatch({ code, size = 22 }: { code: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0">
      <path
        d="M8 3.5 4 5.5 1.8 10l3.4 1.6L6.5 9.5V21h11V9.5l1.3 2.1 3.4-1.6L20 5.5l-4-2c-.6 1.3-2 2.2-4 2.2S8.6 4.8 8 3.5Z"
        fill={shirt[code] ?? "#cfd3da"}
        stroke="#1c2541"
        strokeOpacity={0.35}
        strokeWidth={1}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function NoDb() {
  return (
    <div className="rounded-xl border border-dashed border-line bg-panel p-8 text-sm">
      <p className="font-semibold text-ink">The database is not connected yet.</p>
      <p className="mt-1 text-muted">Connect one and redeploy. The app creates its tables and demo data when it starts.</p>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-8 text-center text-sm text-muted">{children}</p>;
}
