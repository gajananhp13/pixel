/**
 * Normalized development event contract.
 *
 * Every source (the Phase 1 mock simulator, a Phase 2 GitHub webhook relay,
 * a replay of stored events) must produce this shape. Nothing downstream
 * (feed, notifications, animation mapping) ever sees a raw provider payload.
 */

export const DEV_EVENT_TYPES = [
  "commit_pushed",
  "pr_opened",
  "pr_approved",
  "pr_merged",
  "merge_conflict",
  "issue_created",
  "issue_closed",
  "ci_success",
  "ci_failure",
] as const;

export type DevEventType = (typeof DEV_EVENT_TYPES)[number];

/** Where an event came from. Phase 1 only produces "mock" and "replay". */
export type EventOrigin = "mock" | "replay" | "github";

export type EventStatus =
  | "success"
  | "failure"
  | "open"
  | "approved"
  | "merged"
  | "conflict"
  | "closed";

export interface EventRef {
  kind: "commit" | "pull_request" | "issue" | "workflow_run";
  /** Commit SHA, PR/issue number as string, or workflow run id. */
  id: string;
  number?: number;
  /** Link to the provider resource. Mock events have no real URL. */
  url?: string;
}

export interface DevEvent {
  id: string;
  type: DevEventType;
  repoId: string;
  /** Developer id of the person who caused the event. */
  actorId: string;
  /** ISO-8601 timestamp. */
  timestamp: string;
  /** Short human summary: commit message, PR title, issue title, workflow name. */
  title: string;
  branch?: string;
  ref?: EventRef;
  status?: EventStatus;
  /** Other people involved, e.g. the reviewer of an approval or the PR author. */
  relatedActorIds?: string[];
  metadata?: Record<string, string | number | boolean>;
  origin: EventOrigin;
}

/** How a published event should be treated by subscribers. */
export type PublishMode =
  /** A new event happening now: show in feed, notify and animate. */
  | "live"
  /** Backfilled history: show in feed only, no notification or animation. */
  | "historical"
  /** Re-played from history: animate only, never re-added to the feed. */
  | "replay";

export interface PublishContext {
  mode: PublishMode;
  /** True when a user explicitly triggered the event from the UI. */
  manual?: boolean;
}

export type EventListener = (event: DevEvent, ctx: PublishContext) => void;

/**
 * Anything that can feed events into the EventManager.
 * Phase 2 adds a WebSocket-backed source implementing the same interface.
 */
export interface DevEventSource {
  readonly id: string;
  readonly origin: EventOrigin;
  attach(publish: (event: DevEvent, ctx?: Partial<PublishContext>) => void): void;
  start(): void;
  stop(): void;
  isRunning(): boolean;
}

/** Office meaning of each event type (the type ids stay stable for the event contract). */
export const EVENT_LABELS: Record<DevEventType, string> = {
  commit_pushed: "Work update",
  pr_opened: "Approval requested",
  pr_approved: "Approved",
  pr_merged: "Delivered to client",
  merge_conflict: "Scope clash",
  issue_created: "Notice pinned",
  issue_closed: "Notice resolved",
  ci_success: "Systems back up",
  ci_failure: "Systems down",
};

export type EventCategory = "commits" | "prs" | "issues" | "ci";

export const EVENT_CATEGORY: Record<DevEventType, EventCategory> = {
  commit_pushed: "commits",
  pr_opened: "prs",
  pr_approved: "prs",
  pr_merged: "prs",
  merge_conflict: "prs",
  issue_created: "issues",
  issue_closed: "issues",
  ci_success: "ci",
  ci_failure: "ci",
};

export type Severity = "info" | "success" | "warning" | "error";

export const EVENT_SEVERITY: Record<DevEventType, Severity> = {
  commit_pushed: "info",
  pr_opened: "info",
  pr_approved: "success",
  pr_merged: "success",
  merge_conflict: "error",
  issue_created: "warning",
  issue_closed: "success",
  ci_success: "success",
  ci_failure: "error",
};
