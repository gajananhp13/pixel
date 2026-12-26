import type { NextRequest } from "next/server";
import { jsonError, rateLimit } from "@/server/http";
import { getSessionUser } from "@/server/session";
import { latestSeq, listEvents } from "@/server/store";
import { userRepoIds } from "@/server/users";

export const dynamic = "force-dynamic";

/** Stored history for the feed and Replay. ?days=1..30 (default 7), ?limit=1..1000 (default 500). */
export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return jsonError(401, "Sign in to load activity.");
  const limited = rateLimit(`events:${user.id}`, 30, 60_000);
  if (limited) return limited;
  const p = req.nextUrl.searchParams;
  const days = Math.min(30, Math.max(1, Number(p.get("days")) || 7));
  const limit = Math.min(1000, Math.max(1, Number(p.get("limit")) || 500));
  let repoIds = userRepoIds(user.id);
  const repo = p.get("repo");
  if (repo && repo !== "all") repoIds = repoIds.filter((id) => id === repo);
  const since = new Date(Date.now() - days * 86400_000).toISOString();
  const stored = listEvents(repoIds, since, limit);
  return Response.json({ events: stored.map((s) => s.event), cursor: latestSeq() });
}
