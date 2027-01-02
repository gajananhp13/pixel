/**
 * Geometry and drawing helpers shared by the building's walls (Facade.ts) and its roof (Terrace.ts).
 *
 * The building is drawn as a solid seen from the south and above: the roof is lifted by the
 * height of the walls and drawn slightly narrower than the ground floor, so the front and the
 * outer side walls are both visible. Light comes from the upper left; shadows fall to the lower right.
 */
import { MAIN_ENTRANCE, ROWS, T, WORLD_W } from "../world/officeLayout";

export type Ctx = CanvasRenderingContext2D;
export type Pt = readonly [number, number];

export const INK = "#2a2350";
export const FONT = "ui-monospace, Consolas, 'Courier New', monospace";
export const CY = "#22d3ee";
export const MG = "#e879f9";

export const X_WEST = 21 * T;
export const X_EAST = 46 * T;
export const DOOR_CX = (MAIN_ENTRANCE.tx + MAIN_ENTRANCE.w / 2) * T;
export const STORY = 70;
export const SLAB = 8;
export const CAP = 12;
export const PLINTH = 16;

/** Room around the footprint in the facade layer, for shadows and overhangs. */
export const PAD = 72;

export interface Block {
  /** Ground edges and the south edge (px). */
  x0: number;
  x1: number;
  yb: number;
  stories: number;
  seed: number;
  /** Roof edges: the walls lean in as they rise. */
  rx0: number;
  rx1: number;
  /** Wall height, the y of the front roof edge, the top of each storey and of the plinth. */
  h: number;
  y0: number;
  s: number[];
  pl: number;
}

function block(x0: number, x1: number, yb: number, stories: number, seed: number, inL: number, inR: number): Block {
  const h = CAP + stories * STORY + (stories - 1) * SLAB + PLINTH;
  const y0 = yb - h;
  const s = Array.from({ length: stories }, (_, i) => y0 + CAP + i * (STORY + SLAB));
  return { x0, x1, yb, stories, seed, rx0: x0 + inL, rx1: x1 - inR, h, y0, s, pl: s[stories - 1] + STORY };
}

/** The wings are three storeys; the central block with the entrance rises one storey above them. */
export const WEST = block(0, X_WEST, 29 * T, 3, 100, 30, -21);
export const MAIN = block(X_WEST, X_EAST, ROWS * T, 4, 200, 30, 30);
export const EAST = block(X_EAST, WORLD_W, 35 * T, 3, 300, -21, 30);
export const BLOCKS = [WEST, EAST, MAIN];

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const R = (ctx: Ctx, color: string | CanvasGradient, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

export const E = (ctx: Ctx, color: string | CanvasGradient, cx: number, cy: number, rx: number, ry: number) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
};

export const P = (ctx: Ctx, color: string | CanvasGradient, ...pts: Pt[]) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
};

export const L = (ctx: Ctx, color: string, width: number, ...pts: Pt[]) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
};

export const vgrad = (ctx: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
};

const SHADOW = "rgba(24,22,60,0.26)";
const EDGE = "rgba(34,28,66,0.72)";

/** Shadow of something `h` tall standing on (x, y, w, d). */
export function shadow(ctx: Ctx, x: number, y: number, w: number, d: number, h: number, color = SHADOW) {
  const sx = h * 0.6;
  const sy = h * 0.28;
  P(ctx, color, [x + w, y], [x + w + sx, y + sy], [x + w + sx, y + d + sy], [x + sx, y + d + sy], [x, y + d], [x, y]);
}

/** A solid box standing on (x, y, w, d), `h` tall: lit top, shaded front, cast shadow. */
export function box(ctx: Ctx, x: number, y: number, w: number, d: number, h: number, top: string | CanvasGradient, front: string | CanvasGradient, cast = true) {
  if (cast) shadow(ctx, x, y, w, d, h);
  R(ctx, EDGE, x - 1, y - h - 1, w + 2, d + h + 2);
  R(ctx, front, x, y + d - h, w, h);
  R(ctx, "rgba(20,16,50,0.16)", x + w - 3, y + d - h, 3, h);
  R(ctx, top, x, y - h, w, d);
  R(ctx, "rgba(255,255,255,0.4)", x, y - h, w, 1.5);
  R(ctx, "rgba(255,255,255,0.28)", x, y + d - h - 1, w, 1.5);
}

/** Points along a wire hanging between two hooks. */
export function wire(a: Pt, b: Pt, sag: number, n: number): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)] as const;
  });
}
