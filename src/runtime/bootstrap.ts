"use client";
/**
 * Wires the event pipeline once on the client:
 *   source -> EventManager -> { store (feed, notifications), mapping -> PixelWorld }
 *
 * The source depends on /api/workspace:
 *   - mock:   Phase 1 MockEventSource (signed out, or no GitHub App configured)
 *   - github: LiveEventSource over /api/stream, history from /api/events
 */
import { eventManager } from "@/events/EventManager";
import { mockEventSource } from "@/events/sources/MockEventSource";
import { LiveEventSource } from "@/events/sources/LiveEventSource";
import { replayController } from "@/events/ReplayController";
import { mapEventToAnimation } from "@/events/mapping/eventToAnimation";
import { EVENT_LABELS, EVENT_SEVERITY, type DevEvent } from "@/events/types";
import type { WorkspacePayload } from "@/data/types";
import { devFor, devName, getSnapshots, getWorkspace, notifyWorkspaceChanged, repoLabel, setGithubWorkspace, setMockWorkspace } from "@/data/workspace";
import { getWorldEngine } from "@/engine/worldRef";
import { useApp } from "@/store/appStore";
import { loadSettings, startSettingsSync } from "./settingsSync";
import { hydrateGame } from "@/game/store";

/**
 * Lala Office runs on its own fictional company data. The Phase 2 GitHub
 * backend is kept in the codebase but is out of the player's journey.
 */
const GITHUB_MODE_ENABLED = false;

let booted = false;
let liveSource: LiveEventSource | null = null;

/** Events that deserve a toast even when they were not triggered manually. */
const TOAST_TYPES = new Set(["merge_conflict", "ci_failure", "pr_merged", "ci_success", "pr_approved", "issue_created", "pr_opened"]);

export function describeEvent(e: DevEvent): string {
  const who = devName(e.actorId);
  const num = e.ref?.number ? `#${e.ref.number}` : "";
  switch (e.type) {
    case "commit_pushed":
      return `${who} updated ${e.branch}: ${e.title}`;
    case "pr_opened":
      return `${who} asked for approval: ${e.title.replace(/^Approval: /, "")}`;
    case "pr_approved":
      return `${who} approved request ${num}: ${e.title.replace(/^Approval: /, "")}`;
    case "pr_merged":
      return `${who} delivered request ${num} to the client`;
    case "merge_conflict":
      return `Request ${num} is stuck: clash over ${e.metadata?.conflictingFile ?? "the scope"}`;
    case "issue_created":
      return `${who} pinned a notice: ${e.title}`;
    case "issue_closed":
      return `${who} resolved notice ${num}`;
    case "ci_success":
      return `${e.title} is back up`;
    case "ci_failure":
      return `${e.title} is down: ${e.metadata?.reason ?? "nobody knows why"}`;
  }
}

export function eventMatchesRepo(e: DevEvent, repoId: string) {
  return repoId === "all" || e.repoId === repoId;
}

const AUTH_ERRORS: Record<string, string> = {
  not_configured: "GitHub sign-in is not set up on this server yet. See the setup guide.",
  denied: "GitHub sign-in was cancelled.",
  state_mismatch: "The sign-in link expired or was opened in another browser. Please try again.",
  exchange_failed: "GitHub did not accept the sign-in. Please try again.",
  github_error: "GitHub reported an error during sign-in.",
  expired: "Your GitHub authorization expired. Sign in again to see live data.",
};

export function bootstrapRuntime() {
  if (booted || typeof window === "undefined") return;
  booted = true;

  // ?auth_error= from a failed sign-in redirect
  const url = new URL(window.location.href);
  const authError = url.searchParams.get("auth_error");
  if (authError) {
    useApp.getState().setAuthError(AUTH_ERRORS[authError] ?? "Sign-in failed.");
    url.searchParams.delete("auth_error");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  // store: feed + notifications
  eventManager.subscribe((e, ctx) => {
    if (ctx.mode === "replay") return;
    const store = useApp.getState();
    store.addEvent(e);
    if (ctx.mode === "live") {
      const toast = store.settings.toasts && (ctx.manual || TOAST_TYPES.has(e.type)) && eventMatchesRepo(e, store.repoId);
      store.addNotification(
        {
          id: `n-${e.id}`,
          eventId: e.id,
          type: e.type,
          title: EVENT_LABELS[e.type],
          message: describeEvent(e),
          severity: EVENT_SEVERITY[e.type],
          actorId: e.actorId,
          repoId: e.repoId,
          at: Date.parse(e.timestamp),
          read: false,
        },
        toast,
      );
      store.setFlashEvent(e.id);
    }
  });

  // world: live and replayed events animate (historical ones do not)
  eventManager.subscribe((e, ctx) => {
    if (ctx.mode === "historical") return;
    const store = useApp.getState();
    if (ctx.mode === "live" && !eventMatchesRepo(e, store.repoId)) return;
    if (ctx.mode === "live" && store.replay.active) return;
    const engine = getWorldEngine();
    if (!engine) return;
    engine.play(mapEventToAnimation(e, { team: getWorkspace().team }));
  });

  replayController.onChange((s) => useApp.getState().setReplay(s));
  hydrateGame();
  void loadWorkspace();
}

/** Loads /api/workspace and starts the matching event source. Safe to call again after an error. */
export async function loadWorkspace() {
  const store = useApp.getState();
  store.setWorkspaceStatus("loading");
  if (!GITHUB_MODE_ENABLED) {
    await startMock({ mode: "mock", reason: "not_configured", signInAvailable: false, org: "", repos: [], team: [], people: [], snapshots: [] });
    return;
  }
  let payload: WorkspacePayload;
  try {
    const res = await fetch("/api/workspace", { credentials: "same-origin", cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 && body.reauth) {
      store.setAuthError(AUTH_ERRORS.expired);
      payload = { mode: "mock", reason: "signed_out", signInAvailable: true, org: "", repos: [], team: [], people: [], snapshots: [] };
    } else if (!res.ok) {
      store.setWorkspaceStatus("error", body.error ?? `The server answered ${res.status}.`);
      return;
    } else {
      payload = body as WorkspacePayload;
    }
  } catch {
    store.setWorkspaceStatus("error", "Could not reach the server.");
    return;
  }

  if (payload.mode === "github") await startGithub(payload);
  else await startMock(payload);
}

async function startMock(p: WorkspacePayload) {
  const store = useApp.getState();
  setMockWorkspace(() => mockEventSource.getAllSnapshots(), !!p.signInAvailable, p.installUrl, p.signInUrl);
  store.setMode("mock");
  store.setConnection("off");
  await loadSettings("mock");
  startSettingsSync("mock");

  eventManager.registerSource(mockEventSource);
  // random picks prefer developers who are not already acting out an event
  mockEventSource.setAvailabilityHint((id) => !useApp.getState().characterStatus[id]?.eventBusy);
  mockEventSource.onChange(() => notifyWorkspaceChanged());
  // backfill a few hours of history for the feed and Replay
  if (!eventManager.getHistory().length) mockEventSource.seedHistory(36, 6);

  const { simulation, settings } = useApp.getState();
  mockEventSource.setBaseInterval(settings.intervalMs);
  mockEventSource.setSpeed(simulation.speed);
  if (simulation.running) mockEventSource.start();
  useApp.getState().setWorkspaceStatus("ready");
}

async function startGithub(p: WorkspacePayload) {
  const store = useApp.getState();
  setGithubWorkspace(p);
  store.setMode("github");
  store.setSimulation({ running: false });
  await loadSettings("github");
  startSettingsSync("github");

  // history first, so the feed and Replay have content before live events arrive
  try {
    const res = await fetch("/api/events?days=7&limit=500", { credentials: "same-origin", cache: "no-store" });
    if (res.ok) {
      const { events } = (await res.json()) as { events: DevEvent[] };
      for (const e of events) eventManager.publish(e, { mode: "historical" });
    }
  } catch {
    /* the stream still works; history can be reloaded */
  }

  liveSource = new LiveEventSource({
    onStatus: (s) => useApp.getState().setConnection(s),
    onStateChange: () => scheduleWorkspaceRefresh(),
    onUnauthorized: () => {
      liveSource?.stop();
      useApp.getState().setAuthError(AUTH_ERRORS.expired);
      window.location.reload();
    },
  });
  eventManager.registerSource(liveSource);
  // snapshots (open PRs, issues, CI) follow the events
  eventManager.subscribe((_e, ctx) => {
    if (ctx.mode !== "replay") scheduleWorkspaceRefresh();
  });
  liveSource.start();
  useApp.getState().setWorkspaceStatus("ready");
}

let refreshTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleWorkspaceRefresh(delay = 1500) {
  if (useApp.getState().mode !== "github") return;
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    void refreshWorkspace();
  }, delay);
}

/** Re-reads repos, people and snapshots. The seated team stays until the office is rebuilt. */
export async function refreshWorkspace() {
  try {
    const res = await fetch("/api/workspace", { credentials: "same-origin", cache: "no-store" });
    if (!res.ok) return;
    const p = (await res.json()) as WorkspacePayload;
    if (p.mode !== "github") return;
    const current = getWorkspace().team;
    const changed = p.team.length !== current.length || p.team.some((d, i) => d.id !== current[i]?.id || d.deskId !== current[i]?.deskId);
    if (changed && current.length === 0) {
      // nobody was in the office yet: build it with the new team right away
      setGithubWorkspace(p);
      useApp.getState().rebuildWorld();
      return;
    }
    setGithubWorkspace(p, { keepTeam: true });
    useApp.getState().setTeamChanged(changed);
    if (p.syncing) scheduleWorkspaceRefresh(4000);
  } catch {
    /* next event retries */
  }
}

/** Seat the latest team: remounts the world with the new characters. */
export async function rebuildOfficeWithNewTeam() {
  const res = await fetch("/api/workspace", { credentials: "same-origin", cache: "no-store" });
  if (!res.ok) return;
  const p = (await res.json()) as WorkspacePayload;
  if (p.mode !== "github") return;
  setGithubWorkspace(p);
  useApp.getState().setTeamChanged(false);
  useApp.getState().rebuildWorld();
}

/** Seed board/issue state in a freshly mounted world from the history. */
export function seedWorldFromHistory() {
  const engine = getWorldEngine();
  if (!engine) return;
  const history = eventManager.getHistory();
  const color = (id: string) => devFor(id)?.color ?? "#a78bfa";
  const commits = history
    .filter((e) => e.type === "commit_pushed")
    .slice(-12)
    .map((e) => ({ branch: e.branch ?? "main", sha: e.ref?.id ?? "", color: color(e.actorId) }));
  const activity = [...history]
    .reverse()
    .slice(0, 6)
    .map((e) => ({
      id: e.id,
      text: describeEvent(e),
      tone: (EVENT_SEVERITY[e.type] === "error" ? "error" : EVENT_SEVERITY[e.type] === "success" ? "success" : EVENT_SEVERITY[e.type] === "warning" ? "warning" : "info") as "info" | "success" | "warning" | "error",
      color: color(e.actorId),
      wallClock: Date.parse(e.timestamp),
    }));
  engine.seedBoard(commits, activity);
  const issues = getSnapshots().flatMap((s) => s.issues.map((i) => ({ repoId: i.repoId, number: i.number, title: i.title })));
  engine.seedIssues(issues);
  const lastCi = [...history].reverse().find((e) => e.type === "ci_failure" || e.type === "ci_success");
  if (lastCi) engine.props.server = { status: lastCi.type === "ci_failure" ? "failure" : "success", label: lastCi.title, since: -100 };
}

export function repoName(id: string) {
  return repoLabel(id);
}
