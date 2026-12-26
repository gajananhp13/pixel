/**
 * GitHub webhook payload -> normalized DevEvents + state changes.
 *
 * Pure: no database or network. ingest.ts applies the changes and runs the
 * follow-ups. Event ids are deterministic (repo + object + transition), so a
 * webhook and a later backfill of the same thing de-duplicate in the database.
 */
import type { DevEvent } from "@/events/types";
import type { GhInstallation, GhIssue, GhPull, GhRepo, GhUser, GhWorkflowRun } from "./client";

export interface ContributorInfo {
  login: string; // lower-case, used as actorId
  displayLogin: string;
  githubId?: number;
  name?: string;
  avatarUrl?: string;
  isBot: boolean;
}

export type StateChange =
  | { kind: "repo.upsert"; repo: GhRepo; installationId?: number }
  | { kind: "repo.removed"; repoId: string }
  | { kind: "installation.upsert"; installation: GhInstallation; removed?: boolean; suspended?: boolean }
  | { kind: "branch.add"; repoId: string; branch: string }
  | { kind: "branch.delete"; repoId: string; branch: string }
  | { kind: "commit.last"; repoId: string; sha: string; message: string; actorId: string; at: string }
  | { kind: "pr.upsert"; repoId: string; preserveState?: boolean; pr: { number: number; title: string; branch: string; author: string; state: PrState; reviewer?: string; headSha?: string; openedAt: string; url?: string } }
  | { kind: "pr.state"; repoId: string; number: number; state: PrState; reviewer?: string }
  | { kind: "issue.upsert"; repoId: string; issue: { number: number; title: string; author: string; state: "open" | "closed"; openedAt: string; url?: string } }
  | { kind: "ci"; repoId: string; ci: { status: "success" | "failure"; workflow: string; at: string; reason?: string; url?: string } }
  | { kind: "contributor"; info: ContributorInfo };

export type PrState = "open" | "approved" | "conflict" | "merged" | "closed";

export type FollowUp =
  /** Ask GitHub whether these PRs now conflict (mergeability is computed asynchronously). */
  | { kind: "conflict.check"; repoId: string; numbers: number[] | "open" }
  /** Pull full repository state (branches, PRs, issues, CI, recent history). */
  | { kind: "repo.sync"; repoId: string }
  /** Re-read which repositories an installation can access. */
  | { kind: "installation.sync"; installationId: number };

export interface MappedWebhook {
  events: DevEvent[];
  changes: StateChange[];
  followUps: FollowUp[];
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Payload = Record<string, any>;

export const repoIdOf = (repo: { id: number }) => String(repo.id);

export function isBot(user: GhUser | null | undefined): boolean {
  return !!user && (user.type === "Bot" || /\[bot\]$/i.test(user.login));
}

export function contributorOf(user: GhUser | null | undefined, name?: string): ContributorInfo | null {
  if (!user?.login) return null;
  return {
    login: user.login.toLowerCase(),
    displayLogin: user.login,
    githubId: user.id,
    name: name ?? user.name ?? undefined,
    avatarUrl: user.avatar_url,
    isBot: isBot(user),
  };
}

const firstLine = (s: string, max = 140) => {
  const line = (s ?? "").split("\n")[0].trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
};

const MAX_COMMITS_PER_PUSH = 5;

const CI_FAILURE_CONCLUSIONS = new Set(["failure", "timed_out", "startup_failure", "action_required"]);

/** workflow_run conclusion -> ci type, or null for runs we don't visualize (cancelled, skipped…). */
export function ciOutcome(run: GhWorkflowRun): "ci_success" | "ci_failure" | null {
  if (run.status && run.status !== "completed") return null;
  if (run.conclusion === "success") return "ci_success";
  if (run.conclusion && CI_FAILURE_CONCLUSIONS.has(run.conclusion)) return "ci_failure";
  return null;
}

export function ciEvent(repoId: string, run: GhWorkflowRun, fallbackActor?: GhUser | null): DevEvent | null {
  const type = ciOutcome(run);
  if (!type) return null;
  const actor = run.triggering_actor ?? run.actor ?? fallbackActor;
  const workflow = run.name ?? "Workflow";
  return {
    id: `${repoId}:run:${run.id}:${run.run_attempt ?? 1}`,
    type,
    repoId,
    actorId: actor?.login?.toLowerCase() ?? "github",
    timestamp: run.updated_at ?? run.created_at ?? new Date().toISOString(),
    title: workflow,
    branch: run.head_branch ?? undefined,
    status: type === "ci_success" ? "success" : "failure",
    ref: { kind: "workflow_run", id: String(run.id), number: run.run_number, url: run.html_url },
    metadata: {
      workflow,
      ...(type === "ci_failure" ? { reason: `${(run.conclusion ?? "failure").replace(/_/g, " ")} · run #${run.run_number ?? run.id}` } : {}),
      ...(run.head_sha ? { sha: run.head_sha.slice(0, 7) } : {}),
    },
    origin: "github",
  };
}

export function prOpenedEvent(repoId: string, pr: GhPull, reopenedAt?: string): DevEvent {
  return {
    id: reopenedAt ? `${repoId}:pr:${pr.number}:reopened:${reopenedAt}` : `${repoId}:pr:${pr.number}:opened`,
    type: "pr_opened",
    repoId,
    actorId: pr.user?.login.toLowerCase() ?? "github",
    timestamp: reopenedAt ?? pr.created_at,
    title: firstLine(pr.title),
    branch: pr.head.ref,
    status: "open",
    ref: { kind: "pull_request", id: String(pr.number), number: pr.number, url: pr.html_url },
    metadata: { base: pr.base.ref, ...(pr.draft ? { draft: true } : {}) },
    origin: "github",
  };
}

export function prMergedEvent(repoId: string, pr: GhPull): DevEvent {
  const author = pr.user?.login.toLowerCase() ?? "github";
  const merger = pr.merged_by?.login.toLowerCase() ?? author;
  return {
    id: `${repoId}:pr:${pr.number}:merged`,
    type: "pr_merged",
    repoId,
    actorId: merger,
    timestamp: pr.merged_at ?? pr.updated_at ?? new Date().toISOString(),
    title: firstLine(pr.title),
    branch: pr.head.ref,
    status: "merged",
    relatedActorIds: merger !== author ? [author] : [],
    ref: { kind: "pull_request", id: String(pr.number), number: pr.number, url: pr.html_url },
    metadata: { base: pr.base.ref },
    origin: "github",
  };
}

export function conflictEvent(repoId: string, pr: GhPull): DevEvent {
  return {
    id: `${repoId}:pr:${pr.number}:conflict:${pr.head.sha.slice(0, 12)}:${pr.base.sha.slice(0, 12)}`,
    type: "merge_conflict",
    repoId,
    actorId: pr.user?.login.toLowerCase() ?? "github",
    timestamp: new Date().toISOString(),
    title: firstLine(pr.title),
    branch: pr.head.ref,
    status: "conflict",
    ref: { kind: "pull_request", id: String(pr.number), number: pr.number, url: pr.html_url },
    metadata: { base: pr.base.ref, conflictingFile: `${pr.head.ref} ↔ ${pr.base.ref}` },
    origin: "github",
  };
}

export function issueOpenedEvent(repoId: string, issue: GhIssue, reopenedAt?: string, actor?: GhUser | null): DevEvent {
  return {
    id: reopenedAt ? `${repoId}:issue:${issue.number}:reopened:${reopenedAt}` : `${repoId}:issue:${issue.number}:opened`,
    type: "issue_created",
    repoId,
    actorId: (actor ?? issue.user)?.login.toLowerCase() ?? "github",
    timestamp: reopenedAt ?? issue.created_at,
    title: firstLine(issue.title),
    status: "open",
    ref: { kind: "issue", id: String(issue.number), number: issue.number, url: issue.html_url },
    origin: "github",
  };
}

export function issueClosedEvent(repoId: string, issue: GhIssue, closer?: GhUser | null): DevEvent {
  const at = issue.closed_at ?? issue.updated_at ?? new Date().toISOString();
  return {
    id: `${repoId}:issue:${issue.number}:closed:${at}`,
    type: "issue_closed",
    repoId,
    actorId: (closer ?? issue.closed_by ?? issue.user)?.login.toLowerCase() ?? "github",
    timestamp: at,
    title: firstLine(issue.title),
    status: "closed",
    ref: { kind: "issue", id: String(issue.number), number: issue.number, url: issue.html_url },
    origin: "github",
  };
}

export function commitEvent(repoId: string, c: { sha: string; message: string; at: string; url?: string; actorId: string; branch: string }): DevEvent {
  return {
    id: `${repoId}:commit:${c.sha}`,
    type: "commit_pushed",
    repoId,
    actorId: c.actorId,
    timestamp: c.at,
    title: firstLine(c.message),
    branch: c.branch,
    ref: { kind: "commit", id: c.sha, url: c.url },
    origin: "github",
  };
}

export function prChangeFromPull(repoId: string, pr: GhPull, state: PrState, preserveState = false): StateChange {
  return {
    kind: "pr.upsert",
    repoId,
    preserveState,
    pr: {
      number: pr.number,
      title: firstLine(pr.title),
      branch: pr.head.ref,
      author: pr.user?.login.toLowerCase() ?? "github",
      state,
      headSha: pr.head.sha,
      openedAt: pr.created_at,
      url: pr.html_url,
    },
  };
}

export function issueChange(repoId: string, issue: GhIssue, state: "open" | "closed"): StateChange {
  return {
    kind: "issue.upsert",
    repoId,
    issue: { number: issue.number, title: firstLine(issue.title), author: issue.user?.login.toLowerCase() ?? "github", state, openedAt: issue.created_at, url: issue.html_url },
  };
}

// ---------------------------------------------------------------------------

export function mapWebhook(eventName: string, payload: Payload): MappedWebhook {
  const out: MappedWebhook = { events: [], changes: [], followUps: [] };
  const addPerson = (user: GhUser | null | undefined, name?: string) => {
    const info = contributorOf(user, name);
    if (info) out.changes.push({ kind: "contributor", info });
  };

  const installationId: number | undefined = payload.installation?.id;
  const repo: GhRepo | undefined = payload.repository;
  const repoId = repo ? repoIdOf(repo) : "";
  if (repo) out.changes.push({ kind: "repo.upsert", repo, installationId });
  addPerson(payload.sender);

  switch (eventName) {
    case "ping":
      break;

    case "push": {
      if (!repo) break;
      const ref: string = payload.ref ?? "";
      if (!ref.startsWith("refs/heads/")) break; // tags
      const branch = ref.slice("refs/heads/".length);
      if (payload.deleted) {
        out.changes.push({ kind: "branch.delete", repoId, branch });
        break;
      }
      out.changes.push({ kind: "branch.add", repoId, branch });
      const commits: Payload[] = (payload.commits ?? []).filter((c: Payload) => c.distinct !== false);
      const recent = commits.slice(-MAX_COMMITS_PER_PUSH);
      for (const c of recent) {
        const login: string = (c.author?.username ?? payload.sender?.login ?? "github").toLowerCase();
        if (c.author?.username && c.author.username.toLowerCase() !== payload.sender?.login?.toLowerCase()) {
          out.changes.push({
            kind: "contributor",
            info: { login, displayLogin: c.author.username, name: c.author.name, isBot: /\[bot\]$/i.test(c.author.username) },
          });
        } else if (c.author?.name && payload.sender) {
          addPerson(payload.sender, c.author.name);
        }
        out.events.push(commitEvent(repoId, { sha: c.id, message: c.message, at: c.timestamp ?? new Date().toISOString(), url: c.url, actorId: login, branch }));
      }
      const head: Payload | undefined = payload.head_commit ?? commits[commits.length - 1];
      if (head && branch === (repo.default_branch ?? "main")) {
        const login = (head.author?.username ?? payload.sender?.login ?? "github").toLowerCase();
        out.changes.push({ kind: "commit.last", repoId, sha: head.id, message: firstLine(head.message), actorId: login, at: head.timestamp ?? new Date().toISOString() });
        // the base moved: open PRs may conflict now
        out.followUps.push({ kind: "conflict.check", repoId, numbers: "open" });
      }
      break;
    }

    case "pull_request": {
      if (!repo) break;
      const pr: GhPull = payload.pull_request;
      addPerson(pr.user);
      switch (payload.action) {
        case "opened":
          out.changes.push(prChangeFromPull(repoId, pr, "open"));
          out.events.push(prOpenedEvent(repoId, pr));
          out.followUps.push({ kind: "conflict.check", repoId, numbers: [pr.number] });
          break;
        case "reopened":
          out.changes.push(prChangeFromPull(repoId, pr, "open"));
          out.events.push(prOpenedEvent(repoId, pr, pr.updated_at ?? new Date().toISOString()));
          out.followUps.push({ kind: "conflict.check", repoId, numbers: [pr.number] });
          break;
        case "synchronize":
        case "edited":
        case "ready_for_review":
          // keep the current state (open/approved/conflict); ingest only refreshes title/branch/sha
          out.changes.push(prChangeFromPull(repoId, pr, "open", true));
          if (payload.action === "synchronize") out.followUps.push({ kind: "conflict.check", repoId, numbers: [pr.number] });
          break;
        case "closed":
          out.changes.push(prChangeFromPull(repoId, pr, "open", true));
          if (pr.merged) {
            addPerson(pr.merged_by);
            out.changes.push({ kind: "pr.state", repoId, number: pr.number, state: "merged" });
            out.events.push(prMergedEvent(repoId, pr));
          } else {
            out.changes.push({ kind: "pr.state", repoId, number: pr.number, state: "closed" });
          }
          break;
      }
      break;
    }

    case "pull_request_review": {
      if (!repo || payload.action !== "submitted") break;
      const review = payload.review;
      const pr: GhPull = payload.pull_request;
      if (String(review?.state).toLowerCase() !== "approved") break;
      addPerson(review.user);
      addPerson(pr.user);
      const reviewer = review.user?.login?.toLowerCase() ?? "github";
      const author = pr.user?.login.toLowerCase() ?? "github";
      out.changes.push(prChangeFromPull(repoId, pr, "open", true));
      out.changes.push({ kind: "pr.state", repoId, number: pr.number, state: "approved", reviewer });
      out.events.push({
        id: `${repoId}:review:${review.id}`,
        type: "pr_approved",
        repoId,
        actorId: reviewer,
        timestamp: review.submitted_at ?? new Date().toISOString(),
        title: firstLine(pr.title),
        branch: pr.head.ref,
        status: "approved",
        relatedActorIds: reviewer !== author ? [author] : [],
        ref: { kind: "pull_request", id: String(pr.number), number: pr.number, url: review.html_url ?? pr.html_url },
        origin: "github",
      });
      break;
    }

    case "issues": {
      if (!repo) break;
      const issue: GhIssue = payload.issue;
      if (issue.pull_request) break;
      addPerson(issue.user);
      if (payload.action === "opened") {
        out.changes.push(issueChange(repoId, issue, "open"));
        out.events.push(issueOpenedEvent(repoId, issue));
      } else if (payload.action === "reopened") {
        out.changes.push(issueChange(repoId, issue, "open"));
        out.events.push(issueOpenedEvent(repoId, issue, issue.updated_at ?? new Date().toISOString(), payload.sender));
      } else if (payload.action === "closed") {
        out.changes.push(issueChange(repoId, issue, "closed"));
        out.events.push(issueClosedEvent(repoId, issue, payload.sender));
      } else if (payload.action === "edited") {
        out.changes.push(issueChange(repoId, issue, issue.state));
      }
      break;
    }

    case "workflow_run": {
      if (!repo || payload.action !== "completed") break;
      const run: GhWorkflowRun = payload.workflow_run;
      addPerson(run.triggering_actor ?? run.actor);
      const event = ciEvent(repoId, run, payload.sender);
      if (!event) break;
      out.events.push(event);
      out.changes.push({
        kind: "ci",
        repoId,
        ci: {
          status: event.type === "ci_success" ? "success" : "failure",
          workflow: event.title,
          at: event.timestamp,
          reason: typeof event.metadata?.reason === "string" ? event.metadata.reason : undefined,
          url: run.html_url,
        },
      });
      break;
    }

    case "installation": {
      const inst: GhInstallation = payload.installation;
      const action: string = payload.action;
      out.changes.push({
        kind: "installation.upsert",
        installation: inst,
        removed: action === "deleted",
        suspended: action === "suspend" ? true : action === "unsuspend" ? false : undefined,
      });
      if (action === "created" || action === "new_permissions_accepted" || action === "unsuspend") {
        for (const r of (payload.repositories ?? []) as GhRepo[]) {
          out.changes.push({ kind: "repo.upsert", repo: r, installationId: inst.id });
          out.followUps.push({ kind: "repo.sync", repoId: repoIdOf(r) });
        }
        out.followUps.push({ kind: "installation.sync", installationId: inst.id });
      }
      break;
    }

    case "installation_repositories": {
      const inst: GhInstallation = payload.installation;
      out.changes.push({ kind: "installation.upsert", installation: inst });
      for (const r of (payload.repositories_added ?? []) as GhRepo[]) {
        out.changes.push({ kind: "repo.upsert", repo: r, installationId: inst.id });
        out.followUps.push({ kind: "repo.sync", repoId: repoIdOf(r) });
      }
      for (const r of (payload.repositories_removed ?? []) as GhRepo[]) {
        out.changes.push({ kind: "repo.removed", repoId: repoIdOf(r) });
      }
      break;
    }

    case "repository": {
      if (repo && payload.action === "deleted") out.changes.push({ kind: "repo.removed", repoId });
      break;
    }
  }
  return out;
}
