/** Small helpers shared by the route handlers: errors, rate limits, same-origin checks. */
import { NextResponse, type NextRequest } from "next/server";
import { env } from "./env";

export function jsonError(status: number, error: string, extra: Record<string, unknown> = {}, headers?: HeadersInit) {
  return NextResponse.json({ error, ...extra }, { status, headers });
}

// ---------------------------------------------------------------------------
// Rate limiting: fixed windows kept in memory. Good enough for one Node
// process; a multi-instance deployment would move this to Redis.
// ---------------------------------------------------------------------------

interface Bucket {
  count: number;
  resetAt: number;
}

const g = globalThis as unknown as { __pixelWorldRate?: Map<string, Bucket> };
const buckets = (g.__pixelWorldRate ??= new Map<string, Bucket>());

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/**
 * Returns null when allowed, or a 429 response when the key used up `limit`
 * requests in the current `windowMs`.
 */
export function rateLimit(key: string, limit: number, windowMs: number): NextResponse | null {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count++;
  if (b.count <= limit) return null;
  const retryAfter = Math.max(1, Math.ceil((b.resetAt - now) / 1000));
  return jsonError(429, "Too many requests, try again shortly.", { retryAfter }, { "Retry-After": String(retryAfter) });
}

/**
 * Rejects cross-site state-changing requests. Browsers send Origin on
 * POST/PUT/DELETE; it must match the app's own origin.
 */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const allowed = new Set([new URL(env.appUrl).origin, req.nextUrl.origin]);
  return allowed.has(origin);
}
