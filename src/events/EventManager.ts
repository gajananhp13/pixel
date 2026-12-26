import type {
  DevEvent,
  DevEventSource,
  EventListener,
  PublishContext,
} from "./types";

/**
 * Central event bus. Sources publish normalized events; the store (feed,
 * notifications, stats) and the AnimationManager subscribe.
 *
 * - De-duplicates by event id (Phase 2 webhook redeliveries reuse ids).
 * - Keeps an ordered history used by the feed and by Replay.
 */
export class EventManager {
  private listeners = new Set<EventListener>();
  private seen = new Set<string>();
  private history: DevEvent[] = [];
  private sources = new Map<string, DevEventSource>();

  subscribe(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Returns false when the event was a duplicate and was dropped. */
  publish(event: DevEvent, ctx: Partial<PublishContext> = {}): boolean {
    const full: PublishContext = { mode: ctx.mode ?? "live", manual: ctx.manual };
    if (full.mode !== "replay") {
      if (this.seen.has(event.id)) return false;
      this.seen.add(event.id);
      this.insertChronologically(event);
    }
    for (const listener of this.listeners) {
      try {
        listener(event, full);
      } catch (err) {
        console.error("[EventManager] listener failed", err);
      }
    }
    return true;
  }

  registerSource(source: DevEventSource): void {
    if (this.sources.has(source.id)) return;
    this.sources.set(source.id, source);
    source.attach((event, ctx) => this.publish(event, ctx));
  }

  getSource<T extends DevEventSource>(id: string): T | undefined {
    return this.sources.get(id) as T | undefined;
  }

  /** Chronological (oldest first) copy of every non-replay event. */
  getHistory(): DevEvent[] {
    return [...this.history];
  }

  private insertChronologically(event: DevEvent) {
    const t = Date.parse(event.timestamp);
    let i = this.history.length;
    while (i > 0 && Date.parse(this.history[i - 1].timestamp) > t) i--;
    this.history.splice(i, 0, event);
  }
}

export const eventManager = new EventManager();
