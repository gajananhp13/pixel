/**
 * Solo Founder Simulator game data contracts. Pure types: the mock data in
 * game/data follows them, and a bot "brain" (AI later) can fill the same shapes.
 */
import type { EmoteIcon, Pose, RoomId, WorldTarget } from "@/animation/types";

/**
 * Founder stats. energy, quality, reputation and team morale are 0-100; cash and revenue
 * are rupees; users, customers and waitlist are head counts.
 */
export type StatKey = "cash" | "energy" | "quality" | "reputation" | "users" | "customers" | "waitlist" | "revenue" | "morale";
export type StatEffects = Partial<Record<StatKey, number>>;
export type Stats = Record<StatKey, number>;

/** Values a requirement or objective can read: stats plus derived numbers. */
export type MetricKey = StatKey | "mrr" | "monthlyBurn" | "runwayDays" | "level" | "mvp";

/** Behaviour counters: they feed the founder personality and the final report. */
export type CounterKey =
  | "featuresBuilt"
  | "vanityFeatures"
  | "bugsFixed"
  | "updatesShipped"
  | "userTalks"
  | "campaigns"
  | "adSpend"
  | "salesPushes"
  | "pivots"
  | "experiments"
  | "pitches"
  | "networking"
  | "breaks"
  | "lateNights"
  | "chai"
  | "botTasks"
  | "contractors";
export type Counters = Partial<Record<CounterKey, number>>;

export interface StartupIdea {
  id: string;
  name: string;
  pitch: string;
  /** Who might buy it. fit (0-1) is hidden from the player. */
  audiences: { id: string; label: string; fit: number; hint: string }[];
  /** Suggested monthly price in ₹. */
  basePrice: number;
  /** How crowded the market is (0-1): more noise means marketing reaches fewer people. */
  competition: number;
}

export interface Startup {
  founderName: string;
  name: string;
  ideaId: string;
  audienceId: string | null;
  /** 0-1, hidden: how well the chosen audience fits the idea. */
  audienceFit: number;
  /** ₹ per paying customer per month (0 until pricing is chosen). */
  price: number;
  /** Extra monthly costs on top of the base burn (contractors, tools). */
  extraBurn: number;
  /** Multiplier on hosting costs (optimising lowers it). */
  hostingFactor: number;
  /** Day the product launched, if it has. */
  launchedOnDay: number | null;
  /** Equity sold to investors, percent. */
  equitySold: number;
}

export interface NpcScheduleEntry {
  from: number; // minutes since midnight
  to: number;
  roomId: RoomId;
  activity: string;
}

/** A bot in the office. Scripted today; `brain` names the provider that will voice it. */
export interface NpcProfile {
  npcId: string;
  name: string;
  role: string;
  personality: string;
  currentRoomId: RoomId;
  schedule: NpcScheduleEntry[];
  relationshipScore: number;
  dialogueSetId: string;
  /** What this bot helps with, shown in the Bots page. */
  helpsWith: string;
  /** "scripted" for now; an AI provider id later. */
  brain: "scripted" | string;
  /** Lines it says when greeted (the scripted brain picks one). */
  greetings: string[];
  /** On the payroll (one of the 10 employees). */
  employee?: boolean;
  /** Department this employee heads. */
  department?: string;
  /** Monthly salary, ₹. */
  salary?: number;
  /** Not in the office: only speaks in events (calls, visits). */
  offsite?: boolean;
  /** What they're busy with at their desk (mock status lines). */
  workLines?: string[];
}

/** Conditions that gate an action, a choice or a challenge. */
export interface Requirement {
  flags?: string[];
  notFlags?: string[];
  /** Flags set earlier today (reset every morning). */
  todayFlags?: string[];
  notTodayFlags?: string[];
  missionActive?: string;
  minDay?: number;
  maxDay?: number;
  minTime?: number;
  maxTime?: number;
  /** Task progress at least this much. */
  progressAtLeast?: Record<string, number>;
  /** Task progress below this. */
  progressBelow?: Record<string, number>;
  /** Stat or derived-value ranges (inclusive). */
  metrics?: Partial<Record<MetricKey, { min?: number; max?: number }>>;
  /** Only for this startup idea. */
  idea?: string;
}

/** Spend checked before an action runs: you cannot pay with money you don't have. */
export interface Cost {
  cash?: number;
  energy?: number;
}

export interface ActionOutcome {
  /** Result line shown to the player. */
  text: string;
  /** Line the founder says in the world. */
  say?: string;
  /** Line the bot says back. */
  npcSay?: string;
  effects?: StatEffects;
  /** Named formula in game/formulas.ts: adds effects that depend on the current state. */
  dynamic?: string;
  relationships?: Record<string, number>;
  /** Game minutes the action takes. */
  minutes?: number;
  /** Permanent flags. */
  setFlags?: string[];
  clearFlags?: string[];
  /** Flags that only last until the end of the day. */
  setTodayFlags?: string[];
  /** Task progress: key -> amount ("auto" = current level's task). */
  progress?: Record<string, number>;
  /** Behaviour counters to bump. */
  count?: Counters;
  /** Startup fields to change (pricing, audience…). */
  startup?: Partial<Pick<Startup, "audienceId" | "audienceFit" | "price" | "extraBurn" | "hostingFactor">> & { audienceFitDelta?: number; extraBurnDelta?: number; equitySoldDelta?: number };
  /** Missions started by this outcome. */
  startMissions?: string[];
  /** Challenge to raise right after. */
  triggerEventId?: string;
  /** Decision worth remembering in the reports. */
  decision?: string;
  pose?: Pose;
  emote?: EmoteIcon;
  /** Ends the working day. */
  endDay?: boolean;
  /** Monthly salary changes, ₹, by employee id (raises, cuts). */
  salary?: Record<string, number>;
  /** Decision answers only: ask again later instead of closing the question. */
  defer?: boolean;
}

export interface Choice {
  id: string;
  label: string;
  /** Short "likely effect" line shown under the label. */
  hint?: string;
  cost?: Cost;
  requires?: Requirement;
  outcome: ActionOutcome;
}

export interface GameAction {
  id: string;
  label: string;
  hint?: string;
  requires?: Requirement;
  cost?: Cost;
  /** Only once per day. */
  oncePerDay?: boolean;
  /** At most this many times per day (shared across every place that offers it). */
  maxPerDay?: number;
  /** Prompt shown above the choices. */
  prompt?: string;
  outcome?: ActionOutcome;
  choices?: Choice[];
  /** Random variety: one outcome is picked when the action has no choices. */
  variants?: ActionOutcome[];
  /** Energy-scaled task work: adds progress based on the founder's energy. */
  work?: { key: string; base: number };
  /** When set, the action stays visible (disabled) with this reason while its requirements aren't met. */
  lockedHint?: string;
}

export type InteractionType = "desk" | "talk" | "meeting" | "break" | "read" | "inspect" | "approval" | "exit" | "helpdesk";

export interface MapInteraction {
  /** Selection key: "poi:<id>" for objects, "npc:<id>" for bots. */
  objectId: string;
  roomId: RoomId;
  objectType: string;
  displayName: string;
  interactionType: InteractionType;
  /** Where the founder stands to perform it. */
  target: WorldTarget;
  availableActions: GameAction[];
  /** Minutes before the same object can be used again. */
  cooldown?: number;
}

export interface MissionObjective {
  id: string;
  label: string;
  flag?: string;
  progress?: { key: string; target: number };
  metric?: { key: MetricKey; atLeast: number };
}

/** A level (startup stage) or a side task. */
export interface Mission {
  missionId: string;
  title: string;
  description: string;
  category: "level" | "side";
  /** Level number for level missions (1-7). */
  level?: number;
  /** Stage the startup reaches when this level is cleared. */
  unlocksStage?: string;
  objective: string;
  objectives: MissionObjective[];
  /** Day number and minute of that day. */
  deadline: { day: number; minute: number } | null;
  status: "locked" | "active" | "completed" | "failed";
  successEffects: StatEffects;
  failureEffects: StatEffects;
  reward: string;
  /** Mission that starts when this one completes. */
  next?: string;
  /** Bot who hands out the task. */
  giverId?: string;
  optional?: boolean;
}

export type ChallengeCategory = "product" | "finance" | "marketing" | "customers" | "investors" | "life";

export type EventTrigger =
  | { kind: "afterAction"; actionId: string; chance?: number }
  | { kind: "time"; atMinute: number; day?: number; minDay?: number; maxDay?: number }
  /** Daily pool: at most one random challenge per day is scheduled each morning. */
  | { kind: "random"; weight?: number }
  | { kind: "manual" };

/** Data-driven challenge: a situation with choices and consequences. */
export interface Challenge {
  id: string;
  title: string;
  category: ChallengeCategory;
  description: string;
  trigger: EventTrigger;
  requires?: Requirement;
  speakerId?: string;
  choices: Choice[];
  followUpId?: string;
  /** Fires at most once per campaign. */
  oncePerGame?: boolean;
  /** Days before it can fire again. */
  cooldownDays?: number;
}

/** A question one of your department heads stops you with. */
export interface Decision {
  id: string;
  /** Employee who asks. */
  employeeId: string;
  title: string;
  /** What they say to you. */
  question: string;
  requires?: Requirement;
  /** Higher asks first (level-critical questions are 10+). */
  priority?: number;
  /** Can come back on a later day after being answered. */
  repeatable?: boolean;
  /** Days before a repeatable decision comes back. */
  cooldownDays?: number;
  choices: Choice[];
}

export interface DayPlan {
  day: number;
  title: string;
  objective: string;
  nextDayPrompt: string;
}

export interface DailySummary {
  day: number;
  completedMissions: string[];
  failedMissions: string[];
  statChanges: StatEffects;
  /** Overnight money movements and growth, explained. */
  overnight: string[];
  keyDecisions: string[];
  nextDayPrompt: string;
  ending?: { kind: "bankrupt" | "burnout" | "campaign"; text: string };
}

export interface LogEntry {
  id: string;
  day: number;
  minute: number;
  text: string;
  tone: "info" | "success" | "warning" | "error";
}
