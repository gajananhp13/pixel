/**
 * Signed-in users: their GitHub tokens (encrypted), which repositories they
 * may see, and their saved settings.
 */
import { db, tx, type Row } from "./db";
import { decrypt, encrypt } from "./crypto";
import { asUser, refreshUserToken, type GhInstallation, type GhRepo, type GhUser, type UserTokenResponse } from "./github/client";
import { applyChanges } from "./store";

export function upsertUser(user: GhUser, token: UserTokenResponse) {
  const now = Date.now();
  db()
    .prepare(
      `INSERT INTO users (id, login, name, avatar_url, token_enc, token_expires_at, refresh_enc, refresh_expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET login = excluded.login, name = excluded.name, avatar_url = excluded.avatar_url,
         token_enc = excluded.token_enc, token_expires_at = excluded.token_expires_at,
         refresh_enc = excluded.refresh_enc, refresh_expires_at = excluded.refresh_expires_at, updated_at = excluded.updated_at`,
    )
    .run(
      user.id,
      user.login,
      user.name ?? null,
      user.avatar_url ?? null,
      encrypt(token.access_token),
      token.expires_in ? now + token.expires_in * 1000 : null,
      token.refresh_token ? encrypt(token.refresh_token) : null,
      token.refresh_token_expires_in ? now + token.refresh_token_expires_in * 1000 : null,
      now,
      now,
    );
}

/** A usable user token, refreshed when it is about to expire. Null when the user must sign in again. */
export async function userToken(userId: number): Promise<string | null> {
  const row = db().prepare("SELECT token_enc, token_expires_at, refresh_enc, refresh_expires_at FROM users WHERE id = ?").get(userId) as Row | undefined;
  if (!row?.token_enc) return null;
  const expiresAt = row.token_expires_at ? Number(row.token_expires_at) : null;
  if (!expiresAt || expiresAt - 60_000 > Date.now()) return decrypt(String(row.token_enc));
  const refresh = row.refresh_enc ? decrypt(String(row.refresh_enc)) : null;
  if (!refresh || (row.refresh_expires_at && Number(row.refresh_expires_at) < Date.now())) return null;
  try {
    const t = await refreshUserToken(refresh);
    const now = Date.now();
    db()
      .prepare("UPDATE users SET token_enc = ?, token_expires_at = ?, refresh_enc = ?, refresh_expires_at = ?, updated_at = ? WHERE id = ?")
      .run(
        encrypt(t.access_token),
        t.expires_in ? now + t.expires_in * 1000 : null,
        t.refresh_token ? encrypt(t.refresh_token) : row.refresh_enc,
        t.refresh_token_expires_in ? now + t.refresh_token_expires_in * 1000 : row.refresh_expires_at,
        now,
        userId,
      );
    return t.access_token;
  } catch (err) {
    console.warn("[users] token refresh failed", (err as Error).message);
    return null;
  }
}

export function userRepoIds(userId: number): string[] {
  return (
    db()
      .prepare(
        `SELECT ur.repo_id FROM user_repos ur JOIN repositories r ON r.id = ur.repo_id
          LEFT JOIN installations i ON i.id = r.installation_id
          WHERE ur.user_id = ? AND r.removed = 0 AND COALESCE(i.removed, 0) = 0 AND COALESCE(i.suspended, 0) = 0`,
      )
      .all(userId) as Row[]
  ).map((r) => String(r.repo_id));
}

export function accessRefreshedAt(userId: number): number {
  const row = db().prepare("SELECT access_refreshed_at FROM users WHERE id = ?").get(userId) as Row | undefined;
  return Number(row?.access_refreshed_at ?? 0);
}

/** Grant a user every non-removed repository (development login only). */
export function grantAllRepos(userId: number) {
  tx(() => {
    db().prepare("DELETE FROM user_repos WHERE user_id = ?").run(userId);
    db().prepare("INSERT INTO user_repos (user_id, repo_id) SELECT ?, id FROM repositories WHERE removed = 0").run(userId);
    db().prepare("UPDATE users SET access_refreshed_at = ? WHERE id = ?").run(Date.now(), userId);
  });
}

/**
 * Rebuilds the list of repositories a user can see: the repositories of every
 * installation of our app that the user can access, as GitHub reports it.
 * Returns the repository ids, or null when the user's token is no longer valid.
 */
export async function refreshUserAccess(userId: number): Promise<string[] | null> {
  const token = await userToken(userId);
  if (!token) return null;
  const installs = await asUser<{ installations: GhInstallation[] }>(userId, token, "/user/installations?per_page=100");
  const repoIds: string[] = [];
  for (const inst of installs.installations) {
    if (inst.suspended_at) continue;
    let page = 1;
    // at most 300 repositories per installation
    while (page <= 3) {
      const res = await asUser<{ repositories: GhRepo[]; total_count: number }>(userId, token, `/user/installations/${inst.id}/repositories?per_page=100&page=${page}`);
      tx(() => {
        applyChanges([{ kind: "installation.upsert", installation: inst }, ...res.repositories.map((repo) => ({ kind: "repo.upsert" as const, repo, installationId: inst.id }))]);
      });
      repoIds.push(...res.repositories.map((r) => String(r.id)));
      if (res.repositories.length < 100) break;
      page++;
    }
  }
  tx(() => {
    db().prepare("DELETE FROM user_repos WHERE user_id = ?").run(userId);
    const ins = db().prepare("INSERT OR IGNORE INTO user_repos (user_id, repo_id) VALUES (?, ?)");
    for (const id of repoIds) ins.run(userId, id);
    db().prepare("UPDATE users SET access_refreshed_at = ? WHERE id = ?").run(Date.now(), userId);
  });
  return repoIds;
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** Allowed keys and their types: anything else is dropped. */
const SETTING_TYPES = {
  showNames: "boolean",
  showRoomLabels: "boolean",
  ambient: "boolean",
  reduceMotion: "boolean",
  toasts: "boolean",
  intervalMs: "number",
  animationSpeed: "number",
} as const;

export function sanitizeSettings(input: unknown): Record<string, boolean | number> {
  const out: Record<string, boolean | number> = {};
  if (!input || typeof input !== "object") return out;
  for (const [k, type] of Object.entries(SETTING_TYPES)) {
    const v = (input as Record<string, unknown>)[k];
    if (typeof v !== type) continue;
    if (type === "number") {
      const n = v as number;
      if (!Number.isFinite(n)) continue;
      out[k] = k === "intervalMs" ? Math.min(60_000, Math.max(1500, n)) : Math.min(4, Math.max(0.25, n));
    } else out[k] = v as boolean;
  }
  return out;
}

export function getSettings(userId: number): Record<string, boolean | number> {
  const row = db().prepare("SELECT json FROM user_settings WHERE user_id = ?").get(userId) as Row | undefined;
  if (!row) return {};
  try {
    return sanitizeSettings(JSON.parse(String(row.json)));
  } catch {
    return {};
  }
}

export function saveSettings(userId: number, settings: Record<string, boolean | number>) {
  const merged = { ...getSettings(userId), ...settings };
  db()
    .prepare("INSERT INTO user_settings (user_id, json, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at")
    .run(userId, JSON.stringify(merged), Date.now());
  return merged;
}
