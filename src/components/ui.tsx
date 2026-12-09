import type { ReactNode } from "react";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-line bg-panel ${className}`}>
      {title && <h2 className="border-b border-line px-4 py-2 text-sm font-semibold">{title}</h2>}
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

const tone: Record<string, string> = {
  draft: "bg-stone-100 text-stone-700",
  ordered: "bg-amber-100 text-amber-800",
  confirmed: "bg-amber-100 text-amber-800",
  received: "bg-emerald-100 text-emerald-800",
  delivered: "bg-emerald-100 text-emerald-800",
};

export function Status({ status }: { status: string }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-medium capitalize ${tone[status] ?? ""}`}>{status}</span>;
}

export function NoDb() {
  return (
    <div className="rounded-lg border border-line bg-panel p-6 text-sm">
      The database is not configured yet. Connect one and redeploy; the app creates its tables and demo data at start.
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-6 text-sm text-muted">{children}</p>;
}
