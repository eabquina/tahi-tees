const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric" });

/** Centavos to "₱1,234.50". */
export function money(centavos: number | string | null | undefined): string {
  return peso.format(Number(centavos ?? 0) / 100);
}
export function when(d: Date | string | null | undefined): string {
  return d ? dateTime.format(new Date(d)) : "—";
}
export function day(d: Date | string | null | undefined): string {
  return d ? date.format(new Date(d)) : "—";
}
