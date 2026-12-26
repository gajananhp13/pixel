"use client";
/**
 * Bridge between the game rules and the existing pixel world: performs an
 * action in the store, then acts it out with the engine's script system
 * (pose, say, emote) — the same one office events use. The player walks only
 * by keyboard (WASD / arrows), so actions need the player to be close enough.
 */
import type { ActorScript, ScriptStep, WorldTarget } from "@/animation/types";
import { getWorldEngine } from "@/engine/worldRef";
import { INTERACT_RANGE } from "@/engine/characters/CharacterManager";
import { useApp } from "@/store/appStore";
import { PLAYER_ID } from "./copy";
import { ACTION_BY_ID, INTERACTION_BY_ID } from "./data/interactions";
import { EVENT_BY_ID } from "./data/events";
import * as rules from "./rules";
import { resetGameState, useGame } from "./store";

const EXIT_TILE = { tx: 33, ty: 38 };

/** Selection key for an engine selection. */
export function objectIdFor(sel: { kind: string; id: string } | null): string | null {
  if (!sel) return null;
  if (sel.kind === "character") return `npc:${sel.id}`;
  if (sel.kind === "poi") return `poi:${sel.id}`;
  return null;
}

function npcFor(objectId: string): string | null {
  if (objectId.startsWith("npc:")) {
    const id = objectId.slice(4);
    return id === PLAYER_ID ? null : id;
  }
  if (objectId === "poi:reviewTable") return "lala";
  return null;
}

/** Is the player close enough to use this object or talk to this person? */
export function isPlayerNear(objectId: string): boolean {
  const interaction = INTERACTION_BY_ID[objectId];
  const engine = getWorldEngine();
  if (!interaction || !engine) return false;
  return engine.distanceTo(PLAYER_ID, interaction.target) <= INTERACT_RANGE;
}

/** Give keyboard control to the player while a game is running. */
export function updateControl() {
  const engine = getWorldEngine();
  if (!engine) return;
  const s = useGame.getState();
  engine.setControlled(s.player && s.phase !== "onboarding" ? PLAYER_ID : null);
}

function play(scripts: ActorScript[], focus: WorldTarget) {
  const engine = getWorldEngine();
  if (!engine) return;
  engine.play({ eventId: `game-${Date.now()}`, eventType: "game_action", effects: [], scripts, focus });
}

/** Perform an action; with choices, pass the chosen id. Returns false if nothing happened. */
export function doAction(objectId: string, actionId: string, choiceId?: string): boolean {
  const interaction = INTERACTION_BY_ID[objectId];
  const action = ACTION_BY_ID[actionId];
  if (!interaction || !action) return false;
  if (!isPlayerNear(objectId)) return false;
  const before = useGame.getState();
  const { state, result } = rules.performAction(before, objectId, action, choiceId);
  if (!result) return false;
  useGame.setState(state, true);

  const engine = getWorldEngine();
  const atDesk = interaction.target.kind === "desk";
  if (atDesk) engine?.seatCharacter(PLAYER_ID);
  else engine?.faceToward(PLAYER_ID, interaction.target);
  const steps: ScriptStep[] = [{ op: "pose", pose: atDesk ? "type" : (result.pose ?? "idle"), ms: 1600, status: action.label }];
  if (result.say) steps.push({ op: "say", text: result.say, ms: 2400 });
  if (result.emote) steps.push({ op: "emote", icon: result.emote, ms: 1600 });
  if (result.completed.length) steps.push({ op: "emote", icon: "star", ms: 1800 }, { op: "say", text: "Mission complete!", ms: 2200, tone: "success" });
  const scripts: ActorScript[] = [{ actorId: PLAYER_ID, steps }];

  const npc = npcFor(objectId);
  if (npc && result.npcSay) {
    scripts.push({ actorId: npc, steps: [{ op: "wait", ms: 2600 }, { op: "say", text: result.npcSay, ms: 3000 }] });
  }
  play(scripts, interaction.target);
  announceEvent();
  return true;
}

/** Show who raised the pending event in the world. */
function announceEvent() {
  const id = useGame.getState().pendingEvent;
  const e = id ? EVENT_BY_ID[id] : undefined;
  if (!e?.speakerId) return;
  play([{ actorId: e.speakerId, steps: [{ op: "wait", ms: 1800 }, { op: "emote", icon: "alert", ms: 2200 }] }], { kind: "actor", actorId: e.speakerId });
}

export function chooseEventOption(choiceId: string) {
  useGame.setState(rules.resolveEvent(useGame.getState(), choiceId), true);
  announceEvent();
}

export function startNewGame(name: string) {
  useGame.setState(rules.startGame(name), true);
  arriveAtOffice();
}

/** "End day" shortcut: opens the main door's card, where punching out happens. */
export function openExitDoor() {
  const sel = { kind: "poi" as const, id: "exitDoor" as const };
  useApp.getState().setView("world");
  useApp.getState().setSelection(sel);
  getWorldEngine()?.select(sel, { focus: true });
}

export function goToNextDay() {
  useGame.setState(rules.nextDay(useGame.getState()), true);
  arriveAtOffice();
}

export function restartGame() {
  resetGameState();
  updateControl();
  useApp.getState().setSelection(null);
  getWorldEngine()?.select(null);
}

/** The player starts each morning at the main door; from there they walk with WASD. */
export function arriveAtOffice() {
  const engine = getWorldEngine();
  const s = useGame.getState();
  if (!engine || !s.player) return;
  updateControl();
  engine.placeCharacter(PLAYER_ID, EXIT_TILE.tx, EXIT_TILE.ty, "up");
  engine.focusTarget({ kind: "actor", actorId: PLAYER_ID }, 1.6);
  engine.highlightTarget({ kind: "actor", actorId: PLAYER_ID }, "info", 4000);
  if (s.flags.includes("desk_found")) {
    play([{ actorId: PLAYER_ID, steps: [{ op: "say", text: "Good morning!", ms: 1800 }] }], { kind: "actor", actorId: PLAYER_ID });
  } else {
    const line = s.flags.includes("checked_in") ? "Where is my desk?" : "First day! Reception first.";
    play([{ actorId: PLAYER_ID, steps: [{ op: "emote", icon: "question", ms: 2000 }, { op: "say", text: line, ms: 2600 }] }], { kind: "actor", actorId: PLAYER_ID });
  }
}

/** Restore the player's place after the world (re)mounts. */
export function syncWorldWithGame() {
  const s = useGame.getState();
  updateControl();
  if (s.phase === "playing" && !s.flags.includes("desk_found")) arriveAtOffice();
}
