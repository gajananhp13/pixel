import type { NextRequest } from "next/server";
import type { WorkspacePayload } from "@/data/types";
import { env, githubConfigured, installUrl, signInAvailable } from "@/server/env";
import { clientIp, jsonError, rateLimit } from "@/server/http";
import { getSessionUser } from "@/server/session";
import { buildWorkspace, ensureAccess } from "@/server/workspace";
import { GitHubError } from "@/server/github/client";

export const dynamic = "force-dynamic";

const mock = (reason: WorkspacePayload["reason"]): WorkspacePayload => ({
  mode: "mock",
  reason,
  signInAvailable: signInAvailable(),
  signInUrl: githubConfigured() ? "/api/auth/login" : env.devLoginEnabled ? "/api/dev/login" : undefined,
  installUrl: installUrl(),
  org: "",
  repos: [],
  team: [],
  people: [],
  snapshots: [],
});

/**
 * The signed-in user's workspace. Signed-out visitors (or a server without a
 * GitHub App) get mode "mock" and the browser runs the Phase 1 simulator.
 */
export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return Response.json(mock(signInAvailable() ? "signed_out" : "not_configured"));
  const limited = rateLimit(`workspace:${user.id}`, 60, 60_000);
  if (limited) return limited;
  try {
    const access = await ensureAccess(user.id);
    if (access === "reauth") return jsonError(401, "Your GitHub authorization expired. Sign in again.", { reauth: true });
    return Response.json(buildWorkspace(user));
  } catch (err) {
    if (err instanceof GitHubError && err.status === 429) {
      return jsonError(503, "GitHub's rate limit was reached. Try again in a few minutes.", { retryAt: err.rateLimitedUntil });
    }
    console.error("[workspace]", err);
    return jsonError(502, "Could not load your repositories from GitHub.", { detail: (err as Error).message });
  }
}
