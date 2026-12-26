/**
 * MOCK EVENT SOURCE — Phase 1 simulator.
 *
 * Produces normalized DevEvents with a small amount of state so that the
 * activity stays coherent (approvals and merges refer to PRs that were opened,
 * closed issues existed, CI runs follow commits). Phase 2 swaps this for a
 * WebSocket source fed by verified GitHub webhooks; nothing downstream changes.
 */
import type { DevEvent, DevEventSource, DevEventType, PublishContext } from "../types";
import type { IssueSummary, PullRequestSummary, RepoSnapshot } from "@/data/types";
import { MOCK_TEAM, TEAM_BY_ID } from "@/data/mock/team";
import { MOCK_REPOSITORIES, REPO_BY_ID } from "@/data/mock/repositories";
import {
  BRANCH_PREFIXES,
  CI_FAILURE_REASONS,
  COMMIT_MESSAGES,
  ISSUE_TITLES,
  PR_TITLES,
  WORKFLOWS,
} from "@/data/mock/content";

export type MockPullRequest = PullRequestSummary;
export type MockIssue = IssueSummary;
export type { RepoSnapshot };

interface RepoState extends RepoSnapshot {
  nextNumber: number;
}

const WEIGHTS: [DevEventType, number][] = [
  ["commit_pushed", 30],
  ["pr_opened", 12],
  ["pr_approved", 10],
  ["pr_merged", 9],
  ["merge_conflict", 5],
  ["issue_created", 9],
  ["issue_closed", 7],
  ["ci_success", 11],
  ["ci_failure", 6],
];

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28);

export interface TriggerOptions {
  actorId?: string;
  repoId?: string;
}

export class MockEventSource implements DevEventSource {
  readonly id = "mock-simulator";
  readonly origin = "mock" as const;

  private publish: (event: DevEvent, ctx?: Partial<PublishContext>) => void = () => {};
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private speed = 1;
  private baseIntervalMs = 7000;
  private repoScope: string | null = null;
  private counter = 0;
  private repos = new Map<string, RepoState>();
  private snapshotListeners = new Set<() => void>();
  private version = 0;

  constructor() {
    for (const repo of MOCK_REPOSITORIES) {
      const state: RepoState = {
        repoId: repo.id,
        pullRequests: [],
        issues: [],
        ci: { status: "success", workflow: "CI / build-and-test" },
        branches: [...repo.baseline.branches],
        nextNumber: 100 + Math.floor(Math.random() * 80),
      };
      const devs = this.devsFor(repo.id);
      for (let i = 0; i < repo.baseline.openPRs; i++) {
        const author = pick(devs);
        const title = PR_TITLES[(i * 3 + repo.id.length) % PR_TITLES.length];
        state.pullRequests.push({
          number: state.nextNumber++,
          repoId: repo.id,
          title,
          branch: `task/${slug(title.replace(/^Approval: /, ""))}`,
          authorId: author.id,
          state: "open",
          openedAt: new Date(Date.now() - (i + 2) * 3600_000).toISOString(),
        });
      }
      for (let i = 0; i < repo.baseline.openIssues; i++) {
        state.issues.push({
          number: state.nextNumber++,
          repoId: repo.id,
          title: ISSUE_TITLES[(i * 2 + repo.id.length) % ISSUE_TITLES.length],
          authorId: pick(devs).id,
          openedAt: new Date(Date.now() - (i + 5) * 3600_000).toISOString(),
        });
      }
      this.repos.set(repo.id, state);
    }
  }

  // ---- DevEventSource -----------------------------------------------------

  attach(publish: (event: DevEvent, ctx?: Partial<PublishContext>) => void) {
    this.publish = publish;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.schedule();
    this.bump();
  }

  stop() {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.bump();
  }

  isRunning() {
    return this.running;
  }

  // ---- controls -----------------------------------------------------------

  setSpeed(speed: number) {
    this.speed = Math.max(0.25, Math.min(8, speed));
    if (this.running) {
      if (this.timer) clearTimeout(this.timer);
      this.schedule();
    }
    this.bump();
  }

  getSpeed() {
    return this.speed;
  }

  setBaseInterval(ms: number) {
    this.baseIntervalMs = ms;
    if (this.running) {
      if (this.timer) clearTimeout(this.timer);
      this.schedule();
    }
  }

  /**
   * Optional hint used when picking a random developer: prefer people the
   * caller reports as free (e.g. not already acting out another event).
   */
  setAvailabilityHint(fn: ((actorId: string) => boolean) | null) {
    this.isAvailable = fn ?? (() => true);
  }

  private isAvailable: (actorId: string) => boolean = () => true;

  /** Limit generated events to one repository (null = all repositories). */
  setRepoScope(repoId: string | null) {
    this.repoScope = repoId;
  }

  /** Generate and publish one event of the requested type right now. */
  trigger(type: DevEventType, opts: TriggerOptions = {}): DevEvent | null {
    const event = this.generate(type, new Date(), opts);
    if (event) this.publish(event, { mode: "live", manual: true });
    return event;
  }

  /** Backfill `count` historical events spread over the past `hours`. */
  seedHistory(count: number, hours: number) {
    const now = Date.now();
    const times = Array.from({ length: count }, () => now - Math.random() * hours * 3600_000).sort((a, b) => a - b);
    for (const t of times) {
      const event = this.generate(this.randomType(), new Date(t), {});
      if (event) this.publish(event, { mode: "historical" });
    }
  }

  getSnapshot(repoId: string): RepoSnapshot | undefined {
    const s = this.repos.get(repoId);
    if (!s) return undefined;
    return {
      repoId: s.repoId,
      pullRequests: [...s.pullRequests],
      issues: [...s.issues],
      ci: { ...s.ci },
      branches: [...s.branches],
      lastCommit: s.lastCommit ? { ...s.lastCommit } : undefined,
    };
  }

  getAllSnapshots(): RepoSnapshot[] {
    return MOCK_REPOSITORIES.map((r) => this.getSnapshot(r.id)!).filter(Boolean);
  }

  /** Incremented whenever repo state or run state changes. */
  getVersion() {
    return this.version;
  }

  onChange(listener: () => void): () => void {
    this.snapshotListeners.add(listener);
    return () => {
      this.snapshotListeners.delete(listener);
    };
  }

  // ---- internals ----------------------------------------------------------

  private bump() {
    this.version++;
    for (const l of this.snapshotListeners) l();
  }

  private schedule() {
    const jitter = 0.6 + Math.random() * 0.8;
    const delay = (this.baseIntervalMs * jitter) / this.speed;
    this.timer = setTimeout(() => {
      if (!this.running) return;
      const event = this.generate(this.randomType(), new Date(), {});
      if (event) this.publish(event, { mode: "live" });
      this.schedule();
    }, delay);
  }

  private randomType(): DevEventType {
    const total = WEIGHTS.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    for (const [type, w] of WEIGHTS) {
      r -= w;
      if (r <= 0) return type;
    }
    return "commit_pushed";
  }

  private devsFor(repoId: string) {
    const devs = MOCK_TEAM.filter((d) => d.repoIds.includes(repoId));
    return devs.length ? devs : MOCK_TEAM;
  }

  private chooseRepo(opts: TriggerOptions): RepoState {
    const repoId =
      opts.repoId ??
      this.repoScope ??
      (opts.actorId ? pick(TEAM_BY_ID[opts.actorId]?.repoIds ?? [MOCK_REPOSITORIES[0].id]) : pick(MOCK_REPOSITORIES).id);
    return this.repos.get(repoId) ?? this.repos.get(MOCK_REPOSITORIES[0].id)!;
  }

  private chooseActor(repo: RepoState, opts: TriggerOptions, exclude?: string) {
    if (opts.actorId && TEAM_BY_ID[opts.actorId]) return TEAM_BY_ID[opts.actorId];
    const devs = this.devsFor(repo.repoId).filter((d) => d.id !== exclude);
    const pool = devs.length ? devs : MOCK_TEAM;
    const free = pool.filter((d) => this.isAvailable(d.id));
    return pick(free.length ? free : pool);
  }

  private newId() {
    this.counter++;
    return `mock-${Date.now().toString(36)}-${this.counter}-${hex(4)}`;
  }

  private ensureOpenPR(repo: RepoState, at: Date, authorId?: string): MockPullRequest {
    const candidates = repo.pullRequests.filter((p) => !authorId || p.authorId === authorId);
    if (candidates.length) return pick(candidates);
    const author = authorId ? TEAM_BY_ID[authorId] : this.chooseActor(repo, {});
    const title = pick(PR_TITLES);
    const pr: MockPullRequest = {
      number: repo.nextNumber++,
      repoId: repo.repoId,
      title,
      branch: `${pick(BRANCH_PREFIXES)}/${slug(title.replace(/^Approval: /, ""))}`,
      authorId: author.id,
      state: "open",
      openedAt: at.toISOString(),
    };
    repo.pullRequests.push(pr);
    if (!repo.branches.includes(pr.branch)) repo.branches.push(pr.branch);
    return pr;
  }

  private generate(type: DevEventType, at: Date, opts: TriggerOptions): DevEvent | null {
    const repo = this.chooseRepo(opts);
    const repoFull = REPO_BY_ID[repo.repoId]?.fullName ?? repo.repoId;
    const base = { id: this.newId(), repoId: repo.repoId, timestamp: at.toISOString(), origin: "mock" as const };
    let event: DevEvent | null = null;

    switch (type) {
      case "commit_pushed": {
        const actor = this.chooseActor(repo, opts);
        const ownPR = repo.pullRequests.find((p) => p.authorId === actor.id);
        const branch = ownPR && Math.random() < 0.6 ? ownPR.branch : Math.random() < 0.5 ? "main" : pick(repo.branches);
        const sha = hex(7);
        const message = pick(COMMIT_MESSAGES);
        repo.lastCommit = { sha, message, actorId: actor.id, at: base.timestamp };
        event = {
          ...base,
          type,
          actorId: actor.id,
          title: message,
          branch,
          ref: { kind: "commit", id: sha },
          metadata: { repo: repoFull, filesChanged: 1 + Math.floor(Math.random() * 9), additions: 5 + Math.floor(Math.random() * 180), deletions: Math.floor(Math.random() * 90) },
        };
        break;
      }
      case "pr_opened": {
        const actor = this.chooseActor(repo, opts);
        const title = pick(PR_TITLES);
        const pr: MockPullRequest = {
          number: repo.nextNumber++,
          repoId: repo.repoId,
          title,
          branch: `${pick(BRANCH_PREFIXES)}/${slug(title.replace(/^Approval: /, ""))}`,
          authorId: actor.id,
          state: "open",
          openedAt: base.timestamp,
        };
        repo.pullRequests.push(pr);
        if (!repo.branches.includes(pr.branch)) repo.branches.push(pr.branch);
        event = {
          ...base,
          type,
          actorId: actor.id,
          title,
          branch: pr.branch,
          status: "open",
          ref: { kind: "pull_request", id: String(pr.number), number: pr.number },
          metadata: { repo: repoFull },
        };
        break;
      }
      case "pr_approved": {
        // Actor is the reviewer; the PR belongs to someone else.
        const reviewer = this.chooseActor(repo, opts);
        const open = repo.pullRequests.filter((p) => p.authorId !== reviewer.id && p.state !== "approved");
        const pr = open.length ? pick(open) : this.ensureOpenPR(repo, at, this.chooseActor(repo, {}, reviewer.id).id);
        pr.state = "approved";
        pr.reviewerId = reviewer.id;
        event = {
          ...base,
          type,
          actorId: reviewer.id,
          title: pr.title,
          branch: pr.branch,
          status: "approved",
          relatedActorIds: [pr.authorId],
          ref: { kind: "pull_request", id: String(pr.number), number: pr.number },
          metadata: { repo: repoFull, author: pr.authorId },
        };
        break;
      }
      case "pr_merged": {
        const preferred = opts.actorId ? repo.pullRequests.filter((p) => p.authorId === opts.actorId) : repo.pullRequests.filter((p) => p.state === "approved");
        const pr = preferred.length ? pick(preferred) : this.ensureOpenPR(repo, at, opts.actorId);
        repo.pullRequests = repo.pullRequests.filter((p) => p !== pr);
        repo.branches = repo.branches.filter((b) => b !== pr.branch);
        event = {
          ...base,
          type,
          actorId: pr.authorId,
          title: pr.title,
          branch: pr.branch,
          status: "merged",
          relatedActorIds: pr.reviewerId ? [pr.reviewerId] : [],
          ref: { kind: "pull_request", id: String(pr.number), number: pr.number },
          metadata: { repo: repoFull, into: "main" },
        };
        break;
      }
      case "merge_conflict": {
        const pr = this.ensureOpenPR(repo, at, opts.actorId);
        pr.state = "conflict";
        const files = ["the client timeline", "the demo date", "the logo size", "the invoice format", "the weekend plan"];
        event = {
          ...base,
          type,
          actorId: pr.authorId,
          title: pr.title,
          branch: pr.branch,
          status: "conflict",
          ref: { kind: "pull_request", id: String(pr.number), number: pr.number },
          metadata: { repo: repoFull, conflictingFile: pick(files), base: "main" },
        };
        break;
      }
      case "issue_created": {
        const actor = this.chooseActor(repo, opts);
        const issue: MockIssue = { number: repo.nextNumber++, repoId: repo.repoId, title: pick(ISSUE_TITLES), authorId: actor.id, openedAt: base.timestamp };
        repo.issues.push(issue);
        event = {
          ...base,
          type,
          actorId: actor.id,
          title: issue.title,
          status: "open",
          ref: { kind: "issue", id: String(issue.number), number: issue.number },
          metadata: { repo: repoFull, label: pick(["bug", "enhancement", "flaky-test", "docs"]) },
        };
        break;
      }
      case "issue_closed": {
        const actor = this.chooseActor(repo, opts);
        let issue = repo.issues.length ? pick(repo.issues) : undefined;
        if (!issue) {
          issue = { number: repo.nextNumber++, repoId: repo.repoId, title: pick(ISSUE_TITLES), authorId: actor.id, openedAt: base.timestamp };
        }
        repo.issues = repo.issues.filter((i) => i !== issue);
        event = {
          ...base,
          type,
          actorId: actor.id,
          title: issue.title,
          status: "closed",
          relatedActorIds: issue.authorId !== actor.id ? [issue.authorId] : [],
          ref: { kind: "issue", id: String(issue.number), number: issue.number },
          metadata: { repo: repoFull },
        };
        break;
      }
      case "ci_success":
      case "ci_failure": {
        const actor = opts.actorId
          ? TEAM_BY_ID[opts.actorId]
          : repo.lastCommit && Math.random() < 0.7
            ? TEAM_BY_ID[repo.lastCommit.actorId]
            : this.chooseActor(repo, opts);
        const workflow = pick(WORKFLOWS);
        const runId = String(4_000_000 + Math.floor(Math.random() * 900_000));
        const failed = type === "ci_failure";
        const reason = failed ? pick(CI_FAILURE_REASONS) : undefined;
        repo.ci = { status: failed ? "failure" : "success", workflow, at: base.timestamp, reason };
        event = {
          ...base,
          type,
          actorId: actor.id,
          title: workflow,
          branch: repo.lastCommit && Math.random() < 0.5 ? "main" : pick(repo.branches),
          status: failed ? "failure" : "success",
          ref: { kind: "workflow_run", id: runId },
          metadata: {
            repo: repoFull,
            durationSec: 60 + Math.floor(Math.random() * 420),
            ...(reason ? { reason } : {}),
            ...(repo.lastCommit ? { commit: repo.lastCommit.sha } : {}),
          },
        };
        break;
      }
    }
    this.bump();
    return event;
  }
}

export const mockEventSource = new MockEventSource();
