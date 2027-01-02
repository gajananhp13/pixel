"use client";

import { create } from "zustand";
import type { RoomId } from "@/animation/types";
import type { PanelId, PanelRequest } from "./office";

export type Phase = "welcome" | "office" | "quick";

interface PortfolioState {
  phase: Phase;
  panel: PanelRequest | null;
  /** "[E] Explore Developer Workstation" while the visitor stands near something. */
  prompt: string | null;
  location: RoomId | null;
  /** Destinations opened so far (exploration progress). */
  visited: PanelId[];
  /** null while checking, then whether public/resume.pdf exists. */
  resumeAvailable: boolean | null;
}

const VISITED_KEY = "startup-hq:visited";

function loadVisited(): PanelId[] {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(window.localStorage.getItem(VISITED_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export const usePortfolio = create<PortfolioState>(() => ({
  phase: "welcome",
  panel: null,
  prompt: null,
  location: null,
  visited: [],
  resumeAvailable: null,
}));

export function hydratePortfolio() {
  usePortfolio.setState({ visited: loadVisited() });
}

export function markVisited(id: PanelId) {
  const { visited } = usePortfolio.getState();
  if (visited.includes(id)) return;
  const next = [...visited, id];
  usePortfolio.setState({ visited: next });
  try {
    window.localStorage.setItem(VISITED_KEY, JSON.stringify(next));
  } catch {
    // private mode: progress just isn't remembered
  }
}
