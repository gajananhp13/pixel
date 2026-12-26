"use client";

import { create } from "zustand";
import type { DevEvent, DevEventType, Severity } from "@/events/types";
import type { WorldSelection } from "@/engine/core/WorldEngine";

export type WorkspaceStatus = "loading" | "ready" | "error";
/** Live GitHub stream state. "off" in mock mode. */
export type ConnectionState = "off" | "connecting" | "live" | "reconnecting";

export type View = "world" | "repositories" | "activity" | "team" | "replay" | "settings";

export interface AppNotification {
  id: string;
  eventId: string;
  type: DevEventType;
  title: string;
  message: string;
  severity: Severity;
  actorId: string;
  repoId: string;
  at: number;
  read: boolean;
}

export interface CharacterStatusView {
  status: string;
  seated: boolean;
  eventBusy: boolean;
}

export interface AppSettings {
  showNames: boolean;
  showRoomLabels: boolean;
  ambient: boolean;
  reduceMotion: boolean;
  toasts: boolean;
  intervalMs: number;
  animationSpeed: number;
}

export interface ReplayState {
  active: boolean;
  playing: boolean;
  speed: number;
  index: number;
  total: number;
  current: DevEvent | null;
}

interface AppState {
  view: View;
  repoId: string; // "all" or a repository id
  events: DevEvent[]; // newest first
  notifications: AppNotification[];
  toasts: AppNotification[];
  selection: WorldSelection;
  characterStatus: Record<string, CharacterStatusView>;
  simulation: { running: boolean; speed: number };
  settings: AppSettings;
  assistantOpen: boolean;
  activityPanelOpen: boolean;
  sidebarCollapsed: boolean;
  replay: ReplayState;
  /** Bumped whenever repositories, team or snapshots change. */
  dataVersion: number;
  mode: "mock" | "github";
  workspaceStatus: WorkspaceStatus;
  workspaceError: string | null;
  connection: ConnectionState;
  /** Sign-in problem to show once (from the ?auth_error= redirect). */
  authError: string | null;
  /** Changing it remounts the world (new team seated). */
  worldKey: number;
  /** GitHub mode: the most active people changed since the office was built. */
  teamChanged: boolean;
  worldReady: boolean;
  flashEventId: string | null;

  setView: (v: View) => void;
  setRepo: (id: string) => void;
  addEvent: (e: DevEvent) => void;
  addNotification: (n: AppNotification, toast: boolean) => void;
  dismissToast: (id: string) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  clearNotifications: () => void;
  setSelection: (s: WorldSelection) => void;
  setCharacterStatus: (id: string, s: CharacterStatusView) => void;
  setSimulation: (s: Partial<AppState["simulation"]>) => void;
  setSettings: (s: Partial<AppSettings>) => void;
  setAssistantOpen: (open: boolean) => void;
  setActivityPanelOpen: (open: boolean) => void;
  setSidebarCollapsed: (c: boolean) => void;
  setReplay: (r: Partial<ReplayState>) => void;
  bumpDataVersion: () => void;
  setWorkspaceStatus: (status: WorkspaceStatus, error?: string | null) => void;
  setMode: (mode: "mock" | "github") => void;
  setConnection: (c: ConnectionState) => void;
  setAuthError: (e: string | null) => void;
  /** Replace the feed (used when switching data source). */
  resetEvents: () => void;
  setWorldReady: (r: boolean) => void;
  rebuildWorld: () => void;
  setTeamChanged: (c: boolean) => void;
  setFlashEvent: (id: string | null) => void;
}

export const useApp = create<AppState>((set) => ({
  view: "world",
  repoId: "all",
  events: [],
  notifications: [],
  toasts: [],
  selection: null,
  characterStatus: {},
  simulation: { running: true, speed: 1 },
  settings: {
    showNames: true,
    showRoomLabels: true,
    ambient: true,
    reduceMotion: false,
    toasts: false,
    intervalMs: 7000,
    animationSpeed: 1,
  },
  assistantOpen: false,
  activityPanelOpen: true,
  sidebarCollapsed: false,
  replay: { active: false, playing: false, speed: 1, index: 0, total: 0, current: null },
  dataVersion: 0,
  mode: "mock",
  workspaceStatus: "loading",
  workspaceError: null,
  connection: "off",
  authError: null,
  worldKey: 0,
  teamChanged: false,
  worldReady: false,
  flashEventId: null,

  setView: (view) => set({ view }),
  setRepo: (repoId) => set({ repoId }),
  addEvent: (e) =>
    set((s) => {
      if (s.events.some((x) => x.id === e.id)) return {};
      const events = [e, ...s.events].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
      return { events: events.slice(0, 400) };
    }),
  addNotification: (n, toast) =>
    set((s) => ({
      notifications: [n, ...s.notifications].slice(0, 80),
      toasts: toast ? [...s.toasts, n].slice(-4) : s.toasts,
    })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
  markRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
  clearNotifications: () => set({ notifications: [], toasts: [] }),
  setSelection: (selection) => set({ selection }),
  setCharacterStatus: (id, st) => set((s) => ({ characterStatus: { ...s.characterStatus, [id]: st } })),
  setSimulation: (sim) => set((s) => ({ simulation: { ...s.simulation, ...sim } })),
  setSettings: (st) => set((s) => ({ settings: { ...s.settings, ...st } })),
  setAssistantOpen: (assistantOpen) => set({ assistantOpen }),
  setActivityPanelOpen: (activityPanelOpen) => set({ activityPanelOpen }),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  setReplay: (r) => set((s) => ({ replay: { ...s.replay, ...r } })),
  bumpDataVersion: () => set((s) => ({ dataVersion: s.dataVersion + 1 })),
  setWorkspaceStatus: (workspaceStatus, error = null) => set({ workspaceStatus, workspaceError: error }),
  setMode: (mode) => set({ mode }),
  setConnection: (connection) => set({ connection }),
  setAuthError: (authError) => set({ authError }),
  resetEvents: () => set({ events: [], notifications: [], toasts: [] }),
  setWorldReady: (worldReady) => set({ worldReady }),
  rebuildWorld: () => set((s) => ({ worldKey: s.worldKey + 1, selection: null, characterStatus: {} })),
  setTeamChanged: (teamChanged) => set({ teamChanged }),
  setFlashEvent: (flashEventId) => set({ flashEventId }),
}));
