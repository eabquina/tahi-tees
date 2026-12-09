import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { Nav, NavList } from "@/components/Nav";

export const metadata: Metadata = {
  title: "Tahi Tees",
  description: "Stock and orders for Tahi Tees, a fictional T-shirt trading company in Quezon City.",
};

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-yellow">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
          <path d="M8 3.5 4 5.5 1.8 10l3.4 1.6L6.5 9.5V21h11V9.5l1.3 2.1 3.4-1.6L20 5.5l-4-2c-.6 1.3-2 2.2-4 2.2S8.6 4.8 8 3.5Z" fill="#1c2541" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block text-lg font-extrabold text-white [font-stretch:125%]">Tahi Tees</span>
        <span className="block text-xs text-white/55">Quezon City</span>
      </span>
    </Link>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <aside className="sticky top-0 z-10 bg-ink px-4 py-3 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:gap-8 lg:px-4 lg:py-6">
          <div className="mb-3 lg:mb-0 lg:px-2">
            <Brand />
          </div>
          <Suspense fallback={<NavList path={null} />}>
            <Nav />
          </Suspense>
          <p className="mt-auto hidden px-3 text-xs leading-relaxed text-white/45 lg:block">
            Demo with fictional data. There is no sign-in.
          </p>
        </aside>
        <main className="lg:pl-64">
          <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
            <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>{children}</Suspense>
          </div>
        </main>
      </body>
    </html>
  );
}
