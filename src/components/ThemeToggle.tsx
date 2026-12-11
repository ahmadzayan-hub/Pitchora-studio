"use client";

import { useEffect } from "react";
import { setLocalStorageItem, useIsClient, useStoreSnapshot } from "@/lib/client-store";
import { useT } from "@/lib/i18n/I18nProvider";

type Theme = "light" | "dark" | "system";
const KEY = "po_theme_v1";

function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const wantDark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", wantDark);
}

// Survives a failed localStorage write (private mode) for the rest of the visit.
let sessionTheme: Theme | null = null;

function readInitial(): Theme {
  if (typeof window === "undefined") return "system";
  if (sessionTheme) return sessionTheme;
  try {
    const v = window.localStorage.getItem(KEY) as Theme | null;
    if (v === "light" || v === "dark" || v === "system") return v;
  } catch { /* ignore */ }
  return "system";
}

/**
 * Three-state theme toggle: light / dark / system.
 *
 * Persists in localStorage (`po_theme_v1`) and respects the OS preference
 * when set to "system". Listens for OS changes while in system mode so the
 * UI tracks Night Shift / Auto-dark schedules without a refresh.
 */
export default function ThemeToggle() {
  const t = useT();
  // The stored theme is browser-only: "system" on the server and during
  // hydration, then the stored value. `mounted` is false until hydration is done.
  const theme = useStoreSnapshot<Theme>(readInitial, () => "system");
  const mounted = useIsClient();

  useEffect(() => {
    if (!mounted) return;
    applyTheme(theme);

    // Track OS preference while in "system" mode
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (readInitial() === "system") applyTheme("system");
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, [mounted, theme]);

  function pick(next: Theme) {
    sessionTheme = next;
    applyTheme(next);                 // update the <html> class first: other components read it
    setLocalStorageItem(KEY, next);   // then notify subscribers
  }

  if (!mounted) {
    // Avoid hydration mismatch on first paint
    return <span className="w-9 h-9 inline-block" aria-hidden="true" />;
  }

  // Cycle order: system → light → dark → system
  const next: Theme = theme === "system" ? "light" : theme === "light" ? "dark" : "system";
  const label =
    theme === "light" ? t("theme.light") :
    theme === "dark"  ? t("theme.dark")  : t("theme.system");

  return (
    <button
      type="button"
      onClick={() => pick(next)}
      aria-label={`${t("theme.label")}: ${label}`}
      title={`${t("theme.label")}: ${label}`}
      className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-300 dark:border-slate-700 hover:border-brand-400 transition text-base"
    >
      <span aria-hidden="true">
        {theme === "light" ? "☀️" : theme === "dark" ? "🌙" : "🌗"}
      </span>
    </button>
  );
}
