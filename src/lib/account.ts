import { z } from "zod";

export const DEFAULT_NEIGHBOURHOOD = "Green Park, Delhi";

export const RESERVED_USERNAMES = new Set([
  "admin",
  "loopin",
  "support",
  "help",
  "me",
  "rohan_s",
  "neha_k",
  "arjun_m",
  "priya_r",
  "kabir_d",
]);

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Display name must be at least 2 characters")
  .max(30, "Keep display name under 30 characters");

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Use at least 3 characters")
  .max(20, "Keep username under 20 characters")
  .regex(/^[a-z0-9_]+$/, "Use only lowercase letters, numbers, and underscores");

export const upiSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/, "Enter a valid UPI ID (e.g. name@upi)");

export function normalizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 10);
}

export function isValidIndianPhone(digits: string): boolean {
  return /^[6-9]\d{9}$/.test(digits) || /^\d{10}$/.test(digits);
}

export function normalizeUsername(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "L";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function formatMemberSince(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
}

export function formatDisplayArea(area: string): string {
  const trimmed = area.trim();
  if (!trimmed) return DEFAULT_NEIGHBOURHOOD;
  return trimmed.toLowerCase().includes("delhi") ? trimmed : `${trimmed}, Delhi`;
}

export function checkUsernameAvailability(
  rawUsername: string,
  currentUsername?: string,
): { valid: boolean; available: boolean; message: string } {
  const cleaned = rawUsername.trim();
  if (!cleaned) {
    return { valid: false, available: false, message: "Choose a Loopin ID" };
  }
  const parsed = usernameSchema.safeParse(cleaned);
  if (!parsed.success) {
    return {
      valid: false,
      available: false,
      message: parsed.error.issues[0]?.message ?? "Invalid username",
    };
  }
  if (currentUsername && parsed.data === currentUsername) {
    return { valid: true, available: true, message: "available" };
  }
  if (RESERVED_USERNAMES.has(parsed.data)) {
    return { valid: true, available: false, message: "taken" };
  }
  return { valid: true, available: true, message: "available" };
}

export async function readAvatarPhoto(file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a photo under 5 MB.");
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP photo.");
  }
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Unable to read photo"));
    reader.onerror = () => reject(new Error("Unable to read photo"));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Choose a readable image"));
    img.src = source;
  });
  const scale = Math.min(1, 512 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to prepare photo");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.8);
}

/**
 * Adapter boundary for auth/onboarding APIs.
 * Replace these methods with real backend / DigiLocker calls without changing UI screens.
 */
export const accountService = {
  sendOtp(phoneDigits: string): { ok: true } | { error: string } {
    if (!isValidIndianPhone(phoneDigits)) {
      return { error: "Enter a valid 10-digit mobile number" };
    }
    return { ok: true };
  },
  verifyOtp(phoneDigits: string, otp: string): { ok: true; phone: string } | { error: string } {
    if (!isValidIndianPhone(phoneDigits)) {
      return { error: "Enter a valid 10-digit mobile number" };
    }
    if (!/^\d{4}$/.test(otp)) {
      return { error: "Enter any 4-digit code" };
    }
    return { ok: true, phone: `+91 ${phoneDigits}` };
  },
  verifyWithDigiLocker(): { verified: true } {
    return { verified: true };
  },
};
