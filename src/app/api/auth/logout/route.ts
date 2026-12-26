import { NextResponse, type NextRequest } from "next/server";
import { jsonError, sameOrigin } from "@/server/http";
import { clearSessionCookie, destroySession } from "@/server/session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return jsonError(403, "Cross-site request refused.");
  destroySession(req);
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
