// Values remembered in the browser per tool field (usePersisted), and the reset that forgets them.
import { useEffect, useState } from "react";

const PREFIX = "tool:";
/** Keys of the fields that are on screen now: a reset forgets exactly these. */
const mounted = new Set<string>();

/** Resets of state kept outside the component (a running timer): the tool that is open registers its own. */
const resetters = new Set<() => void>();
export function useOnReset(reset: () => void) {
  useEffect(() => {
    resetters.add(reset);
    return () => void resetters.delete(reset);
  }, [reset]);
}

/** Forgets the remembered values of the tool that is open, so that it starts again from its defaults. */
export function clearPersisted() {
  resetters.forEach((reset) => reset());
  for (const key of mounted) {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      // storage unavailable: nothing was remembered
    }
  }
}

/** The saved value when it has the same type as `initial` and passes `valid`, otherwise `initial`. Pure, so it can be tested. */
export function parseSaved<T>(raw: string | null, initial: T, valid?: (value: unknown) => boolean): T {
  if (raw === null) return initial;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === typeof initial && (!valid || valid(parsed)) ? (parsed as T) : initial;
  } catch {
    return initial;
  }
}

/** Only the entries of a saved object whose value is text (custom tool names); anything else gives {}. */
export function textRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === "string")) as Record<string, string>;
}

/** Like useState, but the value is remembered in this browser between visits. Without storage it behaves like useState. `valid` rejects saved values the tool cannot use. */
export function usePersisted<T>(key: string, initial: T, valid?: (value: unknown) => boolean): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      return parseSaved(localStorage.getItem(PREFIX + key), initial, valid);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // storage unavailable: the value only lasts for this visit
    }
  }, [key, value]);
  useEffect(() => {
    mounted.add(key);
    return () => void mounted.delete(key);
  }, [key]);
  return [value, setValue];
}
