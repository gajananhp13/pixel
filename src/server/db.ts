/**
 * SQLite database (Node's built-in node:sqlite), one file on disk.
 *
 * All SQL lives in the server modules; swapping to Postgres later means
 * re-implementing those queries, not touching routes or the UI.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { env } from "./env";

const SCHEMA_VERSION = 1;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,               -- GitHub user id
  login TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  token_enc TEXT,                       -- user-to-server token, AES-GCM encrypted
  token_expires_at INTEGER,
  refresh_enc TEXT,
  refresh_expires_at INTEGER,
  access_refreshed_at INTEGER,          -- last time user_repos was rebuilt
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id_hash TEXT PRIMARY KEY,             -- sha256 of the cookie value
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS installations (
  id INTEGER PRIMARY KEY,
  account_login TEXT,
  account_type TEXT,
  suspended INTEGER NOT NULL DEFAULT 0,
  removed INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS repositories (
  id TEXT PRIMARY KEY,                  -- GitHub repository id, as text
  installation_id INTEGER,
  full_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT '',
  default_branch TEXT NOT NULL DEFAULT 'main',
  private INTEGER NOT NULL DEFAULT 0,
  html_url TEXT,
  stars INTEGER NOT NULL DEFAULT 0,
  branches_json TEXT NOT NULL DEFAULT '[]',
  ci_json TEXT,
  last_commit_json TEXT,
  removed INTEGER NOT NULL DEFAULT 0,
  synced_at INTEGER,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS repositories_installation ON repositories(installation_id);

CREATE TABLE IF NOT EXISTS user_repos (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  repo_id TEXT NOT NULL,
  PRIMARY KEY (user_id, repo_id)
);

CREATE TABLE IF NOT EXISTS contributors (
  login TEXT PRIMARY KEY,               -- lower-case GitHub login = actorId
  display_login TEXT NOT NULL,
  github_id INTEGER,
  name TEXT,
  avatar_url TEXT,
  is_bot INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS desk_assignments (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  login TEXT NOT NULL,
  desk_id TEXT NOT NULL,
  PRIMARY KEY (user_id, login),
  UNIQUE (user_id, desk_id)
);

CREATE TABLE IF NOT EXISTS pull_requests (
  repo_id TEXT NOT NULL,
  number INTEGER NOT NULL,
  title TEXT NOT NULL,
  branch TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL,
  state TEXT NOT NULL,                  -- open | approved | conflict | merged | closed
  reviewer TEXT,
  head_sha TEXT,
  opened_at TEXT NOT NULL,
  url TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (repo_id, number)
);

CREATE TABLE IF NOT EXISTS issues (
  repo_id TEXT NOT NULL,
  number INTEGER NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  state TEXT NOT NULL,                  -- open | closed
  opened_at TEXT NOT NULL,
  url TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (repo_id, number)
);

CREATE TABLE IF NOT EXISTS events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,              -- deterministic: webhook and backfill agree
  repo_id TEXT NOT NULL,
  type TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  ts TEXT NOT NULL,
  json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS events_repo_ts ON events(repo_id, ts);
CREATE INDEX IF NOT EXISTS events_ts ON events(ts);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id TEXT PRIMARY KEY,                  -- X-GitHub-Delivery
  event TEXT NOT NULL,
  received_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

const g = globalThis as unknown as { __pixelWorldDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (g.__pixelWorldDb) return g.__pixelWorldDb;
  const file = env.databasePath;
  mkdirSync(path.dirname(file), { recursive: true });
  const database = new DatabaseSync(file);
  database.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  database.exec(SCHEMA);
  database.prepare("INSERT INTO meta (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO NOTHING").run(String(SCHEMA_VERSION));
  g.__pixelWorldDb = database;
  pruneOldData(database);
  return database;
}

/** Run fn inside a transaction. node:sqlite has no helper, so BEGIN/COMMIT by hand. */
export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    d.exec("COMMIT");
    return out;
  } catch (err) {
    d.exec("ROLLBACK");
    throw err;
  }
}

/** Keep the database small: events older than 30 days, deliveries older than 7 days, expired sessions. */
function pruneOldData(d: DatabaseSync) {
  const now = Date.now();
  d.prepare("DELETE FROM events WHERE ts < ?").run(new Date(now - 30 * 86400_000).toISOString());
  d.prepare("DELETE FROM webhook_deliveries WHERE received_at < ?").run(now - 7 * 86400_000);
  d.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);
}

export type Row = Record<string, string | number | null>;
