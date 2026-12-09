import { money } from "@/lib/format";

const label = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** Confirmed sales per day; the last bar is today. */
export function SalesChart({ days }: { days: { day: string; total: number; orders: number }[] }) {
  const max = Math.max(...days.map((d) => d.total), 1);
  return (
    <figure className="flex flex-col justify-end">
      <div className="flex h-52 items-end gap-[3px] sm:gap-1 lg:h-60" role="img" aria-label={`Daily sales for the last ${days.length} days`}>
        {days.map((d, i) => {
          const date = new Date(`${d.day}T00:00:00Z`);
          const isToday = i === days.length - 1;
          const h = d.total > 0 ? Math.max(3, (d.total / max) * 100) : 1.5;
          return (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div
                className={`bar-in w-full rounded-t-[3px] ${isToday ? "bg-yellow" : d.total > 0 ? "bg-ink-2 group-hover:bg-ink" : "bg-slate-200"}`}
                style={{ height: `${h}%`, animationDelay: `${i * 14}ms` }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block">
                <span className="block font-semibold">{money(d.total)}</span>
                <span className="text-white/70">
                  {isToday ? "Today" : weekday.format(date)}, {d.orders} {d.orders === 1 ? "order" : "orders"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-[3px] text-[0.6875rem] text-muted sm:gap-1" aria-hidden>
        {days.map((d, i) => (
          <span key={d.day} className="flex-1 whitespace-nowrap">
            {i === days.length - 1 ? "Today" : i % 7 === 1 && i < days.length - 3 ? label.format(new Date(`${d.day}T00:00:00Z`)) : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}
