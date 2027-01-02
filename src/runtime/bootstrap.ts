"use client";
/**
 * Wires the event pipeline once on the client:
 *   MockEventSource -> EventManager -> { store (feed, notifications), mapping -> PixelWorld }
 *
 * Gajanan Patange · Portfolio is frontend-only: the optional bot buzz is local and fictional (off by default).
 */
import { eventManager } from "@/events/EventManager";
import { mockEventSource } from "@/events/sources/MockEventSource";
import { replayController } from "@/events/ReplayController";
import { mapEventToAnimation } from "@/events/mapping/eventToAnimation";
import { EVENT_LABELS, EVENT_SEVERITY, type DevEvent } from "@/events/types";
import { devFor, devName, getSnapshots, getWorkspace, notifyWorkspaceChanged, repoLabel, setMockWorkspace } from "@/data/workspace";
import { getWorldEngine } from "@/engine/worldRef";
import { useApp } from "@/store/appStore";
import { loadSettings, startSettingsSync } from "./settingsSync";
import { hydratePortfolio } from "@/portfolio/store";
import { startPortfolioWatcher } from "@/portfolio/runtime";

let booted = false;

/** Events that deserve a toast even when they were not triggered manually. */
const TOAST_TYPES = new Set(["merge_conflict", "ci_failure", "pr_merged", "ci_success", "pr_approved", "issue_created", "pr_opened"]);

export function describeEvent(e: DevEvent): string {
  const who = devName(e.actorId);
  const num = e.ref?.number ? `#${e.ref.number}` : "";
  switch (e.type) {
    case "commit_pushed":
      return `${who} worked on ${e.branch}: ${e.title}`;
    case "pr_opened":
      return `${who} sent a feature for review: ${e.title.replace(/^Approval: /, "")}`;
    case "pr_approved":
      return `${who} approved feature ${num}: ${e.title.replace(/^Approval: /, "")}`;
    case "pr_merged":
      return `${who} shipped feature ${num}`;
    case "merge_conflict":
      return `Feature ${num} is stuck: clash over ${e.metadata?.conflictingFile ?? "the scope"}`;
    case "issue_created":
      return `${who} logged a customer problem: ${e.title}`;
    case "issue_closed":
      return `${who} solved customer problem ${num}`;
    case "ci_success":
      return `${e.title} is back up`;
    case "ci_failure":
      return `${e.title} is down: ${e.metadata?.reason ?? "nobody knows why"}`;
  }
}

export function eventMatchesRepo(e: DevEvent, repoId: string) {
  return repoId === "all" || e.repoId === repoId;
}

export function bootstrapRuntime() {
  if (booted || typeof window === "undefined") return;
  booted = true;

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
  // Gajanan Patange · Portfolio: the founder game (src/game) stays in the codebase but is not started.
  hydratePortfolio();
  startPortfolioWatcher();
  void loadWorkspace();
}

/** Builds the local workspace and starts the simulated office. Safe to call again. */
export async function loadWorkspace() {
  const store = useApp.getState();
  store.setWorkspaceStatus("loading");
  setMockWorkspace(() => mockEventSource.getAllSnapshots());
  loadSettings();
  startSettingsSync();

  eventManager.registerSource(mockEventSource);
  // random picks prefer characters who are not already acting out an event
  mockEventSource.setAvailabilityHint((id) => !useApp.getState().characterStatus[id]?.eventBusy);
  mockEventSource.onChange(() => notifyWorkspaceChanged());
  // The bots' "office buzz" is optional and off by default: it never touches the game state.
  const { simulation, settings } = useApp.getState();
  mockEventSource.setBaseInterval(settings.intervalMs);
  mockEventSource.setSpeed(simulation.speed);
  // Gajanan Patange · Portfolio never runs the fictional bot buzz: boards show real portfolio data only.
  void simulation;
  mockEventSource.stop();
  useApp.getState().setWorkspaceStatus("ready");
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
  // Gajanan Patange · Portfolio paints the roadmap board from portfolio data instead of mock issues
  void issues;
  const lastCi = [...history].reverse().find((e) => e.type === "ci_failure" || e.type === "ci_success");
  if (lastCi) engine.props.server = { status: lastCi.type === "ci_failure" ? "failure" : "success", label: lastCi.title, since: -100 };
}

export function repoName(id: string) {
  return repoLabel(id);
}
