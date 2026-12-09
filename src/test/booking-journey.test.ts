import { describe, expect, it } from "vitest";
import {
  emptyJourney,
  transitionJourney,
  bothReturned,
  depositOnHold,
} from "@/lib/booking-journey";
import { actions, useStore } from "@/lib/store";
import { renderHook, act } from "@testing-library/react";

describe("demo booking journey", () => {
  it("keeps the Canon demo pickup code 4872 and refundable deposit ₹2,000", () => {
    const { result } = renderHook(() => useStore());
    act(() => actions.reset());
    const booking = result.current.bookings.find((b) => b.id === "b1");
    expect(booking?.code).toBe("4872");
    expect(result.current.items.find((i) => i.id === booking?.itemId)?.deposit).toBe(2000);
    act(() => {
      actions.journeyEvent("b1", { type: "pickup", photos: ["borrower-photo"] });
    });
    expect(result.current.bookings.find((b) => b.id === "b1")?.status).toBe("in_use");
    expect(result.current.bookings.find((b) => b.id === "b1")?.journey?.pickupPhotos).toEqual([
      "borrower-photo",
    ]);
  });
  it("moves to Returned only when both sides confirm with photos", () => {
    const { result } = renderHook(() => useStore());
    act(() => {
      actions.reset();
      actions.journeyEvent("b1", { type: "pickup", photos: [] });
    });
    act(() => {
      actions.journeyEvent("b1", { type: "return", role: "borrower", photos: ["borrower-return"] });
    });
    expect(result.current.bookings.find((b) => b.id === "b1")?.status).toBe("in_use");
    act(() => {
      actions.journeyEvent("b1", { type: "return", role: "owner", photos: ["owner-return"] });
    });
    expect(result.current.bookings.find((b) => b.id === "b1")?.status).toBe("returned");
  });
  it("rejects a return confirmation without condition photos", () => {
    expect(
      transitionJourney(emptyJourney(), { type: "return", role: "owner", photos: [] }).error,
    ).toBeDefined();
  });
  it("refunds only after both return confirmations and records the refund date", () => {
    let journey = emptyJourney();
    expect(transitionJourney(journey, { type: "refund", date: "2026-12-08" }).error).toBeDefined();
    journey = transitionJourney(journey, {
      type: "return",
      role: "borrower",
      photos: ["photo"],
    }).journey;
    expect(bothReturned(journey)).toBe(false);
    journey = transitionJourney(journey, {
      type: "return",
      role: "owner",
      photos: ["photo"],
    }).journey;
    expect(bothReturned(journey)).toBe(true);
    expect(
      transitionJourney(journey, { type: "refund", date: "2026-12-08" }).journey.refundedAt,
    ).toBe("2026-12-08");
  });
  it("holds the deposit after reporting until the problem is resolved", () => {
    let journey = emptyJourney();
    journey = transitionJourney(journey, {
      type: "return",
      role: "borrower",
      photos: ["photo"],
    }).journey;
    journey = transitionJourney(journey, {
      type: "return",
      role: "owner",
      photos: ["photo"],
    }).journey;
    journey = transitionJourney(journey, {
      type: "report",
      reason: "Item damaged",
      description: "Cracked lens",
      photos: ["damage"],
    }).journey;
    expect(depositOnHold(journey)).toBe(true);
    expect(
      transitionJourney(journey, { type: "refund", date: "2026-12-08" }).journey.refundedAt,
    ).toBeNull();
    journey = transitionJourney(journey, { type: "resolve" }).journey;
    expect(
      transitionJourney(journey, { type: "refund", date: "2026-12-08" }).error,
    ).toBeUndefined();
  });
  it("stores separate borrower and owner stars, quick tags, and optional comments", () => {
    let journey = emptyJourney();
    journey.returns.borrower.confirmed = true;
    journey.returns.owner.confirmed = true;
    journey = transitionJourney(journey, {
      type: "rate",
      role: "borrower",
      rating: { stars: 5, tags: ["On time", "As described"], comment: "" },
    }).journey;
    journey = transitionJourney(journey, {
      type: "rate",
      role: "owner",
      rating: { stars: 4, tags: ["Friendly", "Clean"], comment: "Thanks" },
    }).journey;
    expect(journey.ratings.borrower).toEqual({
      stars: 5,
      tags: ["On time", "As described"],
      comment: "",
    });
    expect(journey.ratings.owner?.stars).toBe(4);
    expect(
      transitionJourney(journey, {
        type: "rate",
        role: "owner",
        rating: { stars: 0, tags: [], comment: "" },
      }).error,
    ).toBeDefined();
  });
});
