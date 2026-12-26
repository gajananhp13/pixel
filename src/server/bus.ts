/**
 * In-process live bus: ingest publishes newly stored events, every open
 * /api/stream connection receives them. Kept on globalThis so dev reloads
 * don't split publishers and subscribers. One Node process only; several
 * instances would put Redis pub/sub or Postgres LISTEN/NOTIFY here.
 */
import type { DevEvent } from "@/events/types";

export interface StoredEvent {
  seq: number;
  event: DevEvent;
}

export type BusMessage =
  | { kind: "events"; events: StoredEvent[]; /** Backfilled history: feed only, never animated. */ historical?: boolean }
  /** Repository state changed without a visible event (sync finished, PR closed…). */
  | { kind: "state"; repoIds: string[] };

type Listener = (msg: BusMessage) => void;

const g = globalThis as unknown as { __pixelWorldBus?: Set<Listener> };
const listeners = (g.__pixelWorldBus ??= new Set<Listener>());

export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function publish(msg: BusMessage) {
  for (const fn of listeners) {
    try {
      fn(msg);
    } catch (err) {
      console.error("[bus] listener failed", err);
    }
  }
}

export const subscriberCount = () => listeners.size;
