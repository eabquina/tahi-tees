import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tahi Tees",
  description: "Stock and orders for Tahi Tees, a fictional T-shirt trading company in Quezon City.",
};

const nav = [
  ["/", "Dashboard"],
  ["/products", "Products"],
  ["/stock", "Stock"],
  ["/purchase-orders", "Purchase orders"],
  ["/sales-orders", "Sales orders"],
  ["/customers", "Customers"],
  ["/suppliers", "Suppliers"],
] as const;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <header className="border-b border-line bg-panel">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="text-lg font-bold tracking-tight">
              Tahi <span className="text-accent">Tees</span>
            </Link>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {nav.map(([href, label]) => (
                <Link key={href} href={href} className="text-muted hover:text-ink">
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">
          <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>{children}</Suspense>
        </main>
      </body>
    </html>
  );
}
