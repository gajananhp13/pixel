"use client";
/** Persists settings in localStorage. */
import { useApp, type AppSettings } from "@/store/appStore";

const KEY = "solo-founder.settings.v1";
let started = false;

function readLocal(): Partial<AppSettings> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<AppSettings>;
  } catch {
    return {};
  }
}

export function loadSettings() {
  useApp.getState().setSettings(readLocal());
}

export function startSettingsSync() {
  if (started) return;
  started = true;
  let last = JSON.stringify(useApp.getState().settings);
  useApp.subscribe((state) => {
    const next = JSON.stringify(state.settings);
    if (next === last) return;
    last = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode */
    }
  });
}
