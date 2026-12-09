import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  accountService,
  checkUsernameAvailability,
  displayNameSchema,
  formatMemberSince,
  getInitials,
  isValidIndianPhone,
  normalizePhoneDigits,
  upiSchema,
} from "@/lib/account";
import { actions, useStore } from "@/lib/store";

describe("onboarding & account helpers", () => {
  it("validates +91 mobile numbers and demo 4-digit OTPs", () => {
    expect(normalizePhoneDigits("+91 98765-43210")).toBe("9198765432");
    expect(isValidIndianPhone("9876543210")).toBe(true);
    expect(isValidIndianPhone("12345")).toBe(false);
    expect(accountService.sendOtp("9876543210")).toEqual({ ok: true });
    expect(accountService.verifyOtp("9876543210", "0000")).toEqual({
      ok: true,
      phone: "+91 9876543210",
    });
    expect("error" in accountService.verifyOtp("9876543210", "12")).toBe(true);
  });

  it("validates display names (2-30 chars) and username availability", () => {
    expect(displayNameSchema.safeParse("A").success).toBe(false);
    expect(displayNameSchema.safeParse("Anshika").success).toBe(true);
    expect(displayNameSchema.safeParse("x".repeat(31)).success).toBe(false);

    expect(checkUsernameAvailability("rohan_s")).toEqual({
      valid: true,
      available: false,
      message: "taken",
    });
    expect(checkUsernameAvailability("priya_2026")).toEqual({
      valid: true,
      available: true,
      message: "available",
    });
    expect(checkUsernameAvailability("Bad-Name").valid).toBe(false);
  });

  it("extracts initials, formats member since, and validates UPI IDs", () => {
    expect(getInitials("Anshika T.")).toBe("AT");
    expect(getInitials("Rohan")).toBe("RO");
    expect(formatMemberSince(new Date(2026, 11, 9).getTime())).toBe("Dec 2026");
    expect(upiSchema.safeParse("anshika@okicici").success).toBe(true);
    expect(upiSchema.safeParse("invalid-upi").success).toBe(false);
  });
});

describe("onboarding store flow & reset", () => {
  it("completes onboarding, saves UPI ID, and resets cleanly back to intro", () => {
    const { result } = renderHook(() => useStore());
    act(() => actions.resetDemo());

    expect(result.current.onboarding.completed).toBe(false);
    expect(result.current.onboarding.step).toBe("intro");
    expect(result.current.onboarding.slide).toBe(0);
    expect(result.current.bookings).toHaveLength(0);
    expect(result.current.wishlist).toHaveLength(0);

    act(() => {
      actions.setOnboardingSlide(2);
      actions.completePhoneAuth("+91 9876543210");
    });
    expect(result.current.onboarding.step).toBe("profile");
    expect(result.current.user.phoneVerified).toBe(true);

    act(() => {
      actions.saveOnboardingProfile({
        name: "Kiran Verma",
        username: "kiran_v",
        area: "Green Park, Delhi",
        avatar: "",
      });
    });
    expect(result.current.onboarding.step).toBe("verify");
    expect(result.current.user.name).toBe("Kiran Verma");
    expect(result.current.user.username).toBe("kiran_v");

    act(() => {
      actions.completeOnboarding(false);
    });
    expect(result.current.onboarding.completed).toBe(true);
    expect(result.current.user.verified).toBe(false);

    act(() => {
      actions.verifyId();
      actions.saveUpiId("kiran@upi");
    });
    expect(result.current.user.verified).toBe(true);
    expect(result.current.user.upiId).toBe("kiran@upi");

    act(() => {
      actions.resetDemo();
    });
    expect(result.current.onboarding).toEqual({ completed: false, step: "intro", slide: 0 });
    expect(result.current.user.name).toBe("");
    expect(result.current.user.upiId).toBeUndefined();
    expect(result.current.user.verified).toBe(false);
  });
});
