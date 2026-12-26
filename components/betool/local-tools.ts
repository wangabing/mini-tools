import { useState, useSyncExternalStore } from "react";

const KEY = "xiaozhan.tools.v1";
const CHANGE = "xiaozhan-tools-changed";

type Preferences = {
  recent: string[];
  favorites: string[];
  indent: 2 | 4;
  quality: number;
};

function snapshot() {
  try { return localStorage.getItem(KEY); }
  catch { return null; }
}

function slugs(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && /^[a-zA-Z0-9]+$/.test(id)))];
}

export function preferences(raw: string | null): Preferences {
  let data: Partial<Preferences> = {};
  try { data = JSON.parse(raw || "{}") ?? {}; } catch { /* Ignore damaged storage. */ }
  const quality = data.quality;
  return {
    recent: slugs(data.recent).slice(0, 6),
    favorites: slugs(data.favorites),
    indent: data.indent === 4 ? 4 : 2,
    quality: typeof quality === "number" && Number.isInteger(quality) && quality >= 5 && quality <= 100 ? quality : 75,
  };
}

export function savePreferences(update: ((current: Preferences) => Partial<Preferences>) | null) {
  try {
    if (update) {
      const current = preferences(snapshot());
      localStorage.setItem(KEY, JSON.stringify({ ...current, ...update(current) }));
    } else {
      localStorage.removeItem(KEY);
    }
    window.dispatchEvent(new Event(CHANGE));
    return true;
  } catch { return false; }
}

function subscribe(notify: () => void) {
  window.addEventListener(CHANGE, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(CHANGE, notify);
    window.removeEventListener("storage", notify);
  };
}

export function usePreferences() {
  return preferences(useSyncExternalStore(subscribe, snapshot, () => null));
}

// Keep in-progress work independent of settings changed in another tab.
export function useToolSetting<K extends "indent" | "quality">(key: K) {
  const saved = usePreferences()[key];
  const [current, setCurrent] = useState<Preferences[K]>();
  return [current ?? saved, (value: Preferences[K]) => {
    setCurrent(value);
    savePreferences(() => ({ [key]: value }));
  }] as const;
}
