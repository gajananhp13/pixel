"use client";
/**
 * The workspace the UI shows: who is in the office, which product areas exist
 * and their current state. Filled from local mock data and the simulator.
 *
 * Module-level so non-React code (engine, runtime) can read it synchronously.
 * React components call useWorkspace(), which re-renders on every change.
 */
import { useApp } from "@/store/appStore";
import type { Developer, Repository, RepoSnapshot } from "./types";
import { MOCK_ORG, MOCK_REPOSITORIES } from "./mock/repositories";
import { MOCK_TEAM } from "./mock/team";

export interface Workspace {
  org: string;
  repos: Repository[];
  team: Developer[];
  people: Developer[];
}

let ws: Workspace = {
  org: MOCK_ORG,
  repos: MOCK_REPOSITORIES,
  team: MOCK_TEAM,
  people: MOCK_TEAM,
};
let devById: Record<string, Developer> = index(MOCK_TEAM);
let repoById: Record<string, Repository> = index(MOCK_REPOSITORIES);
let snapshotProvider: (() => RepoSnapshot[]) | null = null;

function index<T extends { id: string }>(list: T[]): Record<string, T> {
  return Object.fromEntries(list.map((x) => [x.id, x]));
}

const bump = () => useApp.getState().bumpDataVersion();

export function getWorkspace(): Workspace {
  return ws;
}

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
  return snapshotProvider ? snapshotProvider() : [];
}

export function getSnapshot(repoId: string): RepoSnapshot | undefined {
  return getSnapshots().find((s) => s.repoId === repoId);
}

/** Snapshots come from the simulator. */
export function setMockWorkspace(provider: () => RepoSnapshot[]) {
  ws = { org: MOCK_ORG, repos: MOCK_REPOSITORIES, team: MOCK_TEAM, people: MOCK_TEAM };
  devById = index(MOCK_TEAM);
  repoById = index(MOCK_REPOSITORIES);
  snapshotProvider = provider;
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
