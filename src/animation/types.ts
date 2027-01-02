/**
 * Animation instruction contract.
 *
 * The mapping layer (events/mapping) converts a normalized DevEvent into an
 * AnimationInstruction made only of data. The engine's AnimationManager is the
 * only code that knows how to perform these instructions. This keeps provider
 * payloads, event semantics and rendering fully decoupled.
 */
import type { DevEventType } from "@/events/types";

export type Dir = "down" | "up" | "left" | "right";

export type Pose =
  | "idle"
  | "walk"
  | "run"
  | "sit"
  | "type"
  | "talk"
  | "cheer"
  | "alert"
  | "investigate"
  | "think"
  | "approve"
  | "present";

export type EmoteIcon =
  | "alert"
  | "question"
  | "check"
  | "heart"
  | "star"
  | "dots"
  | "coffee"
  | "idea"
  | "cross"
  | "music";

/** Named points of interest in the office (see engine/world/officeLayout). */
export type PoiId =
  | "branchBoard"
  | "activityBoard"
  | "reviewScreen"
  | "reviewTable"
  | "issueBoard"
  | "meetingSofa"
  | "serverRacks"
  | "serverConsole"
  | "coffee"
  | "huddle"
  | "lounge"
  | "pairing"
  | "aiTerminal"
  | "myDesk"
  | "exitDoor"
  | "receptionDesk"
  | "waitingArea"
  | "awardsShelf"
  | "auditoriumScreen"
  | "auditoriumPosters"
  | "resumeTable"
  | "socialWall"
  | "trophyCase"
;

export type RoomId = "review" | "devfloor" | "meeting" | "lounge" | "server" | "reception" | "auditorium";

export type WorldTarget =
  | { kind: "poi"; id: PoiId; slot?: number }
  | { kind: "desk"; actorId: string }
  | { kind: "actor"; actorId: string }
  | { kind: "room"; id: RoomId };

export type Tone = "info" | "success" | "warning" | "error";

export type ScriptStep =
  | { op: "walk"; to: WorldTarget; status?: string }
  | { op: "pose"; pose: Pose; ms: number; face?: Dir; status?: string }
  | { op: "say"; text: string; ms?: number; tone?: Tone }
  | { op: "emote"; icon: EmoteIcon; ms?: number }
  | { op: "effect"; effect: WorldEffect }
  | { op: "wait"; ms: number }
  | { op: "monitor"; state: "error" | "normal" }
  | { op: "returnToDesk"; status?: string };

export type WorldEffect =
  | { type: "branch.commit"; repoId: string; branch: string; sha: string; message: string; actorId: string }
  | { type: "branch.merge"; repoId: string; branch: string; prNumber: number; actorId: string }
  | { type: "branch.conflict"; repoId: string; branch: string; prNumber: number }
  | { type: "review.show"; repoId: string; prNumber: number; title: string; state: "open" | "approved" | "merged" | "conflict"; actorId: string }
  | { type: "issues.add"; repoId: string; number: number; title: string }
  | { type: "issues.remove"; repoId: string; number: number }
  | { type: "server.status"; status: "failure" | "success"; label: string }
  | { type: "alert"; at: WorldTarget; text: string; tone: Tone; ms: number }
  | { type: "confetti"; at: WorldTarget }
  | { type: "crowd"; pose?: Pose; emote?: EmoteIcon; count: number; ms: number; excludeIds: string[]; near?: WorldTarget }
  | { type: "activity.push"; eventId: string; text: string; tone: Tone; actorId: string }
  | { type: "highlight"; at: WorldTarget; tone: Tone; ms: number };

export interface ActorScript {
  actorId: string;
  steps: ScriptStep[];
}

export interface AnimationInstruction {
  eventId: string;
  /** Office event type, or "game_action" for the player's own actions. */
  eventType: DevEventType | "game_action";
  /** Effects fired as soon as the instruction is played. */
  effects: WorldEffect[];
  /** Per-character step sequences, queued behind any current work. */
  scripts: ActorScript[];
  /** Where the event visually "happens" (used for highlight and focus). */
  focus: WorldTarget;
}
