/**
 * Persistence for repository state and events, plus the read models the UI
 * needs (repositories, snapshots, history). All SQL for these tables is here.
 */
import type { Repository, RepoSnapshot } from "@/data/types";
import type { DevEvent } from "@/events/types";
import { db, tx, type Row } from "./db";
import type { StoredEvent } from "./bus";
import type { StateChange } from "./github/mapWebhook";

const now = () => Date.now();
const parse = <T,>(s: string | number | null | undefined, fallback: T): T => {
  if (typeof s !== "string" || !s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
};

const OPEN_PR_STATES = ["open", "approved", "conflict"];

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

/** Applies state changes. Returns the repository ids whose state changed. Call inside tx(). */
export function applyChanges(changes: StateChange[]): Set<string> {
  const d = db();
  const touched = new Set<string>();
  for (const c of changes) {
    switch (c.kind) {
      case "repo.upsert": {
        const r = c.repo;
        const id = String(r.id);
        const existing = d.prepare("SELECT id FROM repositories WHERE id = ?").get(id);
        if (!existing) {
          d.prepare(
            `INSERT INTO repositories (id, installation_id, full_name, description, language, default_branch, private, html_url, stars, branches_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(
            id,
            c.installationId ?? null,
            r.full_name,
            r.description ?? "",
            r.language ?? "",
            r.default_branch ?? "main",
            r.private ? 1 : 0,
            r.html_url ?? `https://github.com/${r.full_name}`,
            r.stargazers_count ?? 0,
            JSON.stringify([r.default_branch ?? "main"]),
            now(),
          );
        } else {
          // installation payloads carry only id/name/full_name/private: keep what we know
          d.prepare(
            `UPDATE repositories SET
               installation_id = COALESCE(?, installation_id),
               full_name = ?,
               description = COALESCE(?, description),
               language = COALESCE(?, language),
               default_branch = COALESCE(?, default_branch),
               private = COALESCE(?, private),
               html_url = COALESCE(?, html_url),
               stars = COALESCE(?, stars),
               removed = 0,
               updated_at = ?
             WHERE id = ?`,
          ).run(
            c.installationId ?? null,
            r.full_name,
            r.description === undefined ? null : (r.description ?? ""),
            r.language === undefined ? null : (r.language ?? ""),
            r.default_branch ?? null,
            r.private === undefined ? null : r.private ? 1 : 0,
            r.html_url ?? null,
            r.stargazers_count ?? null,
            now(),
            id,
          );
        }
        touched.add(id);
        break;
      }
      case "repo.removed":
        d.prepare("UPDATE repositories SET removed = 1, updated_at = ? WHERE id = ?").run(now(), c.repoId);
        touched.add(c.repoId);
        break;
      case "installation.upsert": {
        const i = c.installation;
        d.prepare(
          `INSERT INTO installations (id, account_login, account_type, suspended, removed, updated_at) VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             account_login = COALESCE(excluded.account_login, account_login),
             account_type = COALESCE(excluded.account_type, account_type),
             suspended = CASE WHEN ? IS NULL THEN suspended ELSE excluded.suspended END,
             removed = excluded.removed,
             updated_at = excluded.updated_at`,
        ).run(i.id, i.account?.login ?? null, i.account?.type ?? null, c.suspended ? 1 : 0, c.removed ? 1 : 0, now(), c.suspended === undefined ? null : 1);
        if (c.removed) {
          const rows = d.prepare("SELECT id FROM repositories WHERE installation_id = ?").all(i.id) as Row[];
          d.prepare("UPDATE repositories SET removed = 1, updated_at = ? WHERE installation_id = ?").run(now(), i.id);
          for (const r of rows) touched.add(String(r.id));
        }
        break;
      }
      case "branch.add":
      case "branch.delete": {
        const row = d.prepare("SELECT branches_json, default_branch FROM repositories WHERE id = ?").get(c.repoId) as Row | undefined;
        if (!row) break;
        let branches = parse<string[]>(row.branches_json, []);
        if (c.kind === "branch.add") {
          if (branches.includes(c.branch)) break;
          branches.push(c.branch);
        } else {
          if (!branches.includes(c.branch)) break;
          branches = branches.filter((b) => b !== c.branch);
        }
        const def = String(row.default_branch);
        branches = [def, ...branches.filter((b) => b !== def)].slice(0, 60);
        d.prepare("UPDATE repositories SET branches_json = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(branches), now(), c.repoId);
        touched.add(c.repoId);
        break;
      }
      case "commit.last":
        d.prepare("UPDATE repositories SET last_commit_json = ?, updated_at = ? WHERE id = ?").run(
          JSON.stringify({ sha: c.sha, message: c.message, actorId: c.actorId, at: c.at }),
          now(),
          c.repoId,
        );
        touched.add(c.repoId);
        break;
      case "pr.upsert": {
        const p = c.pr;
        const existing = d.prepare("SELECT state FROM pull_requests WHERE repo_id = ? AND number = ?").get(c.repoId, p.number) as Row | undefined;
        const keep = c.preserveState && existing && OPEN_PR_STATES.includes(String(existing.state));
        const state = keep ? String(existing!.state) : p.state;
        d.prepare(
          `INSERT INTO pull_requests (repo_id, number, title, branch, author, state, reviewer, head_sha, opened_at, url, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(repo_id, number) DO UPDATE SET
             title = excluded.title, branch = excluded.branch, author = excluded.author, state = excluded.state,
             reviewer = COALESCE(excluded.reviewer, reviewer), head_sha = COALESCE(excluded.head_sha, head_sha),
             url = COALESCE(excluded.url, url), updated_at = excluded.updated_at`,
        ).run(c.repoId, p.number, p.title, p.branch, p.author, state, p.reviewer ?? null, p.headSha ?? null, p.openedAt, p.url ?? null, now());
        touched.add(c.repoId);
        break;
      }
      case "pr.state":
        d.prepare("UPDATE pull_requests SET state = ?, reviewer = COALESCE(?, reviewer), updated_at = ? WHERE repo_id = ? AND number = ?").run(
          c.state,
          c.reviewer ?? null,
          now(),
          c.repoId,
          c.number,
        );
        touched.add(c.repoId);
        break;
      case "issue.upsert": {
        const i = c.issue;
        d.prepare(
          `INSERT INTO issues (repo_id, number, title, author, state, opened_at, url, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(repo_id, number) DO UPDATE SET title = excluded.title, state = excluded.state, url = COALESCE(excluded.url, url), updated_at = excluded.updated_at`,
        ).run(c.repoId, i.number, i.title, i.author, i.state, i.openedAt, i.url ?? null, now());
        touched.add(c.repoId);
        break;
      }
      case "ci":
        d.prepare("UPDATE repositories SET ci_json = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(c.ci), now(), c.repoId);
        touched.add(c.repoId);
        break;
      case "contributor": {
        const p = c.info;
        d.prepare(
          `INSERT INTO contributors (login, display_login, github_id, name, avatar_url, is_bot, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(login) DO UPDATE SET
             display_login = excluded.display_login,
             github_id = COALESCE(excluded.github_id, github_id),
             name = COALESCE(excluded.name, name),
             avatar_url = COALESCE(excluded.avatar_url, avatar_url),
             is_bot = MAX(is_bot, excluded.is_bot),
             updated_at = excluded.updated_at`,
        ).run(p.login, p.displayLogin, p.githubId ?? null, p.name ?? null, p.avatarUrl ?? null, p.isBot ? 1 : 0, now());
        break;
      }
    }
  }
  return touched;
}

/** Stores events, ignoring ids already stored. Returns only the new ones, oldest first. Call inside tx(). */
export function insertEvents(events: DevEvent[]): StoredEvent[] {
  const d = db();
  const stmt = d.prepare("INSERT OR IGNORE INTO events (id, repo_id, type, actor_id, ts, json) VALUES (?, ?, ?, ?, ?, ?)");
  const fresh: StoredEvent[] = [];
  const sorted = [...events].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  for (const e of sorted) {
    const res = stmt.run(e.id, e.repoId, e.type, e.actorId, e.timestamp, JSON.stringify(e));
    if (res.changes > 0) fresh.push({ seq: Number(res.lastInsertRowid), event: e });
  }
  return fresh;
}

export function ingest(changes: StateChange[], events: DevEvent[]): { fresh: StoredEvent[]; touched: Set<string> } {
  return tx(() => {
    const touched = applyChanges(changes);
    const fresh = insertEvents(events);
    for (const e of fresh) touched.add(e.event.repoId);
    return { fresh, touched };
  });
}

export function setBranches(repoId: string, branches: string[], defaultBranch: string) {
  const list = [defaultBranch, ...branches.filter((b) => b !== defaultBranch)].slice(0, 60);
  db().prepare("UPDATE repositories SET branches_json = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(list), now(), repoId);
}

export function markSynced(repoId: string) {
  db().prepare("UPDATE repositories SET synced_at = ? WHERE id = ?").run(now(), repoId);
}

/** Replace the open PR / issue lists of a repository with a fresh copy from GitHub. */
export function replaceOpenItems(repoId: string, openPrNumbers: number[], openIssueNumbers: number[]) {
  const d = db();
  const prList = openPrNumbers.length ? openPrNumbers.join(",") : "-1";
  const issueList = openIssueNumbers.length ? openIssueNumbers.join(",") : "-1";
  // numbers are integers from GitHub, safe to inline
  d.prepare(`UPDATE pull_requests SET state = 'closed', updated_at = ? WHERE repo_id = ? AND state IN ('open','approved','conflict') AND number NOT IN (${prList})`).run(now(), repoId);
  d.prepare(`UPDATE issues SET state = 'closed', updated_at = ? WHERE repo_id = ? AND state = 'open' AND number NOT IN (${issueList})`).run(now(), repoId);
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

const placeholders = (n: number) => Array.from({ length: n }, () => "?").join(",");

export interface RepoRow {
  id: string;
  installation_id: number | null;
  full_name: string;
  default_branch: string;
  synced_at: number | null;
  removed: number;
}

export function getRepoRow(repoId: string): RepoRow | undefined {
  return db().prepare("SELECT id, installation_id, full_name, default_branch, synced_at, removed FROM repositories WHERE id = ?").get(repoId) as RepoRow | undefined;
}

export function repoRows(repoIds: string[]): RepoRow[] {
  if (!repoIds.length) return [];
  return db()
    .prepare(`SELECT id, installation_id, full_name, default_branch, synced_at, removed FROM repositories WHERE removed = 0 AND id IN (${placeholders(repoIds.length)})`)
    .all(...repoIds) as unknown as RepoRow[];
}

export function getRepositories(repoIds: string[]): Repository[] {
  if (!repoIds.length) return [];
  const d = db();
  const rows = d.prepare(`SELECT * FROM repositories WHERE removed = 0 AND id IN (${placeholders(repoIds.length)}) ORDER BY full_name COLLATE NOCASE`).all(...repoIds) as Row[];
  const since = new Date(now() - 86400_000).toISOString();
  const count = (sql: string, ...args: (string | number)[]) => Number((d.prepare(sql).get(...args) as Row).n);
  return rows.map((r) => {
    const id = String(r.id);
    return {
      id,
      fullName: String(r.full_name),
      description: String(r.description ?? ""),
      language: String(r.language ?? ""),
      defaultBranch: String(r.default_branch),
      url: r.html_url ? String(r.html_url) : undefined,
      private: r.private === 1,
      baseline: {
        stars: Number(r.stars ?? 0),
        openIssues: count("SELECT COUNT(*) AS n FROM issues WHERE repo_id = ? AND state = 'open'", id),
        openPRs: count(`SELECT COUNT(*) AS n FROM pull_requests WHERE repo_id = ? AND state IN ('open','approved','conflict')`, id),
        commitsToday: count("SELECT COUNT(*) AS n FROM events WHERE repo_id = ? AND type = 'commit_pushed' AND ts >= ?", id, since),
        branches: parse<string[]>(r.branches_json, [String(r.default_branch)]),
      },
    };
  });
}

export function getSnapshots(repoIds: string[]): RepoSnapshot[] {
  if (!repoIds.length) return [];
  const d = db();
  const rows = d.prepare(`SELECT id, default_branch, branches_json, ci_json, last_commit_json FROM repositories WHERE removed = 0 AND id IN (${placeholders(repoIds.length)})`).all(...repoIds) as Row[];
  const prStmt = d.prepare(
    `SELECT number, title, branch, author, state, reviewer, opened_at, url FROM pull_requests
      WHERE repo_id = ? AND state IN (${OPEN_PR_STATES.map(() => "?").join(",")}) ORDER BY opened_at DESC LIMIT 25`,
  );
  const issueStmt = d.prepare("SELECT number, title, author, opened_at, url FROM issues WHERE repo_id = ? AND state = 'open' ORDER BY opened_at DESC LIMIT 25");
  return rows.map((r) => {
    const repoId = String(r.id);
    const ci = parse<RepoSnapshot["ci"] | null>(r.ci_json, null);
    return {
      repoId,
      pullRequests: (prStmt.all(repoId, ...OPEN_PR_STATES) as Row[]).map((p) => ({
        number: Number(p.number),
        repoId,
        title: String(p.title),
        branch: String(p.branch),
        authorId: String(p.author),
        state: String(p.state) as "open" | "approved" | "conflict",
        reviewerId: p.reviewer ? String(p.reviewer) : undefined,
        openedAt: String(p.opened_at),
        url: p.url ? String(p.url) : undefined,
      })),
      issues: (issueStmt.all(repoId) as Row[]).map((i) => ({
        number: Number(i.number),
        repoId,
        title: String(i.title),
        authorId: String(i.author),
        openedAt: String(i.opened_at),
        url: i.url ? String(i.url) : undefined,
      })),
      ci: ci ?? { status: "unknown" },
      branches: parse<string[]>(r.branches_json, [String(r.default_branch)]),
      lastCommit: parse<RepoSnapshot["lastCommit"] | undefined>(r.last_commit_json, undefined),
    };
  });
}

export function getOpenPrNumbers(repoId: string): number[] {
  return (db().prepare(`SELECT number FROM pull_requests WHERE repo_id = ? AND state IN ('open','approved','conflict') ORDER BY opened_at DESC LIMIT 15`).all(repoId) as Row[]).map((r) =>
    Number(r.number),
  );
}

export function getPrState(repoId: string, number: number): string | undefined {
  const row = db().prepare("SELECT state FROM pull_requests WHERE repo_id = ? AND number = ?").get(repoId, number) as Row | undefined;
  return row ? String(row.state) : undefined;
}

const toStored = (rows: Row[]): StoredEvent[] => rows.map((r) => ({ seq: Number(r.seq), event: JSON.parse(String(r.json)) as DevEvent }));

/** History for the feed and replay: newest `limit` events since `sinceIso`, returned oldest first. */
export function listEvents(repoIds: string[], sinceIso: string, limit: number): StoredEvent[] {
  if (!repoIds.length) return [];
  const rows = db()
    .prepare(`SELECT seq, json FROM events WHERE repo_id IN (${placeholders(repoIds.length)}) AND ts >= ? ORDER BY ts DESC LIMIT ?`)
    .all(...repoIds, sinceIso, limit) as Row[];
  return toStored(rows.reverse());
}

/** Events stored after a given sequence number (stream resume after reconnect). */
export function eventsAfter(repoIds: string[], seq: number, limit = 200): StoredEvent[] {
  if (!repoIds.length) return [];
  const rows = db()
    .prepare(`SELECT seq, json FROM events WHERE seq > ? AND repo_id IN (${placeholders(repoIds.length)}) ORDER BY seq ASC LIMIT ?`)
    .all(seq, ...repoIds, limit) as Row[];
  return toStored(rows);
}

export function latestSeq(): number {
  const row = db().prepare("SELECT MAX(seq) AS s FROM events").get() as Row;
  return Number(row.s ?? 0);
}
