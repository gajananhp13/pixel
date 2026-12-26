"use client";
/**
 * Persists settings: localStorage in mock mode, the server (per user) in
 * GitHub mode, with localStorage as a fast first paint either way.
 */
import { useApp, type AppSettings } from "@/store/appStore";

const KEY = "pixel-world.settings.v1";
let started = false;

function readLocal(): Partial<AppSettings> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<AppSettings>;
  } catch {
    return {};
  }
}

export async function loadSettings(mode: "mock" | "github") {
  const store = useApp.getState();
  store.setSettings(readLocal());
  if (mode !== "github") return;
  try {
    const res = await fetch("/api/settings", { credentials: "same-origin", cache: "no-store" });
    if (res.ok) {
      const { settings } = (await res.json()) as { settings: Partial<AppSettings> };
      store.setSettings(settings);
    }
  } catch {
    /* keep local copy */
  }
}

export function startSettingsSync(mode: "mock" | "github") {
  if (started) return;
  started = true;
  let timer: ReturnType<typeof setTimeout> | null = null;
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
    if (mode !== "github") return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void fetch("/api/settings", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: next,
      }).catch(() => {});
    }, 600);
  });
}
