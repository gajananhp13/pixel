/** Plays the demo videos on the theater screen: one hidden <video> per self-hosted demo. */
import { DEMOS } from "@/portfolio/content";

const videos = new Map<string, HTMLVideoElement>();
let active = -1;

export const SLOT_SECONDS = 14;
export const currentDemoIndex = (seconds: number) => Math.floor(seconds / SLOT_SECONDS) % DEMOS.length;

function videoFor(id: string, src: string) {
  let v = videos.get(id);
  if (!v) {
    v = document.createElement("video");
    v.src = src;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "auto";
    videos.set(id, v);
  }
  return v;
}

/** Returns a frame source when the current demo has a playable video. */
export function demoFrame(seconds: number): HTMLVideoElement | null {
  const i = currentDemoIndex(seconds);
  const d = DEMOS[i];
  if (i !== active) {
    active = i;
    for (const v of videos.values()) v.pause();
  }
  if (!d?.mp4) return null;
  const v = videoFor(d.id, d.mp4);
  if (v.paused) void v.play().catch(() => undefined);
  return v.readyState >= 2 && !v.error ? v : null;
}
