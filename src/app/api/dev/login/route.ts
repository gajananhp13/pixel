import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { jsonError } from "@/server/http";
import { createSession, setSessionCookie } from "@/server/session";
import { DEV_USER_ID, ensureAccess } from "@/server/workspace";

export const dynamic = "force-dynamic";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * DEVELOPMENT ONLY: signs in a local test user who sees every repository in
 * the database, so the GitHub mode can be tried with test webhooks before a
 * GitHub App exists. Needs DEV_LOGIN=1, `next dev`, and a localhost request.
 */
export async function GET(req: NextRequest) {
  if (!env.devLoginEnabled || !LOCAL_HOSTS.has(req.nextUrl.hostname)) return jsonError(404, "Not found");
  if (!env.sessionSecret) return jsonError(500, "Set SESSION_SECRET in .env.local first.");
  const now = Date.now();
  db()
    .prepare(
      `INSERT INTO users (id, login, name, created_at, updated_at) VALUES (?, 'dev-user', 'Local developer', ?, ?)
       ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at`,
    )
    .run(DEV_USER_ID, now, now);
  await ensureAccess(DEV_USER_ID);
  const { token, expires } = createSession(DEV_USER_ID);
  const res = NextResponse.redirect(new URL("/", req.nextUrl.origin));
  setSessionCookie(res, token, expires);
  return res;
}
