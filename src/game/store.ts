"use client";
/**
 * Central game-state layer. All transitions go through rules.ts; components
 * read from here and call the runtime, never mutate stats themselves.
 * Saved to localStorage so a refresh keeps the current day.
 */
import { create } from "zustand";
import { initialState, type GameState } from "./rules";

const SAVE_KEY = "lala-office-save-v1";

export const useGame = create<GameState>(() => initialState());

let hydrated = false;

/** Load the saved game once on the client and keep saving changes. */
export function hydrateGame() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as GameState;
      if (saved?.version === 1) useGame.setState({ ...initialState(), ...saved, lastResult: null }, true);
    }
  } catch {
    /* corrupt save: start fresh */
  }
  useGame.subscribe((s) => {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch {
      /* storage full or blocked: the game still works for this session */
    }
  });
}

export function resetGameState() {
  useGame.setState(initialState(), true);
}
