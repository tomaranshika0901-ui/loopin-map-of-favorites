import { createElement } from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Logo } from "@/components/Logo";
import { actions } from "@/lib/store";
import {
  applyThemeToDocument,
  readSavedTheme,
  resetThemePreferenceForTests,
  resolveTheme,
  setThemePreference,
  THEME_COLORS,
  THEME_STORAGE_KEY,
  useTheme,
} from "@/lib/theme";

function mockMatchMedia(initialDark: boolean) {
  let dark = initialDark;
  const changeListeners = new Set<(e: MediaQueryListEvent) => void>();

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)" ? dark : false,
      media: query,
      onchange: null,
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        changeListeners.add(cb);
      },
      removeEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        changeListeners.delete(cb);
      },
      addListener: (cb: (e: MediaQueryListEvent) => void) => changeListeners.add(cb),
      removeListener: (cb: (e: MediaQueryListEvent) => void) => changeListeners.delete(cb),
      dispatchEvent: () => true,
    })),
  });

  return {
    setDark(next: boolean) {
      dark = next;
      const event = { matches: next } as MediaQueryListEvent;
      changeListeners.forEach((cb) => cb(event));
    },
  };
}

function createMemoryStorage() {
  const map = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    writable: true,
    value: {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
      removeItem: (k: string) => {
        map.delete(k);
      },
      clear: () => map.clear(),
    },
  });
}

describe("theme system", () => {
  beforeEach(() => {
    createMemoryStorage();
    resetThemePreferenceForTests();
    document.documentElement.className = "";
    document.documentElement.removeAttribute("data-theme");
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", THEME_COLORS.dark);
  });

  it("defaults to System Default and follows device appearance", () => {
    mockMatchMedia(false);
    expect(readSavedTheme()).toBe("system");
    expect(resolveTheme("system")).toBe("light");

    const { result } = renderHook(() => useTheme());
    expect(result.current.preference).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.dataset["theme"]).toBe("light");
  });

  it("switches immediately between Light, Dark, and System Default and saves preference", () => {
    const media = mockMatchMedia(true);
    const { result } = renderHook(() => useTheme());

    expect(result.current.preference).toBe("system");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    act(() => result.current.setPreference("light"));
    expect(result.current.preference).toBe("light");
    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      THEME_COLORS.light,
    );

    // Device changes while manual Light Mode is active -> stays Light Mode
    act(() => media.setDark(true));
    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    // Explicit Dark Mode
    act(() => result.current.setPreference("dark"));
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    // Back to System Default -> tracks live OS changes
    act(() => result.current.setPreference("system"));
    expect(result.current.resolvedTheme).toBe("dark");
    act(() => media.setDark(false));
    expect(result.current.resolvedTheme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("keeps saved theme intact when resetting account/demo data", () => {
    mockMatchMedia(true);
    setThemePreference("light");
    applyThemeToDocument("light");

    actions.resetDemo();
    expect(readSavedTheme()).toBe("light");
    expect(resolveTheme(readSavedTheme())).toBe("light");
  });

  it("switches Logo asset across Light, Dark, and System Default", () => {
    const media = mockMatchMedia(false);
    render(createElement(Logo, { size: "medium" }));

    const img = screen.getByAltText("Loopin") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/loopin-logo-light.png");

    act(() => setThemePreference("dark"));
    expect(img.getAttribute("src")).toBe("/loopin-logo.png");

    act(() => setThemePreference("light"));
    expect(img.getAttribute("src")).toBe("/loopin-logo-light.png");

    act(() => setThemePreference("system"));
    expect(img.getAttribute("src")).toBe("/loopin-logo-light.png");

    act(() => media.setDark(true));
    expect(img.getAttribute("src")).toBe("/loopin-logo.png");
  });
});
