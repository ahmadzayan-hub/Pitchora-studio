"use client";

import {
  defaultFor,
  listFor,
  preferredStorageKey,
  type VoiceLocale
} from "@/lib/voice-locales";
import { setLocalStorageItem, useLocalStorageItem } from "@/lib/client-store";

export const SMART_SUBMIT_KEY = "po_smart_submit_v1";

// Distinguishes "the server render" from "no stored preference".
const SERVER = "\u0000server";

/**
 * The preferred voice for a UI locale, or null on the server and during
 * hydration (before browser storage can be read). After hydration it is always
 * a locale: the stored one, or the default for the UI language.
 */
export function usePreferredVoice(uiLocale: "en" | "ar"): VoiceLocale | null {
  const code = useLocalStorageItem(preferredStorageKey(uiLocale), SERVER, null);
  if (code === SERVER) return null;
  return listFor(uiLocale).find((v) => v.code === code) ?? defaultFor(uiLocale);
}

/** The smart-submit preference: off on the server, during hydration and when storage is unavailable. */
export function useSmartSubmit(): [boolean, (next: boolean) => void] {
  const raw = useLocalStorageItem(SMART_SUBMIT_KEY, null);
  return [raw === "1", (next) => setLocalStorageItem(SMART_SUBMIT_KEY, next ? "1" : "0")];
}
