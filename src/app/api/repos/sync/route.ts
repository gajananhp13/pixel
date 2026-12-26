import type { NextRequest } from "next/server";
import { jsonError, rateLimit, sameOrigin } from "@/server/http";
import { getSessionUser } from "@/server/session";
import { queueRepoSync } from "@/server/github/sync";
import { refreshUserAccess, userRepoIds } from "@/server/users";
import { DEV_USER_ID, ensureAccess } from "@/server/workspace";

export const dynamic = "force-dynamic";

/** "Sync now": re-read the user's repository access and re-sync every repository. */
export async function POST(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return jsonError(401, "Sign in first.");
  if (!sameOrigin(req)) return jsonError(403, "Cross-site request refused.");
  const limited = rateLimit(`sync:${user.id}`, 2, 5 * 60_000);
  if (limited) return limited;
  try {
    if (user.id === DEV_USER_ID) await ensureAccess(user.id);
    else if (!(await refreshUserAccess(user.id))) return jsonError(401, "Your GitHub authorization expired. Sign in again.", { reauth: true });
  } catch (err) {
    return jsonError(502, "Could not reach GitHub.", { detail: (err as Error).message });
  }
  const ids = userRepoIds(user.id);
  for (const id of ids) queueRepoSync(id);
  return Response.json({ queued: ids.length });
}
