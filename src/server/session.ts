/**
 * Cookie sessions. The cookie holds a random token; the database stores only
 * its SHA-256, so a leaked database cannot be replayed as a login.
 */
import type { NextRequest, NextResponse } from "next/server";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";
import { env } from "./env";

export const SESSION_COOKIE = "pw_session";
const SESSION_TTL_MS = 30 * 86400_000;

export interface SessionUser {
  id: number;
  login: string;
  name: string | null;
  avatarUrl: string | null;
}

export function createSession(userId: number): { token: string; expires: Date } {
  const token = randomToken();
  const now = Date.now();
  db().prepare("INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run(sha256(token), userId, now, now + SESSION_TTL_MS);
  return { token, expires: new Date(now + SESSION_TTL_MS) };
}

export function setSessionCookie(res: NextResponse, token: string, expires: Date) {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.appUrl.startsWith("https://"),
    path: "/",
    expires,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export function getSessionUser(req: NextRequest): SessionUser | null {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return null;
  const row = db()
    .prepare(
      `SELECT u.id, u.login, u.name, u.avatar_url, s.expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id_hash = ?`,
    )
    .get(sha256(token)) as { id: number; login: string; name: string | null; avatar_url: string | null; expires_at: number } | undefined;
  if (!row || row.expires_at < Date.now()) return null;
  return { id: row.id, login: row.login, name: row.name, avatarUrl: row.avatar_url };
}

export function destroySession(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE id_hash = ?").run(sha256(token));
}
