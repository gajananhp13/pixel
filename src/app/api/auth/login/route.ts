import { NextResponse, type NextRequest } from "next/server";
import { env, githubConfigured } from "@/server/env";
import { randomToken } from "@/server/crypto";
import { clientIp, rateLimit } from "@/server/http";

export const dynamic = "force-dynamic";

const OAUTH_STATE_COOKIE = "pw_oauth_state";

/** Starts GitHub sign-in (the GitHub App's user authorization flow). */
export async function GET(req: NextRequest) {
  const limited = rateLimit(`login:${clientIp(req)}`, 20, 60_000);
  if (limited) return limited;
  if (!githubConfigured()) return NextResponse.redirect(new URL("/?auth_error=not_configured", env.appUrl));

  const state = randomToken(24);
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", env.clientId!);
  url.searchParams.set("redirect_uri", `${env.appUrl}/api/auth/callback`);
  url.searchParams.set("state", state);
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.appUrl.startsWith("https://"),
    path: "/api/auth",
    maxAge: 600,
  });
  return res;
}
