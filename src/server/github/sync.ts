/**
 * Everything that talks to GitHub after the fact:
 *  - handleWebhook: verified payload -> stored state + events -> live bus
 *  - repository sync: pull branches, open PRs/issues, CI and 7 days of history
 *  - merge-conflict checks (GitHub computes mergeability asynchronously)
 *
 * Work runs in the background on a small queue so webhooks answer fast and
 * GitHub's rate limits are respected.
 */
import type { DevEvent } from "@/events/types";
import { publish } from "../bus";
import {
  applyChanges,
  insertEvents,
  getOpenPrNumbers,
  getPrState,
  getRepoRow,
  ingest,
  markSynced,
  replaceOpenItems,
  setBranches,
} from "../store";
import { asInstallation, GitHubError, hasBudget, type GhCommit, type GhIssue, type GhPull, type GhRepo, type GhWorkflowRun } from "./client";
import {
  ciEvent,
  commitEvent,
  conflictEvent,
  contributorOf,
  issueChange,
  issueClosedEvent,
  issueOpenedEvent,
  mapWebhook,
  prChangeFromPull,
  prMergedEvent,
  prOpenedEvent,
  type FollowUp,
  type StateChange,
} from "./mapWebhook";
import { db, tx, type Row } from "../db";
import { githubConfigured } from "../env";

const HISTORY_DAYS = 7;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Webhooks
// ---------------------------------------------------------------------------

export interface WebhookResult {
  stored: number;
  published: number;
}

/**
 * Applies a verified webhook. The delivery id is recorded in the same
 * transaction as the changes, so a failed delivery can be retried by GitHub
 * and a successful one is never applied twice.
 */
export function handleWebhook(eventName: string, deliveryId: string, payload: Record<string, unknown>): WebhookResult | "duplicate" {
  const mapped = mapWebhook(eventName, payload);
  const result = tx(() => {
    const dup = db().prepare("INSERT OR IGNORE INTO webhook_deliveries (id, event, received_at) VALUES (?, ?, ?)").run(deliveryId, eventName, Date.now());
    if (dup.changes === 0) return null;
    const touched = applyChanges(mapped.changes);
    const fresh = insertEvents(mapped.events);
    for (const e of fresh) touched.add(e.event.repoId);
    return { fresh, touched };
  });
  if (!result) return "duplicate";
  const { fresh, touched } = result;
  if (fresh.length) publish({ kind: "events", events: fresh });
  else if (touched.size) publish({ kind: "state", repoIds: [...touched] });
  for (const f of mapped.followUps) scheduleFollowUp(f);
  return { stored: fresh.length, published: fresh.length };
}

export function scheduleFollowUp(f: FollowUp) {
  // follow-ups call the GitHub API: nothing to do without a configured App (e.g. test webhooks in development)
  if (!githubConfigured()) return;
  switch (f.kind) {
    case "conflict.check":
      queueConflictCheck(f.repoId, f.numbers);
      break;
    case "repo.sync":
      queueRepoSync(f.repoId);
      break;
    case "installation.sync":
      enqueue(`inst:${f.installationId}`, () => syncInstallation(f.installationId));
      break;
  }
}

// ---------------------------------------------------------------------------
// Background queue: one job at a time, de-duplicated by key
// ---------------------------------------------------------------------------

interface QueueState {
  pending: Map<string, () => Promise<void>>;
  running: string | null;
  conflictTimers: Map<string, { timer: ReturnType<typeof setTimeout>; numbers: Set<number> | "open" }>;
}

const g = globalThis as unknown as { __pwQueue?: QueueState };
const q = (g.__pwQueue ??= { pending: new Map(), running: null, conflictTimers: new Map() });

function enqueue(key: string, job: () => Promise<void>) {
  if (q.pending.has(key) || q.running === key) return;
  q.pending.set(key, job);
  void drain();
}

async function drain() {
  if (q.running) return;
  while (q.pending.size) {
    const [key, job] = q.pending.entries().next().value as [string, () => Promise<void>];
    q.pending.delete(key);
    q.running = key;
    try {
      await job();
    } catch (err) {
      const e = err as GitHubError;
      if (e instanceof GitHubError && e.status === 429 && e.rateLimitedUntil) {
        console.warn(`[sync] ${key}: rate limited until ${new Date(e.rateLimitedUntil).toISOString()}`);
      } else {
        console.error(`[sync] ${key} failed:`, e?.message ?? e);
      }
    } finally {
      q.running = null;
    }
  }
}

export function isSyncing(repoIds: string[]): boolean {
  const keys = new Set(repoIds.map((id) => `repo:${id}`));
  if (q.running && keys.has(q.running)) return true;
  for (const k of q.pending.keys()) if (keys.has(k)) return true;
  return false;
}

export function queueRepoSync(repoId: string) {
  enqueue(`repo:${repoId}`, () => syncRepo(repoId));
}

/** Queue syncs for repositories never synced or older than maxAgeMs. */
export function queueStaleRepos(repoIds: string[], maxAgeMs = 6 * 3600_000) {
  if (!githubConfigured()) return;
  for (const id of repoIds) {
    const row = getRepoRow(id);
    if (!row || row.removed || !row.installation_id) continue;
    if (!row.synced_at || Date.now() - row.synced_at > maxAgeMs) queueRepoSync(id);
  }
}

// ---------------------------------------------------------------------------
// Installation and repository sync
// ---------------------------------------------------------------------------

async function syncInstallation(installationId: number) {
  const ids: string[] = [];
  for (let page = 1; page <= 3; page++) {
    const res = await asInstallation<{ repositories: GhRepo[] }>(installationId, `/installation/repositories?per_page=100&page=${page}`);
    ingest(
      res.repositories.map((repo) => ({ kind: "repo.upsert" as const, repo, installationId })),
      [],
    );
    ids.push(...res.repositories.map((r) => String(r.id)));
    if (res.repositories.length < 100) break;
  }
  // repositories this installation no longer covers
  const known = db().prepare("SELECT id FROM repositories WHERE installation_id = ? AND removed = 0").all(installationId) as Row[];
  const keep = new Set(ids);
  const gone = known.map((r) => String(r.id)).filter((id) => !keep.has(id));
  if (gone.length) ingest(gone.map((repoId) => ({ kind: "repo.removed" as const, repoId })), []);
  queueStaleRepos(ids);
  publish({ kind: "state", repoIds: [...ids, ...gone] });
}

async function syncRepo(repoId: string) {
  const row = getRepoRow(repoId);
  if (!row || row.removed || !row.installation_id) return;
  const inst = row.installation_id;
  const bucket = `inst:${inst}`;
  const get = <T,>(path: string) => asInstallation<T>(inst, path);
  const optional = async <T,>(path: string, fallback: T): Promise<T> => {
    try {
      return await get<T>(path);
    } catch (err) {
      if (err instanceof GitHubError && (err.status === 404 || err.status === 403 || err.status === 409)) return fallback;
      throw err;
    }
  };

  const repo = await get<GhRepo>(`/repositories/${repoId}`);
  const full = repo.full_name;
  const def = repo.default_branch ?? "main";
  const sinceMs = Date.now() - HISTORY_DAYS * 86400_000;
  const since = new Date(sinceMs).toISOString();
  const recent = (iso?: string | null) => !!iso && Date.parse(iso) >= sinceMs;

  const changes: StateChange[] = [{ kind: "repo.upsert", repo, installationId: inst }];
  const events: DevEvent[] = [];
  const person = (u: Parameters<typeof contributorOf>[0], name?: string) => {
    const info = contributorOf(u, name);
    if (info) changes.push({ kind: "contributor", info });
  };

  // branches (empty repositories answer 404/409)
  const branches = await optional<{ name: string }[]>(`/repos/${full}/branches?per_page=60`, []);

  // open pull requests: current state
  const openPrs = await optional<GhPull[]>(`/repos/${full}/pulls?state=open&per_page=30&sort=created&direction=desc`, []);
  for (const pr of openPrs) {
    person(pr.user);
    changes.push(prChangeFromPull(repoId, pr, "open", true));
    if (recent(pr.created_at)) events.push(prOpenedEvent(repoId, pr));
  }

  // recently merged pull requests: history
  const closedPrs = await optional<GhPull[]>(`/repos/${full}/pulls?state=closed&per_page=20&sort=updated&direction=desc`, []);
  let detailBudget = 8;
  for (const listed of closedPrs) {
    if (recent(listed.created_at)) events.push(prOpenedEvent(repoId, listed));
    if (!listed.merged_at || !recent(listed.merged_at)) continue;
    let pr = listed;
    if (detailBudget-- > 0 && hasBudget(bucket, 20)) pr = await optional<GhPull>(`/repos/${full}/pulls/${listed.number}`, listed);
    person(pr.user);
    person(pr.merged_by);
    changes.push(prChangeFromPull(repoId, pr, "merged"));
    events.push(prMergedEvent(repoId, pr));
  }

  // issues: the open list (state) and the last week's activity (history)
  const openIssues = (await optional<GhIssue[]>(`/repos/${full}/issues?state=open&per_page=30`, [])).filter((i) => !i.pull_request);
  for (const issue of openIssues) {
    person(issue.user);
    changes.push(issueChange(repoId, issue, "open"));
  }
  const recentIssues = (await optional<GhIssue[]>(`/repos/${full}/issues?state=all&since=${since}&per_page=50&sort=updated`, [])).filter((i) => !i.pull_request);
  let closerBudget = 8;
  for (const listed of recentIssues) {
    person(listed.user);
    if (recent(listed.created_at)) events.push(issueOpenedEvent(repoId, listed));
    if (listed.state === "closed" && recent(listed.closed_at)) {
      let issue = listed;
      if (closerBudget-- > 0 && hasBudget(bucket, 20)) issue = await optional<GhIssue>(`/repos/${full}/issues/${listed.number}`, listed);
      person(issue.closed_by);
      changes.push(issueChange(repoId, issue, "closed"));
      events.push(issueClosedEvent(repoId, issue));
    }
  }

  // CI: workflow runs of the last week
  const runs = await optional<{ workflow_runs: GhWorkflowRun[] }>(`/repos/${full}/actions/runs?per_page=25&created=%3E%3D${since.slice(0, 10)}`, { workflow_runs: [] });
  let latestCi: DevEvent | null = null;
  for (const run of runs.workflow_runs) {
    person(run.triggering_actor ?? run.actor);
    const e = ciEvent(repoId, run);
    if (!e) continue;
    events.push(e);
    if (!latestCi || Date.parse(e.timestamp) > Date.parse(latestCi.timestamp)) latestCi = e;
  }
  if (latestCi) {
    changes.push({
      kind: "ci",
      repoId,
      ci: {
        status: latestCi.type === "ci_success" ? "success" : "failure",
        workflow: latestCi.title,
        at: latestCi.timestamp,
        reason: typeof latestCi.metadata?.reason === "string" ? latestCi.metadata.reason : undefined,
        url: latestCi.ref?.url,
      },
    });
  }

  // commits on the default branch
  const commits = await optional<GhCommit[]>(`/repos/${full}/commits?sha=${encodeURIComponent(def)}&since=${since}&per_page=40`, []);
  for (const c of commits) {
    const name = c.commit.author?.name ?? undefined;
    const actorId = c.author?.login ? c.author.login.toLowerCase() : `~${(name ?? "unknown").toLowerCase().replace(/\s+/g, "-")}`;
    if (c.author) person(c.author, name);
    else changes.push({ kind: "contributor", info: { login: actorId, displayLogin: name ?? "unknown", name, isBot: false } });
    events.push(commitEvent(repoId, { sha: c.sha, message: c.commit.message, at: c.commit.author?.date ?? new Date().toISOString(), url: c.html_url, actorId, branch: def }));
  }
  const head = commits[0];
  if (head) {
    changes.push({
      kind: "commit.last",
      repoId,
      sha: head.sha,
      message: head.commit.message.split("\n")[0],
      actorId: head.author?.login?.toLowerCase() ?? `~${(head.commit.author?.name ?? "unknown").toLowerCase().replace(/\s+/g, "-")}`,
      at: head.commit.author?.date ?? new Date().toISOString(),
    });
  }

  const { fresh } = ingest(changes, events);
  setBranches(repoId, branches.map((b) => b.name), def);
  replaceOpenItems(
    repoId,
    openPrs.map((p) => p.number),
    openIssues.map((i) => i.number),
  );
  markSynced(repoId);

  // history is shown in the feed but never animated as if it happened now
  if (fresh.length) publish({ kind: "events", events: fresh, historical: true });
  publish({ kind: "state", repoIds: [repoId] });
  queueConflictCheck(repoId, "open");
}

// ---------------------------------------------------------------------------
// Merge conflicts
// ---------------------------------------------------------------------------

/** Coalesces checks for a repository for a few seconds, then runs them on the queue. */
export function queueConflictCheck(repoId: string, numbers: number[] | "open") {
  const existing = q.conflictTimers.get(repoId);
  if (existing) {
    if (existing.numbers !== "open") {
      if (numbers === "open") existing.numbers = "open";
      else for (const n of numbers) existing.numbers.add(n);
    }
    return;
  }
  const entry = {
    numbers: numbers === "open" ? ("open" as const) : new Set(numbers),
    timer: setTimeout(() => {
      q.conflictTimers.delete(repoId);
      const list = entry.numbers === "open" ? getOpenPrNumbers(repoId) : [...entry.numbers];
      if (list.length) enqueue(`conflict:${repoId}:${Date.now()}`, () => checkConflicts(repoId, list));
    }, 5000),
  };
  q.conflictTimers.set(repoId, entry);
}

async function checkConflicts(repoId: string, numbers: number[]) {
  const row = getRepoRow(repoId);
  if (!row?.installation_id || row.removed) return;
  const inst = row.installation_id;
  for (const n of numbers.slice(0, 10)) {
    if (!hasBudget(`inst:${inst}`, 30)) return;
    let pr: GhPull | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        pr = await asInstallation<GhPull>(inst, `/repositories/${repoId}/pulls/${n}`);
      } catch (err) {
        if (err instanceof GitHubError && err.status === 404) break;
        throw err;
      }
      if (pr.state !== "open" || pr.mergeable !== null) break;
      await sleep(3000 * (attempt + 1)); // GitHub is still computing
    }
    if (!pr || pr.state !== "open" || pr.mergeable === null || pr.mergeable === undefined) continue;
    const current = getPrState(repoId, n);
    if (pr.mergeable === false && pr.mergeable_state === "dirty") {
      if (current === "conflict") continue;
      const { fresh } = ingest([prChangeFromPull(repoId, pr, "open", true), { kind: "pr.state", repoId, number: n, state: "conflict" }], [conflictEvent(repoId, pr)]);
      if (fresh.length) publish({ kind: "events", events: fresh });
    } else if (pr.mergeable === true && current === "conflict") {
      ingest([{ kind: "pr.state", repoId, number: n, state: "open" }], []);
      publish({ kind: "state", repoIds: [repoId] });
    }
  }
}
