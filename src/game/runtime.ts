"use client";
/**
 * Bridge between the game rules and the existing pixel world: performs an
 * action in the store, then acts it out with the engine's script system
 * (pose, say, emote). The founder walks by keyboard (WASD / arrows), so
 * actions need the founder to be close enough. Also paints the office boards
 * (founder log, feedback wall, hosting status) from the game state.
 */
import type { ActorScript, ScriptStep, WorldTarget } from "@/animation/types";
import { getWorldEngine } from "@/engine/worldRef";
import { INTERACT_RANGE } from "@/engine/characters/CharacterManager";
import { useApp } from "@/store/appStore";
import { PLAYER_ID } from "./copy";
import { ACTION_BY_ID, INTERACTION_BY_ID } from "./data/interactions";
import { CHALLENGE_BY_ID } from "./data/challenges";
import { EMPLOYEE_IDS, NPC_BY_ID } from "./data/bots";
import { LEVELS } from "./data/levels";
import { botLine } from "./brain";
import * as rules from "./rules";
import { resetGameState, useDecisionResult, useGame } from "./store";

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
  if (objectId === "poi:reviewTable") return "guru";
  if (objectId === "poi:receptionDesk") return "reva";
  return null;
}

/** Is the founder close enough to use this object or talk to this bot? */
export function isPlayerNear(objectId: string): boolean {
  const interaction = INTERACTION_BY_ID[objectId];
  const engine = getWorldEngine();
  if (!interaction || !engine) return false;
  return engine.distanceTo(PLAYER_ID, interaction.target) <= INTERACT_RANGE;
}

/** Give keyboard control to the founder while a campaign is running. */
export function updateControl() {
  const engine = getWorldEngine();
  if (!engine) return;
  const s = useGame.getState();
  engine.setControlled(s.startup && s.phase !== "onboarding" ? PLAYER_ID : null);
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
  if (result.completed.length) steps.push({ op: "emote", icon: "star", ms: 1800 }, { op: "say", text: "Level cleared!", ms: 2200, tone: "success" });
  const scripts: ActorScript[] = [{ actorId: PLAYER_ID, steps }];

  const npc = npcFor(objectId);
  const npcSay = result.npcSay ?? (npc ? botLine(npc, { situation: actionId, facts: [`day ${state.day}`] }) : null);
  if (npc && npcSay) {
    scripts.push({ actorId: npc, steps: [{ op: "wait", ms: 2600 }, { op: "say", text: npcSay, ms: 3000 }] });
  }
  play(scripts, interaction.target);
  announceEvent();
  paintBoards();
  return true;
}

/** Show who raised the pending challenge in the world. */
function announceEvent() {
  const id = useGame.getState().pendingEvent;
  const c = id ? CHALLENGE_BY_ID[id] : undefined;
  // off-site speakers (investor calls, the chai stall) have no body in the office
  if (!c?.speakerId || NPC_BY_ID[c.speakerId]?.offsite) return;
  play([{ actorId: c.speakerId, steps: [{ op: "wait", ms: 1800 }, { op: "emote", icon: "alert", ms: 2200 }] }], { kind: "actor", actorId: c.speakerId });
}

export function chooseEventOption(choiceId: string) {
  useGame.setState(rules.resolveEvent(useGame.getState(), choiceId), true);
  announceEvent();
  paintBoards();
}

export function startNewGame(founderName: string, startupName: string, ideaId: string) {
  useGame.setState(rules.startGame(founderName, startupName, ideaId), true);
  arriveAtOffice(true);
}

/** "End day" shortcut: opens the main door's card, where the day ends. */
export function openExitDoor() {
  const sel = { kind: "poi" as const, id: "exitDoor" as const };
  useApp.getState().setView("world");
  useApp.getState().setSelection(sel);
  getWorldEngine()?.select(sel, { focus: true });
}

export function goToNextDay() {
  useGame.setState(rules.nextDay(useGame.getState()), true);
  arriveAtOffice(true);
}

export function showReport() {
  useGame.setState(rules.openReport(useGame.getState()), true);
}

export function restartGame() {
  resetGameState();
  updateControl();
  useApp.getState().setSelection(null);
  getWorldEngine()?.select(null);
  paintBoards();
}

/** The founder starts each morning at the main door; from there they walk with WASD. */
export function arriveAtOffice(greet = false) {
  const engine = getWorldEngine();
  const s = useGame.getState();
  if (!engine || !s.startup) return;
  updateControl();
  engine.placeCharacter(PLAYER_ID, EXIT_TILE.tx, EXIT_TILE.ty, "up");
  engine.focusTarget({ kind: "actor", actorId: PLAYER_ID }, 1.6);
  paintBoards();
  if (!greet) return;
  engine.highlightTarget({ kind: "actor", actorId: PLAYER_ID }, "info", 4000);
  const line = s.day === 1 ? "Day 1. Let's build something." : s.stats.energy < 40 ? "Need chai. Then work." : `Day ${s.day}. Back at it.`;
  play([{ actorId: PLAYER_ID, steps: [{ op: "emote", icon: s.day === 1 ? "idea" : "coffee", ms: 1800 }, { op: "say", text: line, ms: 2400 }] }], { kind: "actor", actorId: PLAYER_ID });
}

/** Restore the founder's place after the world (re)mounts. */
export function syncWorldWithGame() {
  const s = useGame.getState();
  updateControl();
  if (s.phase === "playing" || s.phase === "summary") arriveAtOffice(false);
  else paintBoards();
}

const TONE_COLOR = { info: "#60a5fa", success: "#4ade80", warning: "#fbbf24", error: "#f87171" } as const;

/** Office boards show the real game: founder log, level tasks, hosting status. */
export function paintBoards() {
  const engine = getWorldEngine();
  if (!engine) return;
  const s = useGame.getState();
  engine.props.activity = s.log.slice(0, 6).map((l) => ({ id: l.id, text: l.text, tone: l.tone, color: TONE_COLOR[l.tone], wallClock: Date.now(), at: -10 }));
  const level = LEVELS.find((l) => s.missions[l.missionId] === "active");
  engine.props.notes = level
    ? level.objectives.filter((o) => !rules.objectiveDone(s, o)).map((o, i) => ({ number: i + 1, title: o.label, repoId: "level", color: "#fde68a", addedAt: -10 }))
    : [];
  const down = s.flags.includes("critical_bug") || s.flags.includes("outage");
  engine.props.server = !s.flags.includes("hosting")
    ? { status: "idle", label: "Not set up", since: 0 }
    : down
      ? { status: "failure", label: "Critical bug open", since: -100 }
      : { status: "success", label: `${s.stats.users} users`, since: -100 };
}

// ---------------------------------------------------------------------------
// Decisions: department heads stop you when you walk past
// ---------------------------------------------------------------------------

/** Tiles: how close you get before someone with a question stops you. */
const TALK_RANGE = 2.2;
/** Seconds of running per energy point. */
const SPRINT_SECONDS_PER_ENERGY = 8;
const OPENERS = ["Boss, got a minute?", "Hey! Quick question.", "Can I steal you for a sec?", "Need your call on something.", "Perfect timing!"];

let watcher: number | null = null;
let lastTick = 0;
let sprintTime = 0;
const near = new Set<string>();

function talkTarget(id: string): WorldTarget {
  return INTERACTION_BY_ID[`npc:${id}`]?.target ?? { kind: "actor", actorId: id };
}

/** Watch the founder's position: markers, auto-popups and running energy. */
export function startDecisionWatcher() {
  if (watcher !== null || typeof window === "undefined") return;
  lastTick = performance.now();
  watcher = window.setInterval(tickDecisions, 200);
}

function tickDecisions() {
  const engine = getWorldEngine();
  const now = performance.now();
  const dt = (now - lastTick) / 1000;
  lastTick = now;
  if (!engine) return;
  const s = useGame.getState();
  if (s.phase !== "playing") {
    for (const id of EMPLOYEE_IDS) engine.setMarker(id, null);
    return;
  }

  if (engine.isSprinting(PLAYER_ID)) {
    sprintTime += dt;
    if (sprintTime >= SPRINT_SECONDS_PER_ENERGY) {
      sprintTime -= SPRINT_SECONDS_PER_ENERGY;
      useGame.setState(rules.spendEnergy(useGame.getState(), 1), true);
    }
  }

  const asking = new Set(rules.employeesWithQuestions(s));
  for (const id of EMPLOYEE_IDS) engine.setMarker(id, asking.has(id) ? "alert" : null);

  if (s.pendingDecision || s.pendingEvent || useDecisionResult.getState().result) return;
  if (useApp.getState().view !== "world") return;
  for (const id of EMPLOYEE_IDS) {
    if (!rules.isOnTeam(s, id)) continue;
    const close = engine.distanceTo(PLAYER_ID, talkTarget(id)) <= TALK_RANGE;
    if (!close) {
      near.delete(id);
      continue;
    }
    if (near.has(id)) continue;
    near.add(id);
    if (asking.has(id) && stopForDecision(id)) return;
  }
}

/** An employee stops the founder and asks their question. */
export function stopForDecision(id: string): boolean {
  const engine = getWorldEngine();
  const next = rules.openDecision(useGame.getState(), id);
  if (!engine || !next.pendingDecision) return false;
  useGame.setState(next, true);
  engine.releaseKeys();
  engine.setMarker(id, null);
  engine.faceToward(PLAYER_ID, talkTarget(id));
  engine.faceToward(id, { kind: "actor", actorId: PLAYER_ID });
  useApp.getState().setSelection(null);
  engine.select(null);
  const opener = OPENERS[Math.floor(Math.random() * OPENERS.length)];
  play([{ actorId: id, steps: [{ op: "emote", icon: "alert", ms: 900 }, { op: "say", text: opener, ms: 2600 }] }], { kind: "actor", actorId: id });
  return true;
}

/** Answer the question on screen. Returns false if the choice can't be taken. */
export function answerDecision(choiceId: string): boolean {
  const before = useGame.getState();
  const decisionId = before.pendingDecision;
  if (!decisionId) return false;
  const { state, result } = rules.answerDecision(before, choiceId);
  if (!result) return false;
  useGame.setState(state, true);
  const employeeId = result.objectId.replace("npc:", "");
  const deferred = state.deferredToday.includes(decisionId);
  const morale = result.deltas.morale ?? 0;
  const reaction = deferred ? "Sure, I'll ask again later." : morale > 0 ? "On it, boss!" : morale < 0 ? "Hmm… okay. If you say so." : "Got it. Thanks!";
  const icon = deferred ? "dots" : morale > 0 ? "heart" : morale < 0 ? "cross" : "check";
  play([{ actorId: employeeId, steps: [{ op: "emote", icon, ms: 1600 }, { op: "say", text: reaction, ms: 2400 }] }], { kind: "actor", actorId: employeeId });
  useDecisionResult.setState({ result, employeeId, reaction });
  announceEvent();
  paintBoards();
  return true;
}

export function closeDecisionResult() {
  useDecisionResult.setState({ result: null, employeeId: null, reaction: "" });
}

/** Walk the camera to an employee (from the team list). */
export function focusEmployee(id: string) {
  useApp.getState().setView("world");
  getWorldEngine()?.focusTarget({ kind: "actor", actorId: id }, 1.6);
  getWorldEngine()?.highlightTarget({ kind: "actor", actorId: id }, "info", 2500);
}
