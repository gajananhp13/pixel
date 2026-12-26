/**
 * Game rules: pure functions from (state, input) to a new state.
 * No React, no engine. The store calls these; the UI only reads the result.
 */
import type { ActionOutcome, Choice, DailySummary, GameAction, LogEntry, MapInteraction, Mission, Requirement, StatEffects, StatKey, Stats, WorkplaceEvent } from "./types";
import { COMPANY, DAY_START_MINUTE, HARD_STOP_MINUTE, STAT_LABELS, newPlayer } from "./data/company";
import { MISSION_BY_ID, dayPlan } from "./data/missions";
import { EVENT_BY_ID, WORKPLACE_EVENTS } from "./data/events";
import { NPC_BY_ID, NPC_PROFILES } from "./data/npcs";
import type { PlayerEmployee } from "./types";

export type Phase = "onboarding" | "playing" | "summary";
export type MissionStatus = Mission["status"];

export interface ActionResult {
  objectId: string;
  actionId: string;
  label: string;
  text: string;
  deltas: StatEffects;
  minutes: number;
  say?: string;
  npcSay?: string;
  pose?: ActionOutcome["pose"];
  emote?: ActionOutcome["emote"];
  completed: string[];
}

export interface GameState {
  version: 1;
  phase: Phase;
  player: PlayerEmployee | null;
  day: number;
  minute: number;
  flags: string[];
  todayFlags: string[];
  progress: Record<string, number>;
  missions: Record<string, MissionStatus>;
  missionDay: Record<string, number>;
  relationships: Record<string, number>;
  usedToday: Record<string, number>;
  lastUsedAt: Record<string, number>;
  firedEvents: string[];
  pendingEvent: string | null;
  decisions: { day: number; text: string }[];
  log: LogEntry[];
  dayStartStats: Stats | null;
  summary: DailySummary | null;
  lastResult: ActionResult | null;
}

export const STAT_KEYS: StatKey[] = ["energy", "mentalHealth", "productivity", "bossReputation", "salarySatisfaction"];

export function initialState(): GameState {
  return {
    version: 1,
    phase: "onboarding",
    player: null,
    day: 1,
    minute: DAY_START_MINUTE,
    flags: [],
    todayFlags: [],
    progress: {},
    missions: {},
    missionDay: {},
    relationships: Object.fromEntries(NPC_PROFILES.map((n) => [n.npcId, n.relationshipScore])),
    usedToday: {},
    lastUsedAt: {},
    firedEvents: [],
    pendingEvent: null,
    decisions: [],
    log: [],
    dayStartStats: null,
    summary: null,
    lastResult: null,
  };
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
let logSeq = 0;

export function formatClock(minute: number): string {
  const h24 = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

function hasFlag(s: GameState, f: string) {
  return s.flags.includes(f) || s.todayFlags.includes(f);
}

function addLog(s: GameState, text: string, tone: LogEntry["tone"] = "info"): GameState {
  const entry: LogEntry = { id: `log-${s.day}-${s.minute}-${++logSeq}`, minute: s.minute, text, tone };
  return { ...s, log: [entry, ...s.log].slice(0, 60) };
}

export function meets(req: Requirement | undefined, s: GameState): boolean {
  if (!req) return true;
  if (req.flags?.some((f) => !s.flags.includes(f))) return false;
  if (req.notFlags?.some((f) => s.flags.includes(f))) return false;
  if (req.todayFlags?.some((f) => !s.todayFlags.includes(f))) return false;
  if (req.notTodayFlags?.some((f) => s.todayFlags.includes(f))) return false;
  if (req.missionActive && s.missions[req.missionActive] !== "active") return false;
  if (req.minDay !== undefined && s.day < req.minDay) return false;
  if (req.maxDay !== undefined && s.day > req.maxDay) return false;
  if (req.minTime !== undefined && s.minute < req.minTime) return false;
  if (req.maxTime !== undefined && s.minute > req.maxTime) return false;
  if (req.progressAtLeast) {
    for (const [k, v] of Object.entries(req.progressAtLeast)) if ((s.progress[k] ?? 0) < v) return false;
  }
  return true;
}

export interface ActionView {
  action: GameAction;
  enabled: boolean;
  reason?: string;
}

/** Actions to show for an object right now: hidden when locked, disabled when used up. */
export function actionsFor(interaction: MapInteraction | undefined, s: GameState): ActionView[] {
  if (!interaction || s.phase !== "playing") return [];
  const cooling = interaction.cooldown && s.lastUsedAt[interaction.objectId] !== undefined && s.minute - s.lastUsedAt[interaction.objectId] < interaction.cooldown;
  return interaction.availableActions
    .filter((a) => meets(a.requires, s))
    .map((a) => {
      if (a.oncePerDay && s.usedToday[a.id]) return { action: a, enabled: false, reason: "Done today" };
      if (cooling) return { action: a, enabled: false, reason: "Try again later" };
      if (s.pendingEvent) return { action: a, enabled: false, reason: "Deal with the current situation first" };
      return { action: a, enabled: true };
    });
}

export function choicesFor(choices: Choice[] | undefined, s: GameState): Choice[] {
  return (choices ?? []).filter((c) => meets(c.requires, s));
}

/** The progress key the player is currently working on ("auto" work). */
export function currentTaskKey(s: GameState): string | null {
  for (const [id, status] of Object.entries(s.missions)) {
    if (status !== "active") continue;
    for (const o of MISSION_BY_ID[id]?.objectives ?? []) {
      if (o.progress && (s.progress[o.progress.key] ?? 0) < o.progress.target) return o.progress.key;
    }
  }
  return null;
}

export function objectiveDone(s: GameState, o: Mission["objectives"][number]): boolean {
  if (o.flag) return hasFlag(s, o.flag);
  if (o.progress) return (s.progress[o.progress.key] ?? 0) >= o.progress.target;
  return false;
}

function deadlineOf(s: GameState, m: Mission): number | null {
  if (!m.deadline) return null;
  const day = m.deadline.day || s.missionDay[m.missionId] || s.day;
  return day === s.day ? m.deadline.minute : day < s.day ? -1 : null;
}

function applyEffects(s: GameState, effects: StatEffects | undefined, deltas: StatEffects): GameState {
  if (!effects || !s.player) return s;
  const stats = { ...s.player.stats };
  for (const [k, v] of Object.entries(effects) as [StatKey, number][]) {
    const before = stats[k];
    stats[k] = clamp(before + v);
    deltas[k] = (deltas[k] ?? 0) + (stats[k] - before);
  }
  return { ...s, player: { ...s.player, stats } };
}

function activateMission(s: GameState, id: string): GameState {
  const m = MISSION_BY_ID[id];
  if (!m || s.missions[id] === "active") return s;
  // repeatable missions start fresh
  const progress = { ...s.progress };
  for (const o of m.objectives) if (o.progress) progress[o.progress.key] = 0;
  const todayFlags = s.todayFlags.filter((f) => !m.objectives.some((o) => o.flag === f));
  let next: GameState = {
    ...s,
    progress,
    todayFlags,
    missions: { ...s.missions, [id]: "active" },
    missionDay: { ...s.missionDay, [id]: s.day },
    player: s.player ? { ...s.player, currentMissionId: m.optional ? s.player.currentMissionId : id } : s.player,
  };
  next = addLog(next, `New mission: ${m.title}`, "info");
  return next;
}

/** Complete finished missions and fail ones whose deadline passed. */
function checkMissions(s: GameState, deltas: StatEffects, completed: string[]): GameState {
  let next = s;
  for (const [id, status] of Object.entries(s.missions)) {
    if (status !== "active") continue;
    const m = MISSION_BY_ID[id];
    if (!m) continue;
    if (m.objectives.every((o) => objectiveDone(next, o))) {
      next = { ...next, missions: { ...next.missions, [id]: "completed" } };
      next = applyEffects(next, m.successEffects, deltas);
      next = addLog(next, `Mission complete: ${m.title} · ${m.reward}`, "success");
      completed.push(id);
      continue;
    }
    const dl = deadlineOf(next, m);
    if (dl !== null && !m.optional && next.minute > dl) {
      next = { ...next, missions: { ...next.missions, [id]: "failed" } };
      next = applyEffects(next, m.failureEffects, deltas);
      next = addLog(next, `Missed the deadline: ${m.title}`, "error");
    }
  }
  if (next.player) {
    const current = next.player.currentMissionId;
    if (!current || next.missions[current] !== "active") {
      const nextActive = Object.entries(next.missions).find(([mid, st]) => st === "active" && !MISSION_BY_ID[mid]?.optional)?.[0] ?? null;
      next = { ...next, player: { ...next.player, currentMissionId: nextActive } };
    }
  }
  return next;
}

function eventFiredKey(e: WorkplaceEvent, day: number) {
  return e.oncePerGame ? e.eventId : `${e.eventId}@${day}`;
}

function canFire(s: GameState, e: WorkplaceEvent) {
  return !s.firedEvents.includes(eventFiredKey(e, s.day)) && meets(e.requires, s);
}

function raiseEvent(s: GameState, id: string): GameState {
  const e = EVENT_BY_ID[id];
  if (!e || s.pendingEvent) return s;
  return { ...s, pendingEvent: id, firedEvents: [...s.firedEvents, eventFiredKey(e, s.day)] };
}

function checkTimeEvents(s: GameState): GameState {
  if (s.pendingEvent) return s;
  const due = WORKPLACE_EVENTS.find(
    (e) =>
      e.trigger.kind === "time" &&
      s.minute >= e.trigger.atMinute &&
      (e.trigger.day === undefined || e.trigger.day === s.day) &&
      (e.trigger.minDay === undefined || s.day >= e.trigger.minDay) &&
      canFire(s, e),
  );
  return due ? raiseEvent(s, due.eventId) : s;
}

function workGain(base: number, energy: number) {
  return Math.max(5, Math.round(base * (0.45 + energy / 100)));
}

// ---------------------------------------------------------------------------
// state transitions
// ---------------------------------------------------------------------------

export function startGame(name: string): GameState {
  const s: GameState = { ...initialState(), phase: "playing", player: newPlayer(name) };
  return startDay(s, 1, false);
}

export function startDay(s: GameState, day: number, overnight = true): GameState {
  if (!s.player) return s;
  let stats = { ...s.player.stats };
  if (overnight) {
    stats = { ...stats, energy: clamp(Math.max(stats.energy + 40, 65)), mentalHealth: clamp(stats.mentalHealth + 8) };
  }
  let next: GameState = {
    ...s,
    phase: "playing",
    day,
    minute: DAY_START_MINUTE,
    todayFlags: [],
    usedToday: {},
    lastUsedAt: {},
    pendingEvent: null,
    log: [],
    summary: null,
    lastResult: null,
    player: { ...s.player, stats },
    dayStartStats: stats,
  };
  const plan = dayPlan(day);
  next = addLog(next, `${plan.title} begins. ${plan.objective}`, "info");
  for (const id of plan.missions) next = activateMission(next, id);
  return next;
}

/** Perform an action (or one of its choices). Returns the new state and what happened. */
export function performAction(s: GameState, objectId: string, action: GameAction, choiceId?: string): { state: GameState; result: ActionResult | null } {
  if (s.phase !== "playing" || !s.player || s.pendingEvent) return { state: s, result: null };
  let outcome: ActionOutcome | undefined;
  if (action.choices?.length) {
    const choice = choicesFor(action.choices, s).find((c) => c.id === choiceId);
    if (!choice) return { state: s, result: null };
    outcome = choice.outcome;
  } else if (action.variants?.length) {
    outcome = action.variants[Math.floor(Math.random() * action.variants.length)];
  } else {
    outcome = action.outcome;
  }
  if (!outcome) return { state: s, result: null };

  let next: GameState = {
    ...s,
    usedToday: { ...s.usedToday, [action.id]: (s.usedToday[action.id] ?? 0) + 1 },
    lastUsedAt: { ...s.lastUsedAt, [objectId]: s.minute },
  };
  let extra = "";
  if (action.work) {
    const key = action.work.key === "auto" ? currentTaskKey(next) : action.work.key;
    if (key) {
      const gain = workGain(action.work.base, next.player!.stats.energy);
      next = { ...next, progress: { ...next.progress, [key]: Math.min(100, (next.progress[key] ?? 0) + gain) } };
      extra = ` Task progress +${gain}% (${next.progress[key]}%).`;
      if (next.player!.stats.energy < 25) extra += " You're running on fumes — a chai break would help.";
    } else {
      extra = " Nothing assigned right now, so you refactor something nobody asked for.";
    }
  }
  const applied = applyOutcome(next, outcome, objectId, action.id, action.label, extra);
  next = applied.state;

  // events that follow this action
  if (!next.pendingEvent && !outcome.endDay) {
    const follow = WORKPLACE_EVENTS.find((e) => e.trigger.kind === "afterAction" && e.trigger.actionId === action.id && canFire(next, e) && Math.random() < (e.trigger.chance ?? 1));
    if (follow) next = raiseEvent(next, follow.eventId);
  }
  if (outcome.endDay) next = endDay(next);
  return { state: next, result: applied.result };
}

/** Resolve the pending workplace event with one of its choices. */
export function resolveEvent(s: GameState, choiceId: string): GameState {
  const e = s.pendingEvent ? EVENT_BY_ID[s.pendingEvent] : undefined;
  if (!e) return s;
  const choice = choicesFor(e.choices, s).find((c) => c.id === choiceId);
  if (!choice) return s;
  let next: GameState = { ...s, pendingEvent: null };
  next = applyOutcome(next, choice.outcome, `event:${e.eventId}`, e.eventId, e.title, "").state;
  if (!next.pendingEvent && e.followUpEventId) next = raiseEvent(next, e.followUpEventId);
  return next;
}

function applyOutcome(s: GameState, outcome: ActionOutcome, objectId: string, actionId: string, label: string, extra: string): { state: GameState; result: ActionResult } {
  const deltas: StatEffects = {};
  const completed: string[] = [];
  let next = applyEffects(s, outcome.effects, deltas);
  // time passes (and slowly drains energy)
  const minutes = outcome.minutes ?? 10;
  if (minutes > 0) {
    next = { ...next, minute: next.minute + minutes };
    if (minutes >= 30) next = applyEffects(next, { energy: -Math.round(minutes / 30) }, deltas);
  }
  if (outcome.relationships) {
    const rel = { ...next.relationships };
    for (const [id, v] of Object.entries(outcome.relationships)) rel[id] = Math.max(-100, Math.min(100, (rel[id] ?? 0) + v));
    next = { ...next, relationships: rel };
  }
  if (outcome.progress) {
    const progress = { ...next.progress };
    for (const [k, v] of Object.entries(outcome.progress)) {
      const key = k === "auto" ? currentTaskKey(next) : k;
      if (key) progress[key] = Math.min(100, (progress[key] ?? 0) + v);
    }
    next = { ...next, progress };
  }
  if (outcome.setFlags?.length) next = { ...next, flags: [...new Set([...next.flags, ...outcome.setFlags])] };
  if (outcome.setTodayFlags?.length) next = { ...next, todayFlags: [...new Set([...next.todayFlags, ...outcome.setTodayFlags])] };
  for (const id of outcome.startMissions ?? []) next = activateMission(next, id);
  if (outcome.decision) next = { ...next, decisions: [...next.decisions, { day: next.day, text: outcome.decision }] };


  next = addLog(next, `${label}: ${outcome.text}${extra}`, Object.values(deltas).some((v) => (v ?? 0) < 0) && !Object.values(deltas).some((v) => (v ?? 0) > 0) ? "warning" : "info");
  next = checkMissions(next, deltas, completed);
  if (outcome.triggerEventId) next = raiseEvent(next, outcome.triggerEventId);
  next = checkTimeEvents(next);
  if (next.minute >= HARD_STOP_MINUTE && !outcome.endDay) {
    next = addLog(next, "Shankar switches off the lights. The office is closed.", "warning");
    next = endDay(next);
  }

  const result: ActionResult = {
    objectId,
    actionId,
    label,
    text: outcome.text + extra,
    deltas,
    minutes,
    say: outcome.say,
    npcSay: outcome.npcSay,
    pose: outcome.pose,
    emote: outcome.emote,
    completed,
  };
  next = { ...next, lastResult: result };
  return { state: next, result };
}

export function formatDeltas(d: StatEffects): string {
  return (Object.entries(d) as [StatKey, number][])
    .filter(([, v]) => v)
    .map(([k, v]) => `${STAT_LABELS[k]} ${v > 0 ? "+" : ""}${v}`)
    .join(", ");
}

/** End the working day: settle missions and build the report. */
export function endDay(s: GameState): GameState {
  if (!s.player || s.phase !== "playing") return s;
  const deltas: StatEffects = {};
  let next: GameState = { ...s, pendingEvent: null };
  next = checkMissions(next, deltas, []);
  const completedToday: string[] = [];
  const failed: string[] = [];
  const missions = { ...next.missions };
  for (const [id, status] of Object.entries(next.missions)) {
    const m = MISSION_BY_ID[id];
    if (!m) continue;
    if (status === "active") {
      if (m.optional) {
        missions[id] = "locked";
        continue;
      }
      const dl = deadlineOf(next, m);
      if (dl !== null) {
        missions[id] = "failed";
        failed.push(m.title);
        next = applyEffects(next, m.failureEffects, deltas);
      }
    }
  }
  next = { ...next, missions };
  for (const l of [...s.log, ...next.log]) {
    const match = /^Mission complete: (.*) · /.exec(l.text);
    if (match && !completedToday.includes(match[1])) completedToday.push(match[1]);
  }
  for (const l of next.log) {
    const match = /^Missed the deadline: (.*)$/.exec(l.text);
    if (match && !failed.includes(match[1])) failed.push(match[1]);
  }

  const start = next.dayStartStats ?? next.player!.stats;
  const statChanges: StatEffects = {};
  for (const k of STAT_KEYS) statChanges[k] = next.player!.stats[k] - start[k];

  let salaryStatus: string;
  if (next.day < COMPANY.salaryDay) salaryStatus = `Salary (₹${next.player!.salary.toLocaleString("en-IN")}) is due on Day ${COMPANY.salaryDay}.`;
  else if (next.day === COMPANY.salaryDay) {
    salaryStatus = "50% of your salary was credited at 9:47 PM. The other 50% is coming 'next week'.";
    next = applyEffects(next, { salarySatisfaction: next.flags.includes("asked_accounts_salary") ? 4 : -4 }, deltas);
  } else salaryStatus = "The remaining 50% of your salary is still 'in process'.";

  const stats = next.player!.stats;
  let ending: DailySummary["ending"];
  if (stats.mentalHealth <= 0) ending = { kind: "burnout", text: "You stare at the login screen and forget your own name. Doctor's orders: 2 weeks off. HR asks you to 'work from hospital'." };
  else if (stats.bossReputation <= 0) ending = { kind: "fired", text: "Lala Sir calls you in: \"It's not working out. But we are still a family.\" Your access card stops working at 6:31 PM." };
  else if (next.day === 5) ending = { kind: "survived", text: "You survived your first week at Lala Technologies. Lala Sir calls you 'a good resource'. It is the highest honour." };

  const dayDecisions = next.decisions.filter((d) => d.day === next.day).map((d) => d.text);
  const plan = dayPlan(next.day);
  const summary: DailySummary = {
    day: next.day,
    completedMissions: completedToday,
    failedMissions: failed,
    statChanges,
    salaryStatus,
    keyDecisions: dayDecisions,
    nextDayPrompt: plan.nextDayPrompt,
    ending,
  };
  return { ...next, phase: "summary", summary, lastResult: null };
}

export function nextDay(s: GameState): GameState {
  if (s.phase !== "summary" || s.summary?.ending?.kind === "burnout" || s.summary?.ending?.kind === "fired") return s;
  return startDay(s, s.day + 1, true);
}

export function npcName(id: string | undefined) {
  return id ? (NPC_BY_ID[id]?.name ?? id) : "";
}

export function relationshipLabel(score: number) {
  if (score >= 25) return "Trusts you";
  if (score >= 8) return "Friendly";
  if (score > -8) return "Neutral";
  if (score > -25) return "Annoyed";
  return "Hostile";
}
