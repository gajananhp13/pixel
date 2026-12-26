import type { NextRequest } from "next/server";
import { env } from "@/server/env";
import { verifyWebhookSignature } from "@/server/crypto";
import { jsonError } from "@/server/http";
import { handleWebhook } from "@/server/github/sync";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 10 * 1024 * 1024;
const HANDLED = new Set(["ping", "push", "pull_request", "pull_request_review", "issues", "workflow_run", "installation", "installation_repositories", "repository"]);

/**
 * GitHub App webhook receiver.
 * 1. verify X-Hub-Signature-256 over the raw body
 * 2. de-duplicate by X-GitHub-Delivery (stored with the changes, atomically)
 * 3. map to DevEvents, persist, publish to live streams
 */
export async function POST(req: NextRequest) {
  const secret = env.webhookSecret;
  if (!secret) return jsonError(503, "Webhook secret is not configured.");

  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return jsonError(413, "Payload too large.");
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return jsonError(413, "Payload too large.");

  if (!verifyWebhookSignature(raw, req.headers.get("x-hub-signature-256"), secret)) {
    return jsonError(401, "Invalid signature.");
  }

  const event = req.headers.get("x-github-event") ?? "";
  const delivery = req.headers.get("x-github-delivery") ?? "";
  if (!event || !/^[\w-]{1,100}$/.test(delivery)) return jsonError(400, "Missing GitHub event headers.");
  if (!HANDLED.has(event)) return Response.json({ ok: true, ignored: event });

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(raw);
  } catch {
    return jsonError(400, "Body is not JSON.");
  }

  try {
    const result = handleWebhook(event, delivery, payload);
    if (result === "duplicate") return Response.json({ ok: true, duplicate: true });
    return Response.json({ ok: true, ...result }, { status: 202 });
  } catch (err) {
    // not recorded as delivered: GitHub's "Redeliver" will retry it
    console.error(`[webhook] ${event} ${delivery} failed:`, err);
    return jsonError(500, "Failed to process webhook.");
  }
}
