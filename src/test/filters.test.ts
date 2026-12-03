import { describe, expect, it } from "vitest";
import {
  DEFAULT_MAX_KM,
  DISTANCE_OPTIONS,
  describeEmptyResults,
  formatDistance,
} from "@/lib/filters";

describe("explore filters", () => {
  it("offers the same five distance choices everywhere", () => {
    expect(DISTANCE_OPTIONS).toEqual([0.5, 1, 3, 5, 10]);
    expect(DISTANCE_OPTIONS.map(formatDistance)).toEqual([
      "500 m",
      "1 km",
      "3 km",
      "5 km",
      "10 km",
    ]);
  });

  it("describes the active price, category and distance in an empty result", () => {
    expect(describeEmptyResults({ category: "Home", price: "Paid", maxKm: 5 })).toBe(
      "No paid Home items within 5 km",
    );
  });

  it("includes search and same-day availability in an empty result", () => {
    expect(
      describeEmptyResults({
        category: "All",
        price: "Any",
        maxKm: DEFAULT_MAX_KM,
        query: "drill",
        availableToday: true,
      }),
    ).toBe("No items matching “drill” within 10 km available today");
  });
});
