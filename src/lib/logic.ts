// Pure date / pricing / availability rules (unit-tested).
export const pad = (n: number) => String(n).padStart(2, "0");
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s: string) => {
  const [y = 1970, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const todayISO = () => toISO(new Date());
export const addDays = (s: string, n: number) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 864e5);
export const rangeDates = (a: string, b: string) => {
  const out: string[] = [];
  for (let d = a; d <= b; d = addDays(d, 1)) out.push(d);
  return out;
};
/** 22 → 25 = 3 days; same-day = 1 day */
export const rentalDays = (start: string, end: string) => Math.max(1, daysBetween(start, end));

export const SERVICE_FEE_RATE = 0.05;

export function priceBreakdown(pricePerDay: number, deposit: number, start: string, end: string) {
  const days = rentalDays(start, end);
  const subtotal = pricePerDay * days;
  const fee = pricePerDay === 0 ? 0 : Math.round(subtotal * SERVICE_FEE_RATE);
  return { days, subtotal, fee, deposit, total: subtotal + fee + deposit };
}

export const rangesOverlap = (aS: string, aE: string, bS: string, bE: string) =>
  aS <= bE && bS <= aE;

export const RESERVING = ["confirmed", "in_use"] as const;

export function rangeIsFree(start: string, end: string, unavailable: Set<string>) {
  return rangeDates(start, end).every((d) => !unavailable.has(d));
}

export const fmtDate = (s: string) =>
  parseISO(s).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
export const fmtDateRange = (start: string, end: string) =>
  `${fmtDate(start).replace(",", "")} – ${fmtDate(end).replace(",", "")}`;
export const fmtShort = (s: string) =>
  parseISO(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const fmtCompactRange = (start: string, end: string) => {
  if (start === end) return fmtShort(start);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return sameMonth
    ? `${Number(start.slice(8))}–${fmtShort(end)}`
    : `${fmtShort(start)}–${fmtShort(end)}`;
};
export const formatOfferCount = (count: number) => `${count} offer${count === 1 ? "" : "s"}`;
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
