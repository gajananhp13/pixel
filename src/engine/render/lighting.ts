/**
 * Night lighting for pre-rendered layers. A scene is painted in its day colours, then
 * multiplied by a light map: a dark blue ambient with a pool of light around each lamp.
 * Whatever stands under a lamp keeps its real colour instead of being painted over.
 */

type Ctx = CanvasRenderingContext2D;
export type Rgb = readonly [number, number, number];

export const WARM: Rgb = [255, 186, 104];
export const AMBER: Rgb = [255, 150, 66];
export const COOL: Rgb = [176, 206, 255];
export const CYAN: Rgb = [70, 214, 238];
export const PINK: Rgb = [240, 130, 230];

export interface Light {
  x: number;
  y: number;
  r: number;
  c: Rgb;
  /** Brightness at the centre, 0..1. */
  a: number;
  /** Vertical squash: light lying on the ground is seen at an angle. */
  sy?: number;
}

/** The light map is this many times smaller than the layer: gradients don't need the detail. */
const SCALE = 4;

function pool(ctx: Ctx, l: Light, op: GlobalCompositeOperation) {
  const sy = l.sy ?? 0.8;
  ctx.save();
  ctx.globalCompositeOperation = op;
  ctx.translate(l.x, l.y);
  ctx.scale(1, sy);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, l.r);
  const c = l.c.join(",");
  g.addColorStop(0, `rgba(${c},${l.a})`);
  g.addColorStop(0.45, `rgba(${c},${l.a * 0.45})`);
  g.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-l.r, -l.r, l.r * 2, l.r * 2);
  ctx.restore();
}

/** A map of ambient plus lamps covering `area` (in the coordinates the lights use). */
export function buildLightMap(area: { x: number; y: number; w: number; h: number }, ambient: string, lights: Light[]): HTMLCanvasElement {
  const map = document.createElement("canvas");
  map.width = Math.ceil(area.w / SCALE);
  map.height = Math.ceil(area.h / SCALE);
  const m = map.getContext("2d")!;
  m.fillStyle = ambient;
  m.fillRect(0, 0, map.width, map.height);
  m.scale(1 / SCALE, 1 / SCALE);
  m.translate(-area.x, -area.y);
  for (const l of lights) pool(m, l, "lighter");
  return map;
}

/** Darken `area` of a finished layer to night, easing in over the top `feather` px. The area must be opaque (clip first otherwise). */
export function applyNight(ctx: Ctx, area: { x: number; y: number; w: number; h: number }, ambient: string, lights: Light[], feather = 0) {
  const map = buildLightMap(area, ambient, lights);
  if (feather) {
    const m = map.getContext("2d")!;
    const g = m.createLinearGradient(0, area.y, 0, area.y + feather);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "rgba(255,255,255,0)");
    m.fillStyle = g;
    m.fillRect(area.x, area.y, area.w, feather);
  }
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(map, area.x, area.y, area.w, area.h);
  ctx.restore();
}

/** The glow around a light source itself, added on top. */
export function bloom(ctx: Ctx, x: number, y: number, r: number, c: Rgb, a: number, sy = 1) {
  pool(ctx, { x, y, r, c, a, sy }, "lighter");
}
