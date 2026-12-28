"use client";
/** UI-level commands shared by panels, views and the world overlay. */
import type { WorldTarget } from "@/animation/types";
import { focusTargetForEvent } from "@/events/mapping/eventToAnimation";
import { mockEventSource } from "@/events/sources/MockEventSource";
import { replayController } from "@/events/ReplayController";
import { EVENT_SEVERITY, type DevEvent, type DevEventType } from "@/events/types";
import { getWorldEngine } from "@/engine/worldRef";
import { useApp } from "@/store/appStore";

const toneOf = (e: DevEvent) => {
  const s = EVENT_SEVERITY[e.type];
  return s === "error" ? "error" : s === "success" ? "success" : s === "warning" ? "warning" : "info";
};

/** Go to the world and highlight where an event happened (and who did it). */
export function focusEvent(e: DevEvent) {
  const store = useApp.getState();
  store.setView("world");
  store.setFlashEvent(e.id);
  // wait a frame so a hidden world canvas can measure itself
  requestAnimationFrame(() => {
    const engine = getWorldEngine();
    if (!engine) return;
    const target = focusTargetForEvent(e);
    engine.highlightTarget(target, toneOf(e), 4500);
    engine.highlightTarget({ kind: "actor", actorId: e.actorId }, toneOf(e), 4500);
    if (target.kind === "actor") {
      engine.select({ kind: "character", id: e.actorId }, { focus: true });
      store.setSelection({ kind: "character", id: e.actorId });
    } else {
      engine.focusTarget(target);
    }
  });
}

export function focusCharacter(id: string, follow = false) {
  const store = useApp.getState();
  store.setView("world");
  store.setSelection({ kind: "character", id });
  requestAnimationFrame(() => {
    const engine = getWorldEngine();
    if (!engine) return;
    engine.select({ kind: "character", id }, { focus: true, follow });
    engine.highlightTarget({ kind: "actor", actorId: id }, "info", 3000);
  });
}

export function focusTarget(target: WorldTarget) {
  useApp.getState().setView("world");
  requestAnimationFrame(() => {
    const engine = getWorldEngine();
    engine?.focusTarget(target);
    engine?.highlightTarget(target, "info", 3000);
  });
}

/** Simulate an office happening. */
export function triggerEvent(type: DevEventType, actorId?: string) {
  const store = useApp.getState();
  const repoId = store.repoId === "all" ? undefined : store.repoId;
  return mockEventSource.trigger(type, { actorId, repoId });
}

export function setSimulationRunning(running: boolean) {
  if (running) mockEventSource.start();
  else mockEventSource.stop();
  useApp.getState().setSimulation({ running });
}

export function setSimulationSpeed(speed: number) {
  mockEventSource.setSpeed(speed);
  useApp.getState().setSimulation({ speed });
}

export function setRepoScope(repoId: string) {
  useApp.getState().setRepo(repoId);
  mockEventSource.setRepoScope(repoId === "all" ? null : repoId);
}

let resumeAfterReplay = false;

export function startReplay(events: DevEvent[]) {
  const store = useApp.getState();
  resumeAfterReplay = store.simulation.running;
  if (store.simulation.running) setSimulationRunning(false);
  store.setView("world");
  replayController.load(events);
  replayController.play();
}

export function stopReplay() {
  replayController.stop();
  if (resumeAfterReplay) setSimulationRunning(true);
  resumeAfterReplay = false;
}
