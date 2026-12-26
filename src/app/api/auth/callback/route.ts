import { NextResponse, type NextRequest } from "next/server";
import { env, githubConfigured } from "@/server/env";
import { safeEqual } from "@/server/crypto";
import { clientIp, rateLimit } from "@/server/http";
import { asUser, exchangeOAuthCode, type GhUser } from "@/server/github/client";
import { createSession, setSessionCookie } from "@/server/session";
import { upsertUser } from "@/server/users";
import { ensureAccess } from "@/server/workspace";

export const dynamic = "force-dynamic";

const fail = (reason: string) => {
  const res = NextResponse.redirect(new URL(`/?auth_error=${encodeURIComponent(reason)}`, env.appUrl));
  res.cookies.set("pw_oauth_state", "", { path: "/api/auth", maxAge: 0 });
  return res;
};

/** GitHub redirects here after the user authorizes the app. */
export async function GET(req: NextRequest) {
  const limited = rateLimit(`callback:${clientIp(req)}`, 20, 60_000);
  if (limited) return limited;
  if (!githubConfigured()) return fail("not_configured");

  const params = req.nextUrl.searchParams;
  if (params.get("error")) return fail(params.get("error") === "access_denied" ? "denied" : "github_error");
  const code = params.get("code");
  const state = params.get("state");
  const expected = req.cookies.get("pw_oauth_state")?.value;
  // installing the app from GitHub can land here without our state cookie: start a normal sign-in
  if (code && !expected && params.get("setup_action")) return NextResponse.redirect(new URL("/api/auth/login", env.appUrl));
  if (!code || !state || !expected || !safeEqual(state, expected)) return fail("state_mismatch");

  try {
    const token = await exchangeOAuthCode(code, `${env.appUrl}/api/auth/callback`);
    const ghUser = await asUser<GhUser>(0, token.access_token, "/user");
    upsertUser(ghUser, token);
    try {
      await ensureAccess(ghUser.id);
    } catch (err) {
      // the workspace retries this on load; signing in should still succeed
      console.warn("[auth] could not load repositories yet:", (err as Error).message);
    }
    const { token: sessionToken, expires } = createSession(ghUser.id);
    const res = NextResponse.redirect(new URL("/", env.appUrl));
    setSessionCookie(res, sessionToken, expires);
    res.cookies.set("pw_oauth_state", "", { path: "/api/auth", maxAge: 0 });
    return res;
  } catch (err) {
    console.error("[auth] sign-in failed:", (err as Error).message);
    return fail("exchange_failed");
  }
}
