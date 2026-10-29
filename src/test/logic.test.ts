import { describe, expect, it } from "vitest";
import { priceBreakdown, rangeIsFree, rangesOverlap, rentalDays } from "@/lib/logic";

describe("booking rules", () => {
  it("counts 22→25 as 3 rental days", () => {
    expect(rentalDays("2026-11-22", "2026-11-25")).toBe(3);
  });
  it("prices ₹300/day for 3 days with 5% fee and deposit", () => {
    const p = priceBreakdown(300, 2000, "2026-11-22", "2026-11-25");
    expect(p).toEqual({ days: 3, subtotal: 900, fee: 45, deposit: 2000, total: 2945 });
  });
  it("free items charge no rental or fee, only deposit", () => {
    const p = priceBreakdown(0, 500, "2026-11-01", "2026-11-03");
    expect(p.subtotal).toBe(0);
    expect(p.fee).toBe(0);
    expect(p.total).toBe(500);
  });
  it("detects overlapping bookings", () => {
    expect(rangesOverlap("2026-11-01", "2026-11-04", "2026-11-04", "2026-11-06")).toBe(true);
    expect(rangesOverlap("2026-11-01", "2026-11-03", "2026-11-04", "2026-11-06")).toBe(false);
  });
  it("rejects ranges containing unavailable dates", () => {
    expect(rangeIsFree("2026-11-01", "2026-11-05", new Set(["2026-11-03"]))).toBe(false);
  });
});
