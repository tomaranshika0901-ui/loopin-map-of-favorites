import { useEffect, useSyncExternalStore } from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "loopin-theme-v1";
export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#FAF5EE",
  dark: "#0B0300",
};

type ThemeSnapshot = {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
};

const listeners = new Set<() => void>();
let preference: ThemePreference = "system";
let hydrated = false;
let mediaQuerySubscribed = false;
let snapshot: ThemeSnapshot = { preference: "system", resolvedTheme: "dark" };
const SERVER_SNAPSHOT: ThemeSnapshot = { preference: "system", resolvedTheme: "dark" };

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "dark";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(pref: ThemePreference, systemTheme = getSystemTheme()): ResolvedTheme {
  return pref === "system" ? systemTheme : pref;
}

export function readSavedTheme(): ThemePreference {
  try {
    if (typeof window === "undefined" || typeof window.localStorage?.getItem !== "function") {
      return "system";
    }
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(raw) ? raw : "system";
  } catch {
    return "system";
  }
}

function saveThemePreference(pref: ThemePreference) {
  try {
    if (typeof window !== "undefined" && typeof window.localStorage?.setItem === "function") {
      window.localStorage.setItem(THEME_STORAGE_KEY, pref);
    }
  } catch {
    /* ignore storage errors */
  }
}

export function applyThemeToDocument(pref: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(pref);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");
    root.dataset["theme"] = resolved;
    root.dataset["themePreference"] = pref;
    root.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", THEME_COLORS[resolved]);
    }
  }
  return resolved;
}

function emit() {
  const resolvedTheme = resolveTheme(preference);
  snapshot = { preference, resolvedTheme };
  listeners.forEach((listener) => listener());
}

function ensureSystemListener() {
  if (
    mediaQuerySubscribed ||
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return;
  }
  mediaQuerySubscribed = true;
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    if (preference === "system") {
      applyThemeToDocument("system");
      emit();
    }
  };
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", onChange);
  } else if (typeof mq.addListener === "function") {
    mq.addListener(onChange);
  }
}

export function setThemePreference(next: ThemePreference) {
  preference = next;
  hydrated = true;
  saveThemePreference(next);
  applyThemeToDocument(next);
  emit();
}

export function resetThemePreferenceForTests() {
  preference = "system";
  hydrated = false;
  mediaQuerySubscribed = false;
  emit();
}

export function useTheme() {
  useEffect(() => {
    ensureSystemListener();
    if (!hydrated) {
      hydrated = true;
      preference = readSavedTheme();
      applyThemeToDocument(preference);
      emit();
    }
  }, []);

  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => SERVER_SNAPSHOT,
  );

  return {
    preference: current.preference,
    resolvedTheme: current.resolvedTheme,
    setPreference: setThemePreference,
  };
}

/**
 * Synchronous head script to apply the saved or OS-matched theme before first paint,
 * avoiding any flash of the wrong theme across SSR and reloads.
 */
export const THEME_INIT_SCRIPT = `(() => {
  try {
    var key = "${THEME_STORAGE_KEY}";
    var saved = window.localStorage ? window.localStorage.getItem(key) : null;
    var pref = saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
    var isDark = pref === "dark" || (pref === "system" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    var resolved = isDark ? "dark" : "light";
    var root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.dataset.theme = resolved;
    root.dataset.themePreference = pref;
    root.style.colorScheme = resolved;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isDark ? "${THEME_COLORS.dark}" : "${THEME_COLORS.light}");
  } catch (e) {}
})();`;
