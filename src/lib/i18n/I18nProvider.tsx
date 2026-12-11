"use client";

import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { notifyClientStore, useStoreSnapshot } from "@/lib/client-store";
import { dict, LOCALES, RTL_LOCALES, type Locale } from "./dictionaries";

interface I18nState {
  locale: Locale;
  dir: "ltr" | "rtl";
  setLocale: (l: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nState | null>(null);
const COOKIE = "po_locale";

function readInitialLocale(): Locale {
  if (typeof document === "undefined") return "en";
  const fromCookie = document.cookie
    .split("; ")
    .find((p) => p.startsWith(`${COOKIE}=`))
    ?.split("=")[1];
  if (fromCookie && (LOCALES as string[]).includes(fromCookie)) return fromCookie as Locale;
  try {
    const fromStorage = localStorage.getItem(COOKIE);
    if (fromStorage && (LOCALES as string[]).includes(fromStorage)) return fromStorage as Locale;
  } catch {
    /* storage unavailable: fall through to the browser language */
  }
  // Browser language fallback
  const nav = navigator.language || "en";
  if (nav.toLowerCase().startsWith("ar")) return "ar";
  return "en";
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // The locale lives in the cookie / storage / browser language, none of which
  // the server can see. It renders "en" on the server and during hydration, then
  // switches to the detected value without an extra setState-in-effect pass.
  const locale = useStoreSnapshot<Locale>(readInitialLocale, () => "en");

  // Keep <html dir lang> in step with the locale (a DOM side effect, no state).
  useEffect(() => {
    applyDirection(locale);
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    document.cookie = `${COOKIE}=${l};path=/;max-age=31536000;SameSite=Lax`;
    try {
      localStorage.setItem(COOKIE, l);
    } catch {
      /* the cookie still carries the choice */
    }
    applyDirection(l);
    notifyClientStore();
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const table = (dict as Record<Locale, Record<string, string>>)[locale];
      let s = table?.[key] ?? (dict.en as Record<string, string>)[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return s;
    },
    [locale]
  );

  const dir = (RTL_LOCALES as string[]).includes(locale) ? "rtl" : "ltr";

  const value = useMemo<I18nState>(() => ({ locale, dir, setLocale, t }), [locale, dir, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

function applyDirection(l: Locale) {
  if (typeof document === "undefined") return;
  const dir = (RTL_LOCALES as string[]).includes(l) ? "rtl" : "ltr";
  document.documentElement.setAttribute("dir", dir);
  document.documentElement.setAttribute("lang", l);
}

export function useI18n(): I18nState {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

export function useT() {
  return useI18n().t;
}
