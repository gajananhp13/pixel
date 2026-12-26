import { env, githubConfigured, missingGithubConfig, signInAvailable } from "@/server/env";
import { db } from "@/server/db";
import { subscriberCount } from "@/server/bus";

export const dynamic = "force-dynamic";

/** Setup check: which settings are missing (names only, never values) and whether the database opens. */
export async function GET() {
  let database = "ok";
  try {
    db().prepare("SELECT 1").get();
  } catch (err) {
    database = (err as Error).message;
  }
  return Response.json({
    ok: database === "ok",
    database,
    githubConfigured: githubConfigured(),
    missing: missingGithubConfig(),
    signInAvailable: signInAvailable(),
    devLogin: env.devLoginEnabled,
    liveConnections: subscriberCount(),
  });
}
