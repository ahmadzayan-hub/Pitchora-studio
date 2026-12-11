"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { notifyClientStore, useStoreSnapshot } from "@/lib/client-store";
import { TRANSLATIONS, type Lang, type TKey } from "./translations";

type Ctx = {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: (key: TKey) => string;
};

const I18nCtx = createContext<Ctx | null>(null);

const STORAGE_KEY = "pq_lang";

export function I18nProvider({ children, initial = "en" }: { children: ReactNode; initial?: Lang }) {
  // The saved language is browser-only. The server and the first client render use
  // `initial`; after hydration the stored value wins, with no setState-in-effect pass.
  const lang = useStoreSnapshot<Lang>(
    () => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === "en" || saved === "ar") return saved;
      } catch {}
      return initial;
    },
    () => initial
  );

  // Sync html dir + lang attributes whenever language changes.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    try { window.localStorage.setItem(STORAGE_KEY, l); } catch {}
    notifyClientStore();
  }, []);

  const toggleLang = useCallback(() => setLang(lang === "en" ? "ar" : "en"), [lang, setLang]);

  const tFn = useCallback((key: TKey) => {
    const entry = TRANSLATIONS[key];
    if (!entry) return key;
    return entry[lang] ?? entry.en;
  }, [lang]);

  const value = useMemo<Ctx>(() => ({
    lang,
    dir: lang === "ar" ? "rtl" : "ltr",
    setLang,
    toggleLang,
    t: tFn,
  }), [lang, setLang, toggleLang, tFn]);

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nCtx);
  if (!ctx) {
    // Soft fallback so server-rendered components don't crash if used outside provider.
    return {
      lang: "en",
      dir: "ltr",
      setLang: () => {},
      toggleLang: () => {},
      t: (key: TKey) => TRANSLATIONS[key]?.en ?? key,
    };
  }
  return ctx;
}
