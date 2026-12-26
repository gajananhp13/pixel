import type { NextRequest } from "next/server";
import { subscribe, type BusMessage, type StoredEvent } from "@/server/bus";
import { jsonError } from "@/server/http";
import { getSessionUser } from "@/server/session";
import { eventsAfter, latestSeq } from "@/server/store";
import { userRepoIds } from "@/server/users";

export const dynamic = "force-dynamic";

const MAX_STREAMS_PER_USER = 6;
const HEARTBEAT_MS = 25_000;
const ACCESS_REFRESH_MS = 60_000;
/** Events missed by less than this during a reconnect still animate. */
const LIVE_GRACE_MS = 2 * 60_000;

const g = globalThis as unknown as { __pwStreams?: Map<number, number> };
const openStreams = (g.__pwStreams ??= new Map<number, number>());

/**
 * Live events over Server-Sent Events. Each message carries the event's
 * database sequence as its id, so the browser's automatic reconnect resumes
 * with Last-Event-ID and nothing is lost.
 */
export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return jsonError(401, "Sign in to receive live events.");
  if ((openStreams.get(user.id) ?? 0) >= MAX_STREAMS_PER_USER) return jsonError(429, "Too many open live connections. Close another tab.");

  const resumeFrom = Number(req.headers.get("last-event-id") ?? req.nextUrl.searchParams.get("after") ?? 0) || 0;
  const encoder = new TextEncoder();
  let allowed = new Set(userRepoIds(user.id));
  let allowedAt = Date.now();
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      openStreams.set(user.id, (openStreams.get(user.id) ?? 0) + 1);

      const send = (text: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          cleanup();
        }
      };
      const refreshAllowed = (force = false) => {
        if (force || Date.now() - allowedAt > ACCESS_REFRESH_MS) {
          allowed = new Set(userRepoIds(user.id));
          allowedAt = Date.now();
        }
      };
      const sendEvent = (s: StoredEvent, historical: boolean) => {
        send(`id: ${s.seq}\nevent: ${historical ? "history" : "dev"}\ndata: ${JSON.stringify(s.event)}\n\n`);
      };

      send(`retry: 5000\nevent: hello\ndata: ${JSON.stringify({ cursor: latestSeq() })}\n\n`);

      if (resumeFrom > 0) {
        for (const s of eventsAfter([...allowed], resumeFrom)) {
          sendEvent(s, Date.now() - Date.parse(s.event.timestamp) > LIVE_GRACE_MS);
        }
      }

      const unsubscribe = subscribe((msg: BusMessage) => {
        if (msg.kind === "state") {
          refreshAllowed(true);
          const visible = msg.repoIds.filter((id) => allowed.has(id));
          // a repository that just appeared or disappeared also changes the workspace
          if (visible.length || msg.repoIds.length) send(`event: state\ndata: ${JSON.stringify({ repoIds: visible })}\n\n`);
          return;
        }
        refreshAllowed();
        for (const s of msg.events) if (allowed.has(s.event.repoId)) sendEvent(s, !!msg.historical);
      });
      const heartbeat = setInterval(() => send(`: ping ${Date.now()}\n\n`), HEARTBEAT_MS);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        openStreams.set(user.id, Math.max(0, (openStreams.get(user.id) ?? 1) - 1));
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      req.signal.addEventListener("abort", () => cleanup());
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
