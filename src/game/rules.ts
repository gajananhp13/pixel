/**
 * Game rules: pure functions from (state, input) to a new state.
 * No React, no engine. The store calls these; the UI only reads the result.
 *
 * Integrity rules: costs are checked before any effect, each action applies
 * once, cash never goes below zero, one challenge is pending at a time and
 * every random roll comes from the seeded RNG stored in the state.
 */
import type { ActionOutcome, Challenge, Choice, Cost, CounterKey, Counters, DailySummary, Decision, GameAction, LogEntry, MapInteraction, MetricKey, Mission, Requirement, Startup, StatEffects, StatKey, Stats } from "./types";
import {
  BOUNDED_STATS,
  CAMPAIGN_DAYS,
  DAY_START_MINUTE,
  HARD_STOP_MINUTE,
  IDEA_BY_ID,
  STARTING_STATS,
  STAT_LABELS,
  formatCount,
  formatINR,
  monthlyBurn,
  mrr,
  newStartup,
  payroll,
  runwayDays,
} from "./data/startup";
import { FIRST_LEVEL, LEVELS, MISSION_BY_ID, STAGES, dayPlan } from "./data/levels";
import { CHALLENGES, CHALLENGE_BY_ID } from "./data/challenges";
import { EMPLOYEES, EMPLOYEE_IDS, NPC_BY_ID, NPC_PROFILES } from "./data/bots";
import { DECISIONS, DECISION_BY_ID } from "./data/decisions";
import { isLaunched, makeRng, priceFactor, probRound, runFormula, type Rng } from "./formulas";

export type Phase = "onboarding" | "playing" | "summary" | "report";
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

export interface DaySnapshot {
  day: number;
  cash: number;
  users: number;
  customers: number;
  revenue: number;
  energy: number;
  quality: number;
  reputation: number;
  morale?: number;
}

/** Your company's people: salary changes and who has left. */
export interface TeamState {
  /** Current monthly salary by employee id. */
  salaries: Record<string, number>;
  quit: string[];
}

export interface GameState {
  version: 3;
  phase: Phase;
  startup: Startup | null;
  stats: Stats;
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
  counters: Counters;
  /** Challenge id -> last day it fired. */
  fired: Record<string, number>;
  pendingEvent: string | null;
  /** Today's random challenge and when it shows up. */
  scheduled: { id: string; minute: number } | null;
  decisions: { day: number; text: string }[];
  log: LogEntry[];
  history: DaySnapshot[];
  /** Everything spent: recurring burn plus one-off costs. */
  totalSpent: number;
  /** Consecutive nights that ended with energy under 10. */
  exhaustedDays: number;
  dayStartStats: Stats | null;
  summary: DailySummary | null;
  lastResult: ActionResult | null;
  seed: number;
  team: TeamState;
  /** Decision an employee is asking right now. */
  pendingDecision: string | null;
  /** Decision id -> day it was answered. */
  answered: Record<string, number>;
  /** Questions asked today, by employee. */
  asksToday: Record<string, number>;
  /** Decisions put off today ("not now"). */
  deferredToday: string[];
  /** Minute of today's last question, by employee (short cooldown). */
  lastAsked: Record<string, number>;
  /** Decisions answered today. */
  answeredToday: number;
}

/** Questions per employee per day, and minutes between two questions from the same person. */
export const MAX_ASKS_PER_DAY = 2;
export const ASK_COOLDOWN_MINUTES = 45;

export const STAT_KEYS: StatKey[] = ["cash", "energy", "quality", "reputation", "users", "customers", "waitlist", "revenue", "morale"];

function initialTeam(): TeamState {
  return { salaries: Object.fromEntries(EMPLOYEES.map((e) => [e.npcId, e.salary ?? 0])), quit: [] };
}

export function initialState(): GameState {
  return {
    version: 3,
    phase: "onboarding",
    startup: null,
    stats: { ...STARTING_STATS },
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
    counters: {},
    fired: {},
    pendingEvent: null,
    scheduled: null,
    decisions: [],
    log: [],
    history: [],
    totalSpent: 0,
    exhaustedDays: 0,
    dayStartStats: null,
    summary: null,
    lastResult: null,
    seed: 1,
    team: initialTeam(),
    pendingDecision: null,
    answered: {},
    asksToday: {},
    deferredToday: [],
    lastAsked: {},
    answeredToday: 0,
  };
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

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
  const entry: LogEntry = { id: `log-${s.day}-${s.minute}-${++logSeq}-${Math.floor(Math.random() * 1e6)}`, day: s.day, minute: s.minute, text, tone };
  return { ...s, log: [entry, ...s.log].slice(0, 200) };
}

export const hostingLive = (s: GameState) => s.flags.includes("hosting");
export const burnOf = (s: GameState) => monthlyBurn(s.stats, s.startup, hostingLive(s), s.team);
export const payrollOf = (s: GameState) => payroll(s.team.salaries, s.team.quit);
export const mrrOf = (s: GameState) => mrr(s.stats, s.startup);
export const runwayOf = (s: GameState) => runwayDays(s.stats.cash, burnOf(s), mrrOf(s));

/** Current level: the active level mission, or 8 once every level is cleared. */
export function currentLevel(s: GameState): number {
  const active = LEVELS.find((l) => s.missions[l.missionId] === "active");
  if (active) return active.level!;
  return LEVELS.every((l) => s.missions[l.missionId] === "completed") ? LEVELS.length + 1 : 1;
}

export function stageOf(s: GameState): string {
  return STAGES[Math.min(STAGES.length, currentLevel(s)) - 1];
}

export function metric(s: GameState, key: MetricKey): number {
  switch (key) {
    case "mrr":
      return mrrOf(s);
    case "monthlyBurn":
      return burnOf(s);
    case "runwayDays":
      return runwayOf(s);
    case "level":
      return currentLevel(s);
    case "mvp":
      return s.progress.mvp ?? 0;
    default:
      return s.stats[key];
  }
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
  if (req.idea !== undefined && s.startup?.ideaId !== req.idea) return false;
  if (req.progressAtLeast) {
    for (const [k, v] of Object.entries(req.progressAtLeast)) if ((s.progress[k] ?? 0) < v) return false;
  }
  if (req.progressBelow) {
    for (const [k, v] of Object.entries(req.progressBelow)) if ((s.progress[k] ?? 0) >= v) return false;
  }
  if (req.metrics) {
    for (const [k, range] of Object.entries(req.metrics) as [MetricKey, { min?: number; max?: number }][]) {
      const v = metric(s, k);
      if (range.min !== undefined && v < range.min) return false;
      if (range.max !== undefined && v > range.max) return false;
    }
  }
  return true;
}

/** Why a cost can't be paid right now, or null when it can. */
export function unaffordable(cost: Cost | undefined, s: GameState): string | null {
  if (!cost) return null;
  if (cost.cash && s.stats.cash < cost.cash) return `Needs ${formatINR(cost.cash)}`;
  if (cost.energy && s.stats.energy < cost.energy) return "Too tired";
  return null;
}

export function formatCost(cost: Cost | undefined): string {
  if (!cost) return "";
  const parts: string[] = [];
  if (cost.cash) parts.push(formatINR(cost.cash));
  if (cost.energy) parts.push(`${cost.energy} energy`);
  return parts.join(" · ");
}

export interface ActionView {
  action: GameAction;
  enabled: boolean;
  reason?: string;
}

/** Actions to show for an object right now: hidden or disabled with a reason. */
export function actionsFor(interaction: MapInteraction | undefined, s: GameState): ActionView[] {
  if (!interaction || s.phase !== "playing") return [];
  const cooling = interaction.cooldown && s.lastUsedAt[interaction.objectId] !== undefined && s.minute - s.lastUsedAt[interaction.objectId] < interaction.cooldown;
  const views: ActionView[] = [];
  for (const a of interaction.availableActions) {
    if (!meets(a.requires, s)) {
      if (a.lockedHint) views.push({ action: a, enabled: false, reason: a.lockedHint });
      continue;
    }
    if (a.choices?.length && choicesFor(a.choices, s).length === 0) continue;
    if (a.oncePerDay && s.usedToday[a.id]) views.push({ action: a, enabled: false, reason: "Done today" });
    else if (a.maxPerDay && (s.usedToday[a.id] ?? 0) >= a.maxPerDay) views.push({ action: a, enabled: false, reason: "Enough for today" });
    else if (cooling) views.push({ action: a, enabled: false, reason: "Try again later" });
    else if (s.pendingEvent || s.pendingDecision) views.push({ action: a, enabled: false, reason: "Deal with the current situation first" });
    else {
      const blocked = unaffordable(a.cost, s);
      views.push(blocked ? { action: a, enabled: false, reason: blocked } : { action: a, enabled: true });
    }
  }
  return views;
}

export function choicesFor(choices: Choice[] | undefined, s: GameState): Choice[] {
  return (choices ?? []).filter((c) => meets(c.requires, s));
}

/** The progress key the founder is working on right now. */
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
  if (o.metric) return metric(s, o.metric.key) >= o.metric.atLeast;
  return false;
}

function clampStat(k: StatKey, v: number): number {
  const n = Math.round(v);
  if (BOUNDED_STATS.includes(k)) return Math.max(0, Math.min(100, n));
  return Math.max(0, n);
}

/** Gains in quality and reputation get harder the higher they already are. */
function diminished(k: StatKey, v: number, current: number): number {
  if (v <= 0 || (k !== "quality" && k !== "reputation")) return v;
  return Math.max(1, Math.round(v * (1 - current / 125)));
}

function applyEffects(s: GameState, effects: StatEffects | undefined, deltas: StatEffects): GameState {
  if (!effects) return s;
  const stats = { ...s.stats };
  const before = { ...s.stats };
  for (const [k, v] of Object.entries(effects) as [StatKey, number][]) {
    if (!v) continue;
    stats[k] = clampStat(k, stats[k] + diminished(k, v, stats[k]));
  }
  // nobody pays without being a user
  if (stats.customers > stats.users) {
    if ((effects.customers ?? 0) > 0 && (effects.users ?? 0) >= 0) stats.users = stats.customers;
    else stats.customers = stats.users;
  }
  for (const k of STAT_KEYS) {
    const d = stats[k] - before[k];
    if (d) deltas[k] = (deltas[k] ?? 0) + d;
  }
  return { ...s, stats };
}

function bump(counters: Counters, add: Counters | undefined): Counters {
  if (!add) return counters;
  const next = { ...counters };
  for (const [k, v] of Object.entries(add) as [CounterKey, number][]) next[k] = (next[k] ?? 0) + v;
  return next;
}

function activateMission(s: GameState, id: string): GameState {
  const m = MISSION_BY_ID[id];
  if (!m || s.missions[id] === "active" || s.missions[id] === "completed") return s;
  let next: GameState = { ...s, missions: { ...s.missions, [id]: "active" }, missionDay: { ...s.missionDay, [id]: s.day } };
  next = addLog(next, `${m.title} started. ${m.objective}`, "info");
  return next;
}

/** Complete finished levels (and chain into the next ones). */
function checkMissions(s: GameState, deltas: StatEffects, completed: string[]): GameState {
  let next = s;
  for (let guard = 0; guard < 10; guard++) {
    const done = Object.entries(next.missions).find(([id, st]) => st === "active" && MISSION_BY_ID[id]?.objectives.every((o) => objectiveDone(next, o)));
    if (!done) break;
    const m = MISSION_BY_ID[done[0]];
    next = { ...next, missions: { ...next.missions, [m.missionId]: "completed" } };
    next = applyEffects(next, m.successEffects, deltas);
    next = addLog(next, `${m.title} cleared! ${m.reward}`, "success");
    next = { ...next, decisions: [...next.decisions, { day: next.day, text: `Cleared ${m.title.split(" · ")[0]}: ${m.unlocksStage ?? ""}` }] };
    completed.push(m.missionId);
    if (m.next) next = activateMission(next, m.next);
  }
  return next;
}

// ---------------------------------------------------------------------------
// challenges
// ---------------------------------------------------------------------------

function canFire(s: GameState, c: Challenge): boolean {
  const last = s.fired[c.id];
  if (last !== undefined) {
    if (c.oncePerGame) return false;
    if (s.day - last < (c.cooldownDays ?? 1)) return false;
  }
  return meets(c.requires, s);
}

function raiseEvent(s: GameState, id: string): GameState {
  const c = CHALLENGE_BY_ID[id];
  if (!c || s.pendingEvent || s.pendingDecision || s.phase !== "playing") return s;
  if (c.oncePerGame && s.fired[id] !== undefined) return s;
  return { ...s, pendingEvent: id, fired: { ...s.fired, [id]: s.day } };
}

function checkTimeEvents(s: GameState): GameState {
  if (s.pendingEvent || s.pendingDecision) return s;
  const due = CHALLENGES.find(
    (c) =>
      c.trigger.kind === "time" &&
      s.minute >= c.trigger.atMinute &&
      (c.trigger.day === undefined || c.trigger.day === s.day) &&
      (c.trigger.minDay === undefined || s.day >= c.trigger.minDay) &&
      (c.trigger.maxDay === undefined || s.day <= c.trigger.maxDay) &&
      canFire(s, c),
  );
  if (due) return raiseEvent(s, due.id);
  if (s.scheduled && s.minute >= s.scheduled.minute) {
    const c = CHALLENGE_BY_ID[s.scheduled.id];
    const next = { ...s, scheduled: null };
    return c && canFire(next, c) ? raiseEvent(next, c.id) : next;
  }
  return s;
}

/** Each morning (from Day 2) there's a chance one random challenge is scheduled. */
function scheduleRandom(s: GameState, rng: Rng): GameState {
  if (s.day < 2 || rng() > 0.7) return { ...s, scheduled: null };
  const pool = CHALLENGES.filter((c) => c.trigger.kind === "random" && canFire(s, c));
  if (!pool.length) return { ...s, scheduled: null };
  const weights = pool.map((c) => (c.trigger.kind === "random" ? (c.trigger.weight ?? 1) : 1));
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  let pick = pool[0];
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      pick = pool[i];
      break;
    }
  }
  return { ...s, scheduled: { id: pick.id, minute: 11 * 60 + Math.floor(rng() * 7 * 60) } };
}

// ---------------------------------------------------------------------------
// state transitions
// ---------------------------------------------------------------------------

export function startGame(founderName: string, startupName: string, ideaId: string, seed = Date.now()): GameState {
  const startup = newStartup(founderName, startupName, ideaId);
  let s: GameState = { ...initialState(), phase: "playing", startup, seed: seed >>> 0 || 1 };
  s = addLog(s, `${startup.name} is born. Idea: ${IDEA_BY_ID[startup.ideaId].name}, ${IDEA_BY_ID[startup.ideaId].pitch}`, "success");
  s = { ...s, decisions: [{ day: 1, text: `Started ${startup.name} (${IDEA_BY_ID[startup.ideaId].name}) with a ${formatINR(s.stats.cash)} seed round and a team of ${EMPLOYEES.length}` }] };
  s = activateMission(s, FIRST_LEVEL);
  return startDay(s, 1);
}

export function startDay(s: GameState, day: number): GameState {
  if (!s.startup) return s;
  const rng = makeRng(s.seed + day * 7919);
  let next: GameState = {
    ...s,
    phase: "playing",
    day,
    minute: DAY_START_MINUTE,
    todayFlags: [],
    usedToday: {},
    lastUsedAt: {},
    pendingEvent: null,
    summary: null,
    lastResult: null,
    dayStartStats: { ...s.stats },
    pendingDecision: null,
    asksToday: {},
    deferredToday: [],
    lastAsked: {},
    answeredToday: 0,
  };
  const plan = dayPlan(day);
  next = addLog(next, `${plan.title}. ${plan.objective}`, "info");
  next = scheduleRandom(next, rng.next);
  return next;
}

function workGain(base: number, energy: number, planned: boolean) {
  return Math.max(5, Math.round(base * (0.45 + energy / 100) * (planned ? 1.2 : 1)));
}

/** Perform an action (or one of its choices). Returns the new state and what happened. */
export function performAction(s: GameState, objectId: string, action: GameAction, choiceId?: string): { state: GameState; result: ActionResult | null } {
  if (s.phase !== "playing" || !s.startup || s.pendingEvent || s.pendingDecision) return { state: s, result: null };
  if (!meets(action.requires, s)) return { state: s, result: null };
  if (action.oncePerDay && s.usedToday[action.id]) return { state: s, result: null };
  if (action.maxPerDay && (s.usedToday[action.id] ?? 0) >= action.maxPerDay) return { state: s, result: null };
  const rng = makeRng(s.seed);

  let outcome: ActionOutcome | undefined;
  let choiceCost: Cost | undefined;
  let label = action.label;
  if (action.choices?.length) {
    const choice = choicesFor(action.choices, s).find((c) => c.id === choiceId);
    if (!choice) return { state: s, result: null };
    outcome = choice.outcome;
    choiceCost = choice.cost;
    label = `${action.label}: ${choice.label}`;
  } else if (action.variants?.length) {
    outcome = action.variants[Math.floor(rng.next() * action.variants.length)];
  } else {
    outcome = action.outcome;
  }
  if (!outcome) return { state: s, result: null };
  const cost = { cash: (action.cost?.cash ?? 0) + (choiceCost?.cash ?? 0), energy: (action.cost?.energy ?? 0) + (choiceCost?.energy ?? 0) };
  if (unaffordable(cost, s)) return { state: s, result: null };

  const deltas: StatEffects = {};
  let next: GameState = {
    ...s,
    usedToday: { ...s.usedToday, [action.id]: (s.usedToday[action.id] ?? 0) + 1 },
    lastUsedAt: { ...s.lastUsedAt, [objectId]: s.minute },
  };
  next = payCost(next, cost, deltas);

  let extra = "";
  if (action.work) {
    const key = action.work.key === "auto" ? currentTaskKey(next) : action.work.key;
    if (key) {
      const gain = workGain(action.work.base, next.stats.energy, next.todayFlags.includes("planned"));
      next = { ...next, progress: { ...next.progress, [key]: Math.min(100, (next.progress[key] ?? 0) + gain) } };
      extra = ` MVP +${gain}% (now ${next.progress[key]}%).`;
      if (next.stats.energy < 25) extra += " You're running on fumes: a break would help.";
    }
  }
  const applied = applyOutcome(next, outcome, objectId, action.id, label, extra, rng.next, deltas);
  next = applied.state;

  if (!next.pendingEvent && !outcome.endDay && next.phase === "playing") {
    const follow = CHALLENGES.find((c) => c.trigger.kind === "afterAction" && c.trigger.actionId === action.id && canFire(next, c) && rng.next() < (c.trigger.chance ?? 1));
    if (follow) next = raiseEvent(next, follow.id);
  }
  if (outcome.endDay && next.phase === "playing") next = endDay(next);
  return { state: { ...next, seed: rng.seed() }, result: applied.result };
}

function payCost(s: GameState, cost: Cost, deltas: StatEffects): GameState {
  const effects: StatEffects = {};
  if (cost.cash) effects.cash = -cost.cash;
  if (cost.energy) effects.energy = -cost.energy;
  const next = applyEffects(s, effects, deltas);
  return cost.cash ? { ...next, totalSpent: next.totalSpent + cost.cash } : next;
}

/** Resolve the pending challenge with one of its choices. */
export function resolveEvent(s: GameState, choiceId: string): GameState {
  const c = s.pendingEvent ? CHALLENGE_BY_ID[s.pendingEvent] : undefined;
  if (!c) return s;
  const choice = choicesFor(c.choices, s).find((x) => x.id === choiceId);
  if (!choice || unaffordable(choice.cost, s)) return s;
  const rng = makeRng(s.seed);
  const deltas: StatEffects = {};
  let next: GameState = payCost({ ...s, pendingEvent: null }, choice.cost ?? {}, deltas);
  next = applyOutcome(next, choice.outcome, `event:${c.id}`, c.id, c.title, "", rng.next, deltas).state;
  if (!next.pendingEvent && c.followUpId) next = raiseEvent(next, c.followUpId);
  if (choice.outcome.endDay && next.phase === "playing") next = endDay(next);
  return { ...next, seed: rng.seed() };
}

// ---------------------------------------------------------------------------
// decisions: your department heads stop you with questions
// ---------------------------------------------------------------------------

export function isOnTeam(s: GameState, id: string): boolean {
  return EMPLOYEE_IDS.includes(id) && !s.team.quit.includes(id);
}

/** One person's mood: team morale nudged by how they feel about you. */
export function personalMood(s: GameState, id: string): number {
  return Math.max(0, Math.min(100, Math.round(s.stats.morale + (s.relationships[id] ?? 0) / 2)));
}

function decisionEligible(s: GameState, d: Decision): boolean {
  if (!isOnTeam(s, d.employeeId)) return false;
  const last = s.answered[d.id];
  if (last !== undefined && (!d.repeatable || s.day - last < (d.cooldownDays ?? 1))) return false;
  if (s.deferredToday.includes(d.id)) return false;
  if (!meets(d.requires, s)) return false;
  return choicesFor(d.choices, s).length > 0;
}

/** The question this employee would ask right now, if any. */
export function nextDecisionFor(s: GameState, employeeId: string): Decision | null {
  if (s.phase !== "playing" || !s.startup) return null;
  if ((s.asksToday[employeeId] ?? 0) >= MAX_ASKS_PER_DAY) return null;
  const last = s.lastAsked[employeeId];
  if (last !== undefined && s.minute - last < ASK_COOLDOWN_MINUTES) return null;
  let best: Decision | null = null;
  for (const d of DECISIONS) {
    if (d.employeeId !== employeeId || !decisionEligible(s, d)) continue;
    if (!best || (d.priority ?? 0) > (best.priority ?? 0)) best = d;
  }
  return best;
}

/** Employees who have a question waiting for you. */
export function employeesWithQuestions(s: GameState): string[] {
  return EMPLOYEE_IDS.filter((id) => nextDecisionFor(s, id));
}

/** An employee stops you: their top question becomes the pending decision. */
export function openDecision(s: GameState, employeeId: string): GameState {
  if (s.pendingDecision || s.pendingEvent || s.phase !== "playing") return s;
  const d = nextDecisionFor(s, employeeId);
  return d ? { ...s, pendingDecision: d.id } : s;
}

/** Answer the pending decision. Costs are checked first; "not now" defers it. */
export function answerDecision(s: GameState, choiceId: string): { state: GameState; result: ActionResult | null } {
  const d = s.pendingDecision ? DECISION_BY_ID[s.pendingDecision] : undefined;
  if (!d || s.phase !== "playing") return { state: s, result: null };
  const choice = choicesFor(d.choices, s).find((x) => x.id === choiceId);
  if (!choice || unaffordable(choice.cost, s)) return { state: s, result: null };
  const rng = makeRng(s.seed);
  const deltas: StatEffects = {};
  const emp = d.employeeId;
  const deferred = !!choice.outcome.defer;
  let next: GameState = payCost({ ...s, pendingDecision: null }, choice.cost ?? {}, deltas);
  next = {
    ...next,
    asksToday: { ...next.asksToday, [emp]: (next.asksToday[emp] ?? 0) + 1 },
    lastAsked: { ...next.lastAsked, [emp]: s.minute },
    ...(deferred ? { deferredToday: [...next.deferredToday, d.id] } : { answered: { ...next.answered, [d.id]: s.day }, answeredToday: next.answeredToday + 1 }),
  };
  const outcome: ActionOutcome = deferred ? choice.outcome : { ...choice.outcome, decision: choice.outcome.decision ?? `${npcName(emp)} asked "${d.title}": ${choice.label}` };
  const applied = applyOutcome(next, outcome, `npc:${emp}`, d.id, `${npcName(emp)} · ${d.title}`, "", rng.next, deltas);
  next = applied.state;
  if (outcome.endDay && next.phase === "playing") next = endDay(next);
  return { state: { ...next, seed: rng.seed() }, result: applied.result };
}

/** Running and other small founder efforts. Never below zero. */
export function spendEnergy(s: GameState, n: number): GameState {
  if (s.phase !== "playing" || n <= 0) return s;
  return { ...s, stats: { ...s.stats, energy: Math.max(0, s.stats.energy - n) } };
}

/** Put the pending question away without answering (e.g. the day ended). */
export function dismissDecision(s: GameState): GameState {
  return s.pendingDecision ? { ...s, pendingDecision: null } : s;
}

function applyOutcome(
  s: GameState,
  outcome: ActionOutcome,
  objectId: string,
  actionId: string,
  label: string,
  extra: string,
  rng: Rng,
  deltas: StatEffects,
): { state: GameState; result: ActionResult } {
  const completed: string[] = [];
  let next = applyEffects(s, outcome.effects, deltas);
  const f = runFormula(outcome.dynamic, next, rng);
  next = applyEffects(next, f.effects, deltas);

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
  const progressAdds = { ...(outcome.progress ?? {}) };
  for (const [k, v] of Object.entries(f.progress ?? {})) progressAdds[k] = (progressAdds[k] ?? 0) + v;
  if (Object.keys(progressAdds).length) {
    const progress = { ...next.progress };
    for (const [k, v] of Object.entries(progressAdds)) {
      const key = k === "auto" ? currentTaskKey(next) : k;
      if (key) progress[key] = Math.max(0, Math.min(100, (progress[key] ?? 0) + v));
    }
    next = { ...next, progress };
  }
  if (outcome.count) next = { ...next, counters: bump(next.counters, outcome.count) };
  if (next.startup && (outcome.startup || f.startup)) {
    const { audienceFitDelta, extraBurnDelta, equitySoldDelta, ...patch } = outcome.startup ?? {};
    const st: Startup = { ...next.startup, ...patch, ...(f.startup ?? {}) };
    if (audienceFitDelta) st.audienceFit = Math.max(0, Math.min(1, st.audienceFit + audienceFitDelta));
    if (extraBurnDelta) st.extraBurn += extraBurnDelta;
    if (equitySoldDelta) st.equitySold += equitySoldDelta;
    next = { ...next, startup: st };
  }
  const setFlags = [...(outcome.setFlags ?? []), ...(f.setFlags ?? [])];
  if (setFlags.length) next = { ...next, flags: [...new Set([...next.flags, ...setFlags])] };
  if (outcome.clearFlags?.length) next = { ...next, flags: next.flags.filter((x) => !outcome.clearFlags!.includes(x)) };
  if (outcome.setTodayFlags?.length) next = { ...next, todayFlags: [...new Set([...next.todayFlags, ...outcome.setTodayFlags])] };
  if (outcome.salary) {
    const salaries = { ...next.team.salaries };
    for (const [id, v] of Object.entries(outcome.salary)) salaries[id] = Math.max(0, (salaries[id] ?? 0) + v);
    next = { ...next, team: { ...next.team, salaries } };
  }
  for (const id of outcome.startMissions ?? []) next = activateMission(next, id);
  if (outcome.decision) next = { ...next, decisions: [...next.decisions, { day: next.day, text: outcome.decision }] };

  const text = [outcome.text, f.note, extra.trim()].filter(Boolean).join(" ");
  const negative = Object.entries(deltas).some(([k, v]) => (v ?? 0) < 0 && k !== "cash" && k !== "energy");
  const positive = Object.values(deltas).some((v) => (v ?? 0) > 0);
  next = addLog(next, `${label}: ${text}`, negative && !positive ? "warning" : "info");
  next = checkMissions(next, deltas, completed);
  const trigger = outcome.triggerEventId ?? f.triggerEventId;
  if (trigger) next = raiseEvent(next, trigger);
  next = checkTimeEvents(next);
  if (next.minute >= HARD_STOP_MINUTE && !outcome.endDay && next.phase === "playing" && !next.pendingEvent) {
    next = addLog(next, "The co-working space closes. Bhumika turns off the lights.", "warning");
    next = endDay(next);
  }

  const result: ActionResult = {
    objectId,
    actionId,
    label,
    text,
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

export function formatDelta(k: StatKey, v: number): string {
  const sign = v > 0 ? "+" : "−";
  if (k === "cash" || k === "revenue") return `${STAT_LABELS[k]} ${sign}${formatINR(Math.abs(v))}`;
  return `${STAT_LABELS[k]} ${sign}${formatCount(Math.abs(v))}`;
}

export function formatDeltas(d: StatEffects): string {
  return (Object.entries(d) as [StatKey, number][])
    .filter(([, v]) => v)
    .map(([k, v]) => formatDelta(k, v))
    .join(", ");
}

/** End the working day: overnight money and growth, endings, the report. */
export function endDay(s: GameState): GameState {
  if (!s.startup || s.phase !== "playing") return s;
  const rng = makeRng(s.seed ^ (s.day * 104729));
  const r = rng.next;
  const deltas: StatEffects = {};
  const overnight: string[] = [];
  let next: GameState = { ...s, pendingEvent: null, pendingDecision: null, scheduled: null };

  // money: revenue in, burn out (both are monthly figures spread per day)
  const burn = burnOf(next);
  const revenueMonthly = mrrOf(next);
  const dailyBurn = Math.round(burn / 30);
  const dailyRevenue = Math.round(revenueMonthly / 30);
  next = applyEffects(next, { cash: dailyRevenue - dailyBurn, revenue: dailyRevenue }, deltas);
  next = { ...next, totalSpent: next.totalSpent + dailyBurn };
  overnight.push(`Salaries and costs: −${formatINR(dailyBurn)} (${formatINR(burn)}/month ÷ 30, payroll ${formatINR(payrollOf(next))}).`);
  if (dailyRevenue > 0) overnight.push(`Subscriptions: +${formatINR(dailyRevenue)} from ${next.stats.customers} paying customer${next.stats.customers === 1 ? "" : "s"}.`);

  // growth and churn, once the product is live
  if (isLaunched(next) && next.startup) {
    const { quality, reputation, users, customers } = next.stats;
    const fit = next.startup.audienceFit;
    const organic = probRound(users * 0.012 * (quality / 60) * (0.5 + reputation / 100) + (reputation / 30) * fit, r);
    const lostUsers = quality < 40 ? probRound(users * ((40 - quality) / 700), r) : 0;
    const converted = next.startup.price ? probRound((users - customers) * 0.004 * fit * (quality / 50) * priceFactor(next), r) : 0;
    const lostCustomers = quality < 45 ? probRound(customers * ((45 - quality) / 400), r) : 0;
    const wear = Math.min(4, 1 + Math.floor(users / 150));
    next = applyEffects(next, { users: organic - lostUsers, customers: converted - lostCustomers, quality: -wear }, deltas);
    overnight.push(`Users found new bugs: quality −${wear}.`);
    if (organic) overnight.push(`Word of mouth: +${organic} user${organic === 1 ? "" : "s"} (quality ${quality}, reputation ${reputation}).`);
    if (lostUsers) overnight.push(`Churn: −${lostUsers} user${lostUsers === 1 ? "" : "s"} gave up (quality under 40).`);
    if (converted) overnight.push(`${converted} user${converted === 1 ? "" : "s"} upgraded to paid on their own.`);
    if (lostCustomers) overnight.push(`${lostCustomers} paying customer${lostCustomers === 1 ? "" : "s"} cancelled (quality under 45).`);
  } else if (!isLaunched(next)) {
    overnight.push("Not launched yet: no users, no revenue, costs still running.");
  }

  // the team: morale reacts to how you lead, and unhappy people leave
  const teamNotes: string[] = [];
  let moraleDelta = 0;
  if (next.answeredToday === 0) {
    moraleDelta -= 3;
    teamNotes.push("Nobody got a decision out of you today: team morale −3.");
  }
  if (next.stats.energy < 20) {
    moraleDelta -= 2;
    teamNotes.push("The team saw you running on empty: morale −2.");
  }
  if (moraleDelta) next = applyEffects(next, { morale: moraleDelta }, deltas);
  if (next.stats.morale < 30) {
    next = applyEffects(next, { quality: -2 }, deltas);
    teamNotes.push("Low morale: sloppy work slipped through, quality −2.");
    const unhappy = EMPLOYEE_IDS.filter((id) => isOnTeam(next, id) && personalMood(next, id) < 20);
    const leaver = unhappy.find(() => r() < 0.4);
    if (leaver) {
      next = { ...next, team: { ...next.team, quit: [...next.team.quit, leaver] }, decisions: [...next.decisions, { day: next.day, text: `${npcName(leaver)} quit` }] };
      next = applyEffects(next, { morale: -5 }, deltas);
      teamNotes.push(`${npcName(leaver)} (${NPC_BY_ID[leaver]?.department}) resigned. Their salary stops, and so does their work. Morale −5.`);
      next = addLog(next, `${npcName(leaver)} quit. "I need a place where my work matters."`, "error");
    }
  } else if (next.stats.morale >= 75) {
    next = applyEffects(next, { quality: 1 }, deltas);
    teamNotes.push("A happy team does better work: quality +1.");
  }
  overnight.push(...teamNotes);

  next = checkMissions(next, deltas, []);
  const exhaustedDays = next.stats.energy < 10 ? next.exhaustedDays + 1 : 0;
  next = { ...next, exhaustedDays };

  const start = next.dayStartStats ?? next.stats;
  const statChanges: StatEffects = {};
  for (const k of STAT_KEYS) statChanges[k] = next.stats[k] - start[k];

  let ending: DailySummary["ending"];
  if (next.stats.cash <= 0) ending = { kind: "bankrupt", text: `Day ${next.day}: the bank balance hits ${formatINR(0)}. Harsh closes the ledger gently. ${next.startup!.name} is out of runway.` };
  else if (exhaustedDays >= 3) ending = { kind: "burnout", text: "Three nights running on empty. You can't get out of bed. Burnout ends the campaign: the team needed a founder, not a martyr." };
  else if (next.day >= CAMPAIGN_DAYS) ending = { kind: "campaign", text: `You kept the company alive for all ${CAMPAIGN_DAYS} days. Time to see what you built.` };

  const snapshot: DaySnapshot = { day: next.day, cash: next.stats.cash, users: next.stats.users, customers: next.stats.customers, revenue: next.stats.revenue, energy: next.stats.energy, quality: next.stats.quality, reputation: next.stats.reputation, morale: next.stats.morale };
  const completedToday = next.log.filter((l) => l.day === next.day && l.tone === "success" && l.text.includes("cleared")).map((l) => l.text.split(" cleared")[0]);
  const summary: DailySummary = {
    day: next.day,
    completedMissions: completedToday,
    failedMissions: [],
    statChanges,
    overnight,
    keyDecisions: next.decisions.filter((d) => d.day === next.day).map((d) => d.text),
    nextDayPrompt: dayPlan(next.day).nextDayPrompt,
    ending,
  };
  next = addLog(next, `Day ${next.day} closed. ${overnight[0]}`, ending ? "error" : "info");
  return { ...next, phase: "summary", summary, history: [...next.history.filter((h) => h.day !== snapshot.day), snapshot], lastResult: null };
}

/** Overnight energy recovery: rest helps, working late hurts. */
export function overnightEnergy(s: GameState): number {
  let gain = 40;
  if (s.todayFlags.includes("rest")) gain += 25;
  if (s.todayFlags.includes("late")) gain -= 15;
  return gain;
}

export function nextDay(s: GameState): GameState {
  if (s.phase !== "summary" || s.summary?.ending) return s;
  const gain = overnightEnergy(s);
  const deltas: StatEffects = {};
  const rested = applyEffects(s, { energy: gain }, deltas);
  return startDay(rested, s.day + 1);
}

/** After an ending, open the founder report. */
export function openReport(s: GameState): GameState {
  if (s.phase !== "summary" || !s.summary?.ending) return s;
  return { ...s, phase: "report" };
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
