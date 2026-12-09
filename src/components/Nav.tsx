"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const icons: Record<string, string> = {
  "/": "M3 12 12 4l9 8M5 10v10h5v-6h4v6h5V10",
  "/products": "M8 3.5 4 5.5 1.8 10l3.4 1.6L6.5 9.5V21h11V9.5l1.3 2.1 3.4-1.6L20 5.5l-4-2c-.6 1.3-2 2.2-4 2.2S8.6 4.8 8 3.5Z",
  "/stock": "M3 7l9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4",
  "/purchase-orders": "M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3",
  "/sales-orders": "M12 21V9m0 0-4 4m4-4 4 4M4 7V4h16v3",
  "/customers": "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM21 19v-1a4 4 0 0 0-3-3.9M15.5 4.1a3 3 0 0 1 0 5.8",
  "/suppliers": "M3 7h11v10H3zM14 10h4l3 3v4h-7M7 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
};

const groups = [
  { label: "Overview", items: [["/", "Dashboard"]] },
  { label: "Inventory", items: [["/products", "Products"], ["/stock", "Stock"]] },
  { label: "Orders", items: [["/purchase-orders", "Purchase orders"], ["/sales-orders", "Sales orders"]] },
  { label: "People", items: [["/customers", "Customers"], ["/suppliers", "Suppliers"]] },
] as const;

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      <path d={d} />
    </svg>
  );
}

/** Highlights the current page. */
export function Nav() {
  return <NavList path={usePathname()} />;
}

/** The same links with no page highlighted, while the current path is not known yet. */
export function NavList({ path }: { path: string | null }) {
  const on = (href: string) => path !== null && (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-5 lg:overflow-visible">
      {groups.map((g) => (
        <div key={g.label} className="flex gap-1 lg:flex-col">
          <p className="hidden px-3 pb-1 text-xs font-medium text-white/45 lg:block">{g.label}</p>
          {g.items.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={on(href) ? "page" : undefined}
              className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                on(href) ? "bg-white/12 text-white shadow-[inset_3px_0_0_var(--yellow)]" : "text-white/70 hover:bg-white/6 hover:text-white"
              }`}
            >
              <Icon d={icons[href]} />
              {label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
