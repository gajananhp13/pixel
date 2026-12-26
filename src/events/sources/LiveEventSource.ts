"use client";
/**
 * LIVE EVENT SOURCE — Phase 2.
 *
 * Receives normalized DevEvents from /api/stream (Server-Sent Events). The
 * server verified, de-duplicated and mapped the GitHub webhooks; this class
 * only forwards them to the EventManager. The browser's EventSource
 * reconnects by itself and sends Last-Event-ID, so the server resends what
 * was missed.
 */
import type { DevEvent, DevEventSource, PublishContext } from "../types";

export type LiveStatus = "connecting" | "live" | "reconnecting";

export interface LiveEventSourceOptions {
  url?: string;
  onStatus?: (s: LiveStatus) => void;
  /** Repository state changed on the server (PR closed, sync finished…). */
  onStateChange?: (repoIds: string[]) => void;
  /** The session is gone (signed out elsewhere, expired). */
  onUnauthorized?: () => void;
}

export class LiveEventSource implements DevEventSource {
  readonly id = "github-live";
  readonly origin = "github" as const;

  private publish: (event: DevEvent, ctx?: Partial<PublishContext>) => void = () => {};
  private es: EventSource | null = null;
  private running = false;
  private everOpened = false;

  constructor(private opts: LiveEventSourceOptions = {}) {}

  attach(publish: (event: DevEvent, ctx?: Partial<PublishContext>) => void) {
    this.publish = publish;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.connect();
  }

  stop() {
    this.running = false;
    this.es?.close();
    this.es = null;
  }

  isRunning() {
    return this.running;
  }

  private connect() {
    this.opts.onStatus?.(this.everOpened ? "reconnecting" : "connecting");
    const es = new EventSource(this.opts.url ?? "/api/stream", { withCredentials: true });
    this.es = es;

    es.addEventListener("hello", () => {
      this.everOpened = true;
      this.opts.onStatus?.("live");
    });
    es.addEventListener("dev", (msg) => this.forward(msg as MessageEvent<string>, "live"));
    es.addEventListener("history", (msg) => this.forward(msg as MessageEvent<string>, "historical"));
    es.addEventListener("state", (msg) => {
      try {
        const { repoIds } = JSON.parse((msg as MessageEvent<string>).data) as { repoIds: string[] };
        this.opts.onStateChange?.(repoIds);
      } catch {
        /* ignore malformed */
      }
    });
    es.onerror = () => {
      if (!this.running) return;
      if (es.readyState === EventSource.CLOSED) {
        // the server refused (401/429) or the stream ended: check why, then retry slowly
        this.es = null;
        this.opts.onStatus?.("reconnecting");
        void fetch("/api/workspace", { credentials: "same-origin" })
          .then((r) => (r.ok ? r.json() : null))
          .then((p: { mode?: string } | null) => {
            if (p?.mode === "mock") this.opts.onUnauthorized?.();
            else if (this.running) setTimeout(() => this.running && !this.es && this.connect(), 5000);
          })
          .catch(() => this.running && setTimeout(() => this.running && !this.es && this.connect(), 10_000));
      } else {
        this.opts.onStatus?.("reconnecting"); // EventSource retries on its own
      }
    };
  }

  private forward(msg: MessageEvent<string>, mode: "live" | "historical") {
    try {
      const event = JSON.parse(msg.data) as DevEvent;
      if (!event?.id || !event.type) return;
      this.publish(event, { mode });
    } catch {
      /* ignore malformed */
    }
  }
}
