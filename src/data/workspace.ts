"use client";
/**
 * The workspace the UI shows: who is in the office, which repositories exist
 * and their current state. In mock mode it is filled from the Phase 1 mock
 * data and simulator; in GitHub mode from /api/workspace.
 *
 * Module-level so non-React code (engine, runtime) can read it synchronously.
 * React components call useWorkspace(), which re-renders on every change.
 */
import { useApp } from "@/store/appStore";
import type { Developer, Repository, RepoSnapshot, WorkspaceMode, WorkspacePayload, WorkspaceUser } from "./types";
import { MOCK_ORG, MOCK_REPOSITORIES } from "./mock/repositories";
import { MOCK_TEAM } from "./mock/team";

export interface Workspace {
  mode: WorkspaceMode;
  org: string;
  user?: WorkspaceUser;
  installUrl?: string;
  signInAvailable: boolean;
  signInUrl?: string;
  repos: Repository[];
  team: Developer[];
  people: Developer[];
  syncedAt?: string;
  syncing: boolean;
}

let ws: Workspace = {
  mode: "mock",
  org: MOCK_ORG,
  signInAvailable: false,
  repos: MOCK_REPOSITORIES,
  team: MOCK_TEAM,
  people: MOCK_TEAM,
  syncing: false,
};
let devById: Record<string, Developer> = index(MOCK_TEAM);
let repoById: Record<string, Repository> = index(MOCK_REPOSITORIES);
let snapshots: RepoSnapshot[] = [];
let snapshotProvider: (() => RepoSnapshot[]) | null = null;

function index<T extends { id: string }>(list: T[]): Record<string, T> {
  return Object.fromEntries(list.map((x) => [x.id, x]));
}

const bump = () => useApp.getState().bumpDataVersion();

export function getWorkspace(): Workspace {
  return ws;
}

export const isMock = () => ws.mode === "mock";

/** Anyone who appears in the activity (desk or not). */
export function devFor(id: string | undefined): Developer | undefined {
  return id ? devById[id] : undefined;
}

export function devName(id: string | undefined): string {
  if (!id) return "Someone";
  return devById[id]?.name ?? id.replace(/^~/, "");
}

export function repoFor(id: string): Repository | undefined {
  return repoById[id];
}

export function repoLabel(id: string): string {
  return repoById[id]?.fullName ?? id;
}

/** Short repository name without the owner, for chips. */
export function repoShort(id: string): string {
  const full = repoById[id]?.fullName ?? id;
  return full.includes("/") ? full.split("/").slice(1).join("/") : full;
}

export function getSnapshots(): RepoSnapshot[] {
  return snapshotProvider ? snapshotProvider() : snapshots;
}

export function getSnapshot(repoId: string): RepoSnapshot | undefined {
  return getSnapshots().find((s) => s.repoId === repoId);
}

/** Mock mode: snapshots come from the simulator. */
export function setMockWorkspace(provider: () => RepoSnapshot[], signInAvailable: boolean, installUrl?: string, signInUrl?: string) {
  ws = { ...ws, mode: "mock", org: MOCK_ORG, repos: MOCK_REPOSITORIES, team: MOCK_TEAM, people: MOCK_TEAM, signInAvailable, signInUrl, installUrl, user: undefined };
  devById = index(MOCK_TEAM);
  repoById = index(MOCK_REPOSITORIES);
  snapshotProvider = provider;
  bump();
}

/** GitHub mode: everything from the server. The team never changes after the office is built. */
export function setGithubWorkspace(p: WorkspacePayload, opts: { keepTeam?: boolean } = {}) {
  const team = opts.keepTeam ? ws.team : p.team;
  // people without a desk still need names and colors in the feed
  const people = [...p.people];
  for (const d of team) if (!people.some((x) => x.id === d.id)) people.push(d);
  ws = {
    mode: "github",
    org: p.org,
    user: p.user,
    installUrl: p.installUrl,
    signInAvailable: true,
    repos: p.repos,
    team,
    people,
    syncedAt: p.syncedAt,
    syncing: !!p.syncing,
  };
  devById = index(people);
  repoById = index(p.repos);
  snapshots = p.snapshots;
  snapshotProvider = null;
  bump();
}

/** Re-render consumers after the mock simulator changed its state. */
export function notifyWorkspaceChanged() {
  bump();
}

/** React hook: the current workspace, re-rendering whenever data changes. */
export function useWorkspace(): Workspace {
  useApp((s) => s.dataVersion);
  return ws;
}

/** React hook: snapshots for "all" or one repository, re-rendering on change. */
export function useScopedSnapshots(repoId: string): RepoSnapshot[] {
  useApp((s) => s.dataVersion);
  const all = getSnapshots();
  return repoId === "all" ? all : all.filter((s) => s.repoId === repoId);
}
