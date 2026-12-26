/**
 * Replays stored events through the same animation path as live events.
 * Replayed events are published with mode "replay": they animate the world
 * but are never re-added to the feed or notifications.
 */
import type { DevEvent } from "./types";
import { eventManager } from "./EventManager";

export interface ReplayStatus {
  active: boolean;
  playing: boolean;
  speed: number;
  index: number;
  total: number;
  current: DevEvent | null;
}

export class ReplayController {
  private events: DevEvent[] = [];
  private index = 0;
  private playing = false;
  private active = false;
  private speed = 1;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<(s: ReplayStatus) => void>();

  onChange(l: (s: ReplayStatus) => void) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  status(): ReplayStatus {
    return {
      active: this.active,
      playing: this.playing,
      speed: this.speed,
      index: this.index,
      total: this.events.length,
      current: this.events[Math.min(this.index, this.events.length - 1)] ?? null,
    };
  }

  load(events: DevEvent[]) {
    this.stop();
    this.events = [...events].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
    this.index = 0;
    this.active = this.events.length > 0;
    this.emit();
  }

  play() {
    if (!this.active || this.playing) return;
    if (this.index >= this.events.length) this.index = 0;
    this.playing = true;
    this.emit();
    this.step(true);
  }

  pause() {
    this.playing = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.emit();
  }

  stop() {
    this.pause();
    this.active = false;
    this.index = 0;
    this.emit();
  }

  setSpeed(speed: number) {
    this.speed = speed;
    this.emit();
  }

  private step(immediate = false) {
    if (!this.playing) return;
    if (this.index >= this.events.length) {
      this.playing = false;
      this.emit();
      return;
    }
    const run = () => {
      if (!this.playing) return;
      const e = this.events[this.index];
      eventManager.publish(e, { mode: "replay" });
      this.index++;
      this.emit();
      const next = this.events[this.index];
      if (!next) {
        this.playing = false;
        this.emit();
        return;
      }
      // compress real gaps: at least 2.2s so animations can play, at most 6s
      const gap = Date.parse(next.timestamp) - Date.parse(e.timestamp);
      const delay = Math.min(6000, Math.max(2200, gap / 120)) / this.speed;
      this.timer = setTimeout(run, delay);
    };
    if (immediate) run();
    else this.timer = setTimeout(run, 800 / this.speed);
  }

  private emit() {
    const s = this.status();
    for (const l of this.listeners) l(s);
  }
}

export const replayController = new ReplayController();
