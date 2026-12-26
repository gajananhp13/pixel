import type { WorldEngine } from "./core/WorldEngine";

/** The single mounted PixelWorld engine, for panels that need to drive it. */
let engine: WorldEngine | null = null;

export function setWorldEngine(e: WorldEngine | null) {
  engine = e;
  // development-only handle for debugging in the browser console
  if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
    (window as unknown as { __pixelWorld?: WorldEngine | null }).__pixelWorld = e;
  }
}

export function getWorldEngine(): WorldEngine | null {
  return engine;
}
