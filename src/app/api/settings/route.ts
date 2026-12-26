import type { NextRequest } from "next/server";
import { jsonError, rateLimit, sameOrigin } from "@/server/http";
import { getSessionUser } from "@/server/session";
import { getSettings, sanitizeSettings, saveSettings } from "@/server/users";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return jsonError(401, "Sign in to load settings.");
  return Response.json({ settings: getSettings(user.id) });
}

export async function PUT(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return jsonError(401, "Sign in to save settings.");
  if (!sameOrigin(req)) return jsonError(403, "Cross-site request refused.");
  const limited = rateLimit(`settings:${user.id}`, 30, 60_000);
  if (limited) return limited;
  const text = await req.text();
  if (text.length > 4096) return jsonError(413, "Settings payload too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return jsonError(400, "Invalid JSON.");
  }
  return Response.json({ settings: saveSettings(user.id, sanitizeSettings(body)) });
}
