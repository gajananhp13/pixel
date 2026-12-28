import type { Dir, EmoteIcon, Pose, ScriptStep, Tone, WorldEffect } from "@/animation/types";
import type { Developer } from "@/data/types";

export interface QueuedStep {
  step: ScriptStep;
  ambient: boolean;
  onEffect?: (effect: WorldEffect) => void;
}

export interface Waypoint {
  x: number;
  y: number;
}

/** Diagonal facing while moving (sprites draw a three-quarter view). */
export type Diag = "none" | "dl" | "dr" | "ul" | "ur";

export type Running =
  | {
      kind: "walk";
      points: Waypoint[];
      index: number;
      arrive: { face: Dir; sitAt?: string };
      ambient: boolean;
    }
  | { kind: "timed"; until: number; ambient: boolean }
  | null;

/** A developer avatar in the world. Plain state; CharacterManager drives it. */
export class Character {
  readonly id: string;
  readonly dev: Developer;
  x = 0;
  y = 0;
  dir: Dir = "up";
  /** Set while moving diagonally; overrides `dir` for the sprite. */
  diag: Diag = "none";
  /** Player is holding Shift. */
  sprinting = false;
  /** Persistent marker over the head (e.g. "!" when they have a question). */
  marker: EmoteIcon | null = null;
  pose: Pose = "type";
  /** Accumulated animation time for the current pose (seconds). */
  animTime = 0;
  /** Vertical jump offset in px (celebrations). */
  jump = 0;
  seatedAt: string | null = null;
  queue: QueuedStep[] = [];
  running: Running = null;
  bubble: { text: string; tone: Tone; until: number } | null = null;
  emote: { icon: EmoteIcon; until: number; start: number } | null = null;
  status = "Working at desk";
  monitor: "normal" | "error" = "normal";
  highlightUntil = 0;
  nextAmbientAt = 0;
  /** Points of interest slot this character currently holds. */
  slotKey: string | null = null;
  /** True while the character executes steps that came from a real event. */
  eventBusy = false;
  blinkAt = 0;

  constructor(dev: Developer) {
    this.id = dev.id;
    this.dev = dev;
  }

  setPose(pose: Pose) {
    if (this.pose !== pose) {
      this.pose = pose;
      this.animTime = 0;
    }
  }

  get isSeated() {
    return this.seatedAt !== null;
  }

  get busy() {
    return this.running !== null || this.queue.length > 0;
  }
}
