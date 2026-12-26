/** Builds the workspace payload (repos, team, snapshots) for a signed-in user. */
import type { WorkspacePayload } from "@/data/types";
import { db, type Row } from "./db";
import { installUrl } from "./env";
import { publish } from "./bus";
import { buildPeople } from "./people";
import type { SessionUser } from "./session";
import { getRepositories, getSnapshots } from "./store";
import { isSyncing, queueStaleRepos } from "./github/sync";
import { accessRefreshedAt, grantAllRepos, refreshUserAccess, userRepoIds } from "./users";

/** The development login's user id (never a real GitHub id). */
export const DEV_USER_ID = -1;

const ACCESS_TTL_MS = 10 * 60_000;
const refreshing = new Set<number>();

/** Refresh which repositories the user can see. Awaited on first visit, in the background afterwards. */
export async function ensureAccess(userId: number): Promise<"ok" | "reauth"> {
  if (userId === DEV_USER_ID) {
    grantAllRepos(userId);
    return "ok";
  }
  const last = accessRefreshedAt(userId);
  if (!last) {
    const ids = await refreshUserAccess(userId);
    return ids ? "ok" : "reauth";
  }
  if (Date.now() - last > ACCESS_TTL_MS && !refreshing.has(userId)) {
    refreshing.add(userId);
    refreshUserAccess(userId)
      .then((ids) => {
        if (ids) publish({ kind: "state", repoIds: ids });
      })
      .catch((err) => console.warn("[access] refresh failed:", (err as Error).message))
      .finally(() => refreshing.delete(userId));
  }
  return "ok";
}

export function buildWorkspace(user: SessionUser): WorkspacePayload {
  const repoIds = userRepoIds(user.id);
  queueStaleRepos(repoIds);
  const repos = getRepositories(repoIds);
  const owners = new Set(repos.map((r) => r.fullName.split("/")[0]));
  const { team, people } = buildPeople(user.id, repoIds);
  const lastSync = repoIds.length
    ? (db()
        .prepare(`SELECT MAX(synced_at) AS s FROM repositories WHERE id IN (${repoIds.map(() => "?").join(",")})`)
        .get(...repoIds) as Row)
    : null;
  return {
    mode: "github",
    org: owners.size === 1 ? [...owners][0] : user.login,
    user: { login: user.login, name: user.name ?? user.login, avatarUrl: user.avatarUrl ?? undefined },
    installUrl: installUrl(),
    repos,
    team,
    people,
    snapshots: getSnapshots(repoIds),
    syncedAt: lastSync?.s ? new Date(Number(lastSync.s)).toISOString() : undefined,
    syncing: isSyncing(repoIds),
  };
}
