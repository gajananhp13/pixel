"use client";
/** Persists settings in localStorage. */
import { useApp, type AppSettings } from "@/store/appStore";
import { SETTINGS_KEY } from "./settingsKey";

const KEY = SETTINGS_KEY;
let started = false;

function readLocal(): Partial<AppSettings> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<AppSettings>;
  } catch {
    return {};
  }
}

/** The interface colours follow <html data-theme>; layout.tsx sets it before the first paint. */
function applyTheme(night: boolean) {
  document.documentElement.dataset.theme = night ? "night" : "day";
}

export function loadSettings() {
  useApp.getState().setSettings(readLocal());
  applyTheme(useApp.getState().settings.night);
}

export function startSettingsSync() {
  if (started) return;
  started = true;
  let last = JSON.stringify(useApp.getState().settings);
  useApp.subscribe((state) => {
    const next = JSON.stringify(state.settings);
    if (next === last) return;
    last = next;
    applyTheme(state.settings.night);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode */
    }
  });
}
