/**
 * Lala Office game data contracts. Pure types: the mock data in game/data
 * follows them today, an API can return the same shapes later.
 */
import type { EmoteIcon, Pose, RoomId, WorldTarget } from "@/animation/types";

export type StatKey = "mentalHealth" | "energy" | "productivity" | "bossReputation" | "salarySatisfaction";
export type StatEffects = Partial<Record<StatKey, number>>;
export type Stats = Record<StatKey, number>;

export interface Company {
  companyId: string;
  name: string;
  tagline: string;
  founderName: string;
  officeHours: { start: number; end: number }; // minutes since midnight
  salaryDay: number; // game day salary is "due"
  cultureTraits: string[];
  currentDay: number;
}

export interface PlayerEmployee {
  employeeId: string;
  name: string;
  designation: string;
  joiningDay: number;
  salary: number; // ₹ per month
  stats: Stats;
  currentMissionId: string | null;
}

export interface NpcScheduleEntry {
  from: number; // minutes since midnight
  to: number;
  roomId: RoomId;
  activity: string;
}

export interface NpcProfile {
  npcId: string;
  name: string;
  role: string;
  personality: string;
  currentRoomId: RoomId;
  schedule: NpcScheduleEntry[];
  relationshipScore: number;
  dialogueSetId: string;
}

/** Conditions that gate an action, a choice or an event. */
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
  /** Task progress at least this much (0-100). */
  progressAtLeast?: Record<string, number>;
}

export interface ActionOutcome {
  /** Result line shown to the player. */
  text: string;
  /** Line the NPC (or player) says in the world. */
  say?: string;
  npcSay?: string;
  effects?: StatEffects;
  relationships?: Record<string, number>;
  /** Game minutes the action takes. */
  minutes?: number;
  /** Permanent flags. */
  setFlags?: string[];
  /** Flags that only last until the end of the day. */
  setTodayFlags?: string[];
  /** Task progress: key -> amount. */
  progress?: Record<string, number>;
  /** Missions started by this outcome. */
  startMissions?: string[];
  /** Workplace event to raise right after. */
  triggerEventId?: string;
  /** Decision worth remembering in the end-of-day report. */
  decision?: string;
  pose?: Pose;
  emote?: EmoteIcon;
  /** Ends the working day. */
  endDay?: boolean;
}

export interface Choice {
  id: string;
  label: string;
  requires?: Requirement;
  outcome: ActionOutcome;
}

export interface GameAction {
  id: string;
  label: string;
  hint?: string;
  requires?: Requirement;
  /** Only once per day. */
  oncePerDay?: boolean;
  /** Prompt shown above the choices. */
  prompt?: string;
  outcome?: ActionOutcome;
  choices?: Choice[];
  /** Random variety: one outcome is picked when the action has no choices. */
  variants?: ActionOutcome[];
  /** Energy-scaled task work: adds progress based on the player's energy. */
  work?: { key: string; base: number };
}

export type InteractionType = "desk" | "talk" | "meeting" | "break" | "read" | "inspect" | "approval" | "exit" | "helpdesk";

export interface MapInteraction {
  /** Selection key: "poi:<id>" for objects, "npc:<id>" for people. */
  objectId: string;
  roomId: RoomId;
  objectType: string;
  displayName: string;
  interactionType: InteractionType;
  /** Where the player walks to perform it. */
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
}

export interface Mission {
  missionId: string;
  title: string;
  description: string;
  category: "onboarding" | "task" | "politics" | "survival";
  objective: string;
  objectives: MissionObjective[];
  /** Day number and minute of that day. */
  deadline: { day: number; minute: number } | null;
  status: "locked" | "active" | "completed" | "failed";
  successEffects: StatEffects;
  failureEffects: StatEffects;
  reward: string;
  optional?: boolean;
}

export type EventTrigger =
  | { kind: "afterAction"; actionId: string; chance?: number }
  | { kind: "time"; atMinute: number; day?: number; minDay?: number }
  | { kind: "manual" };

export interface WorkplaceEvent {
  eventId: string;
  trigger: EventTrigger;
  requires?: Requirement;
  title: string;
  speakerId?: string;
  scenario: string;
  choices: Choice[];
  followUpEventId?: string;
  oncePerGame?: boolean;
}

export interface DayPlan {
  day: number;
  title: string;
  objective: string;
  missions: string[];
  nextDayPrompt: string;
}

export interface DailySummary {
  day: number;
  completedMissions: string[];
  failedMissions: string[];
  statChanges: StatEffects;
  salaryStatus: string;
  keyDecisions: string[];
  nextDayPrompt: string;
  ending?: { kind: "burnout" | "fired" | "survived"; text: string };
}

export interface LogEntry {
  id: string;
  minute: number;
  text: string;
  tone: "info" | "success" | "warning" | "error";
}
