"use client";

import { useSyncExternalStore } from "react";

// Reading browser-only state (localStorage, the URL, media queries) during
// render is a hydration hazard: the server cannot see it. useSyncExternalStore
// solves this by rendering the server snapshot during hydration and then
// switching to the client snapshot, with no setState-in-effect and no extra
// effect pass. Every snapshot here is a primitive, so it is referentially stable.

const listeners = new Set<() => void>();

/** Tell subscribers that a value in browser storage changed in this tab. */
export function notifyClientStore(): void {
  listeners.forEach((l) => l());
}

function subscribeStorage(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * A localStorage value as a string, or null when the key is unset.
 * `serverValue` is what the server and the first client render see.
 * `errorValue` is returned when storage itself is unavailable (private mode).
 */
export function useLocalStorageItem(
  key: string,
  serverValue: string | null,
  errorValue: string | null = serverValue
): string | null {
  return useSyncExternalStore(
    subscribeStorage,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return errorValue;
      }
    },
    () => serverValue
  );
}

/** Write a localStorage value and notify every subscriber in this tab. */
export function setLocalStorageItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: callers keep their own in-memory fallback */
  }
  notifyClientStore();
}

/** `window.location.search`, or "" on the server and during hydration. */
export function useLocationSearch(): string {
  return useSyncExternalStore(
    () => () => {},
    () => window.location.search,
    () => ""
  );
}

/**
 * Any primitive browser-only value (cookie, storage, navigator). The snapshot
 * functions must return a primitive so React can compare them by value.
 */
export function useStoreSnapshot<T extends string | number | boolean | null>(
  getSnapshot: () => T,
  getServerSnapshot: () => T
): T {
  return useSyncExternalStore(subscribeStorage, getSnapshot, getServerSnapshot);
}

/** A CSS media query match, or `serverValue` on the server and during hydration. */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue
  );
}

/** False on the server and during hydration, true afterwards. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

/**
 * Full-page navigation to an internal path. Used where a hard load is the
 * point (a sessionStorage handoff, a session cookie that must reach the proxy).
 * The absolute URL keeps this a deliberate document load.
 */
export function hardNavigate(path: string): void {
  window.location.assign(new URL(path, window.location.origin).href);
}
