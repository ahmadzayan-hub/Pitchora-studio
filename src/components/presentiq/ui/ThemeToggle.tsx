"use client";

import { useEffect } from "react";
import { setLocalStorageItem, useIsClient, useStoreSnapshot } from "@/lib/client-store";

/**
 * ThemeToggle — flips the Pitchora UI between dark (default) and light
 * by setting `data-pq-theme` on the wrapper. Persists across reloads in
 * localStorage. CSS overrides live in globals.css under
 * `[data-pq][data-pq-theme="light"]`.
 */
const STORAGE_KEY = "pq-theme";

type Theme = "dark" | "light";

// Survives a failed localStorage write (private mode) for the rest of the visit.
let sessionTheme: Theme | null = null;

function readInitial(): Theme {
  if (typeof window === "undefined") return "dark";
  if (sessionTheme) return sessionTheme;
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "light" || v === "dark") return v;
  } catch {
    /* private mode */
  }
  return "dark";
}

export function ThemeToggle() {
  // "dark" on the server and during hydration, then the stored theme.
  const theme = useStoreSnapshot<Theme>(readInitial, () => "dark");
  const mounted = useIsClient();

  useEffect(() => {
    if (!mounted) return;
    const root = document.querySelector("[data-pq]") as HTMLElement | null;
    if (root) root.setAttribute("data-pq-theme", theme);
  }, [theme, mounted]);

  function pick(value: Theme) {
    sessionTheme = value;
    setLocalStorageItem(STORAGE_KEY, value);
  }

  const next: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => pick(next)}
      className="pq-theme-toggle"
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      <span aria-hidden style={{ fontSize: "0.95rem", lineHeight: 1 }}>
        {theme === "dark" ? "☀" : "☾"}
      </span>
    </button>
  );
}
