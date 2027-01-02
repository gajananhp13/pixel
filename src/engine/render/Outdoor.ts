/**
 * The neighbourhood around the portfolio office: a Pune-themed outdoor scene drawn in
 * code around the office (which itself is untouched). Static parts are
 * pre-rendered once for day and once for night; autos, clouds, birds, twinkling stars and
 * fireflies are drawn every frame.
 *
 * Layout (world tiles, office = x 0..45, y 0..40):
 *   north  hills with a Sinhagad-style fort wall, a tree line
 *   west   the Mula-Mutha river with ghats
 *   east   an IT-park rooftop and parking
 *   south  footpath, main road with autos, Shaniwar Wada-style gate, chai tapri
 */
import { COLS, ROWS, T, WORLD_H, WORLD_W } from "../world/officeLayout";
import { AMBER, applyNight, bloom, COOL, CYAN, WARM, type Light } from "./lighting";

/** Margin of outdoor scenery around the office, in tiles. */
/** painted margin around the office, in tiles: wide to the sides, shorter above and below */
export const OUT_MX = 34;
export const OUT_MY = 18;
export const OUT_M = OUT_MY;
const MX = OUT_MX * T;
const MY = OUT_MY * T;
export const OUT_W = WORLD_W + 2 * MX;
export const OUT_H = WORLD_H + 2 * MY;

const ROAD = { y0: 44, y1: 49 }; // tiles
const RIVER = { x0: -13, x1: -8 };
const DOOR_X = 33.5;

/** Sun and moon take turns in the sky (px). The moon hangs over a gap between the peaks. */
const SUN = { x: 34 * T, y: -15.6 * T };
const MOON = { x: 42.2 * T, y: -15.7 * T, r: 50 };

interface Range {
  top: number;
  base: number;
  light: string;
  dark: string;
  ridge: string;
  peaks: number;
  seed: number;
  snow?: string;
}

/** The river's winding centre line and half-width (pixels) at a given world y; straight under the bridge. */
export function riverCourse(yPx: number) {
  const roadMid = (ROAD.y0 + ROAD.y1) / 2;
  const riverMid = (RIVER.x0 + RIVER.x1) / 2;
  const t = yPx / T;
  const taper = Math.min(1, Math.abs(t - roadMid) / 5);
  const wob = (Math.sin(t * 0.33) * 1.6 + Math.sin(t * 0.87 + 1) * 0.6) * taper;
  const half = (2.5 + Math.sin(t * 0.5 + 2) * 0.55) * T;
  return { cx: (riverMid + wob) * T, half };
}
/** Road rows (tiles), for walking logic. */
export const ROAD_ROWS = ROAD;

// ---------------------------------------------------------------------------
// sprites (public/assets/outdoor): nature from "Nature objects", vehicles from the transport set
// ---------------------------------------------------------------------------

const NATURE = {
  bush: [2, 3, 4, 5, 6, 7, 8, 9, 12],
  hedge: [10, 11],
  plant: [24, 25, 27, 28],
  flower: [32, 33, 34, 35, 36, 37],
  grass: [29, 30, 38, 39, 40, 41],
};
const VEHICLES = { bus: "02", truck: "07", police: "12", car1: "13", car2: "14", heli: "15", ambulance: "16", scooter1: "18", scooter2: "19" } as const;
type VehicleKey = keyof typeof VEHICLES;

const sprites = new Map<string, HTMLImageElement>();
let spritesReady: Promise<void> | null = null;

/** Load every outdoor sprite once; resolves even if some fail (code art fills in). */
export function loadOutdoorSprites(): Promise<void> {
  if (spritesReady) return spritesReady;
  const keys = [...Object.values(NATURE).flat().map((n) => `nature-${n}`), ...Object.values(VEHICLES).map((v) => `vehicle-${v}`)];
  spritesReady = Promise.all(
    keys.map(
      (k) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            sprites.set(k, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = `/assets/outdoor/${k}.webp`;
        }),
    ),
  ).then(() => undefined);
  return spritesReady;
}

const sprite = (k: string) => sprites.get(k);
const vehicle = (k: VehicleKey) => sprites.get(`vehicle-${VEHICLES[k]}`);

/** Draw a sprite with its feet at (x, y), scaled. */
function stamp(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, scale: number, flip = false) {
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

import { getOutObjects, setOutDefaults, type OutObj } from "../world/outdoorEdits";

type Rect = { x: number; y: number; w: number; h: number };
const inside = (x: number, y: number, r: Rect) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

export function buildOutdoorLayer(night: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = OUT_W;
  c.height = OUT_H;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  // draw in world pixels: (0,0) = office top-left
  ctx.translate(MX, MY);
  const px = (t: number) => t * T;
  const rand = rng(1411);
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // ---- grass with tufts
  fill("#79b54f", -MX, -MY, OUT_W, OUT_H);
  for (let i = 0; i < 2600; i++) {
    const x = -MX + rand() * OUT_W;
    const y = -MY + rand() * OUT_H;
    fill(rand() < 0.5 ? "#6aa544" : "#8cc45c", Math.round(x), Math.round(y), 3, 2);
  }

  // ---- north: sky, sun or moon, and the Sahyadri ranges (a raised, angled view)
  const horizon = px(-10.5);
  if (night) nightSky(ctx, horizon);
  else daySky(ctx, horizon);
  // four mountain ranges, far to near: lit/shaded faces, ridge lines, snow caps and mist
  const ranges: Range[] = [
    { top: px(-16.4), base: horizon + 10, peaks: 7, seed: 7, ...(night ? { light: "#6e7fc4", dark: "#3f4d94", ridge: "#1c2866", snow: "#d6e1ff" } : { light: "#aebfe6", dark: "#dbe5f6", ridge: "#6f84bd", snow: "#ffffff" }) },
    { top: px(-15.4), base: horizon + 30, peaks: 6, seed: 13, ...(night ? { light: "#4d60a8", dark: "#2e3d80", ridge: "#18235e" } : { light: "#90a9cc", dark: "#c6d5ea", ridge: "#5d789f" }) },
    { top: px(-14.2), base: horizon + 46, peaks: 5, seed: 19, ...(night ? { light: "#36558a", dark: "#243c6c", ridge: "#142544" } : { light: "#6f9a82", dark: "#afcdb0", ridge: "#3f6b52" }) },
    { top: px(-13.2), base: px(-8.6), peaks: 4, seed: 31, ...(night ? { light: "#2b5a54", dark: "#1d4142", ridge: "#10302f" } : { light: "#4f8e4a", dark: "#8dc16f", ridge: "#2f6a2c" }) },
  ];
  for (const r of ranges) drawRange(ctx, r, night);
  // pine trees dotting the nearest slope
  const pr = rng(91);
  for (let i = 0; i < 140; i++) {
    const tx = Math.round(-MX + pr() * OUT_W);
    const ty = Math.round(px(-10.6) + pr() * px(2));
    fill(night ? "#142c33" : "#3d6b2c", tx, ty - 10, 3, 10);
    fill(night ? "#1d4342" : "#4f8a38", tx - 2, ty - 7, 7, 4);
    fill(night ? "#1d4342" : "#4f8a38", tx - 1, ty - 12, 5, 4);
  }
  // grass foreground rises into the near range
  fill("#79b54f", -MX, px(-8.6), OUT_W, 6);

  // ---- west: Mula-Mutha river with ghats
  const riverTop = px(-8.6);
  const roadMid = (ROAD.y0 + ROAD.y1) / 2;
  const course = riverCourse;
  const rr2 = rng(404);
  for (let y = riverTop; y < OUT_H - MY; y += 2) {
    const { cx, half } = course(y);
    const jitter = Math.round((rr2() - 0.5) * 3);
    fill("#cdbb8c", Math.round(cx - half - 14 + jitter), y, Math.round(half * 2 + 28), 2); // sandy bank
    fill("#b9a577", Math.round(cx - half - 14 + jitter), y, 3, 2);
    fill("#b9a577", Math.round(cx + half + 11 + jitter), y, 3, 2);
    fill("#7fbf5a", Math.round(cx - half - 8), y, 2, 2); // reeds line
    fill("#8fd0f0", Math.round(cx - half), y, Math.round(half * 2), 2); // shallows
    fill("#5aa9dc", Math.round(cx - half + 5), y, Math.round(half * 2 - 10), 2);
    fill("#3f8ec9", Math.round(cx - half * 0.55), y, Math.round(half * 1.1), 2); // deep channel
    fill("#e8f6ff", Math.round(cx - half), y, 2, 2); // foam at the edges
    fill("#e8f6ff", Math.round(cx + half - 2), y, 2, 2);
  }
  // flowing ripples that follow the current
  for (let i = 0; i < 260; i++) {
    const y = Math.round(riverTop + rand() * (OUT_H - MY - riverTop));
    const { cx, half } = course(y);
    const x = Math.round(cx + (rand() - 0.5) * (half * 1.7));
    fill(rand() < 0.5 ? "#a9dcf7" : "#2f7fba", x, y, 8 + Math.round(rand() * 12), 2);
  }
  // rocks and lily pads
  for (let i = 0; i < 26; i++) {
    const y = Math.round(riverTop + 40 + rand() * (OUT_H - MY - riverTop - 80));
    if (Math.abs(y / T - roadMid) < 4) continue;
    const { cx, half } = course(y);
    const x = Math.round(cx + (rand() - 0.5) * (half * 1.5));
    if (i % 3 === 0) {
      fill("#6b7280", x, y, 10, 6);
      fill("#9ca3af", x + 1, y, 8, 3);
      fill("rgba(255,255,255,0.5)", x - 2, y + 6, 14, 2);
    } else {
      fill("#4c9a3f", x, y, 8, 4);
      fill("#6fc15a", x + 1, y, 5, 2);
      if (i % 4 === 0) fill("#f9a8d4", x + 3, y - 1, 2, 2);
    }
  }
  label(ctx, "MULA-MUTHA", px((RIVER.x0 + RIVER.x1) / 2), px(4), "#0c4a6e", "#e0f2fe");

  // ---- east: IT park rooftop + parking
  const itp = { x: px(COLS + 5), y: px(2), w: px(10), h: px(22) };
  fill("#2a2350", itp.x - 2, itp.y - 2, itp.w + 4, itp.h + 8);
  fill("#b8bccb", itp.x, itp.y, itp.w, itp.h);
  fill("#9ea3b5", itp.x, itp.y + itp.h, itp.w, 6);
  for (let i = 0; i < 6; i++) fill("#3b5b8f", itp.x + 14 + (i % 2) * 150, itp.y + 20 + Math.floor(i / 2) * 60, 120, 40); // solar
  for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) fill("#5577ad", itp.x + 18 + (i % 2) * 150 + k * 20, itp.y + 22 + Math.floor(i / 2) * 60, 2, 36);
  for (let i = 0; i < 4; i++) fill("#e5e7eb", itp.x + 30 + i * 64, itp.y + px(14), 40, 26); // AC units
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(itp.x + itp.w / 2, itp.y + px(18.5), 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 36px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillText("H", itp.x + itp.w / 2, itp.y + px(18.5) + 13);
  const heli = vehicle("heli");
  if (heli) stamp(ctx, heli, itp.x + itp.w / 2, itp.y + px(18.5) + 34, 0.36);
  label(ctx, "IT PARK", itp.x + itp.w / 2, itp.y - 14, "#ffffff", "#2a2350");
  // parking
  const lot = { x: px(COLS + 4), y: px(27), w: px(12), h: px(14) };
  fill("#6b6b74", lot.x, lot.y, lot.w, lot.h);
  const carCols = ["#ef4444", "#f8fafc", "#3b82f6", "#facc15", "#10b981", "#94a3b8"];
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < 6; k++) {
      const x = lot.x + 12 + k * 62;
      const y = lot.y + 16 + r * 146;
      fill("#f5f5f5", x - 6, y - 4, 2, 64);
      if (rand() < 0.7) {
        car(ctx, x + 6, y, carCols[Math.floor(rand() * carCols.length)]);
      }
    }

  // ---- building apron + walkway from the door
  fill("#cfc6b1", -12, -12, WORLD_W + 24, WORLD_H + 24);
  fill("#bdb39b", -12, WORLD_H + 6, WORLD_W + 24, 6);
  // the south-west corner of the building footprint is open lawn
  const lawn = { x: -12, y: px(29), w: px(21) + 12, h: WORLD_H + 12 - px(29) };
  const lawn2 = { x: px(46), y: px(35), w: WORLD_W + 12 - px(46), h: WORLD_H + 12 - px(35) };
  const lr = rng(77);
  for (const l of [lawn, lawn2]) {
    fill("#79b54f", l.x, l.y, l.w, l.h);
    for (let i = 0; i < 90; i++) fill(lr() < 0.5 ? "#6aa544" : "#8cc45c", Math.round(l.x + lr() * l.w), Math.round(l.y + lr() * l.h), 3, 2);
  }
  fill("#d9d0bb", px(DOOR_X - 2), WORLD_H, px(4), px(ROAD.y0 - ROWS));
  for (let y = WORLD_H; y < px(ROAD.y0); y += 16) fill("#c5bba3", px(DOOR_X - 2), y, px(4), 2);

  // ---- south: footpaths + main road (spans the whole width, bridge over the river)
  const fp = (ty: number) => {
    fill("#d6cdb8", -MX, px(ty), OUT_W, px(1));
    for (let x = -MX; x < OUT_W; x += 16) fill("#c3b99f", x, px(ty), 2, px(1));
    fill("#a89f88", -MX, px(ty) + (ty < ROAD.y0 ? px(1) - 4 : 0), OUT_W, 4);
  };
  fp(ROAD.y0 - 1);
  fp(ROAD.y1);
  fill("#4a4a54", -MX, px(ROAD.y0), OUT_W, px(ROAD.y1 - ROAD.y0));
  for (let x = -MX; x < OUT_W; x += 48) fill("#fde047", x, px((ROAD.y0 + ROAD.y1) / 2) - 2, 26, 4);
  // zebra crossing in front of the door
  for (let i = 0; i < 6; i++) fill("#f8fafc", px(DOOR_X - 2), px(ROAD.y0) + 10 + i * 26, px(4), 12);
  // bridge rails over the river
  fill("#9ca3af", px(RIVER.x0 - 1), px(ROAD.y0) - 6, px(RIVER.x1 - RIVER.x0 + 2), 6);
  fill("#9ca3af", px(RIVER.x0 - 1), px(ROAD.y1), px(RIVER.x1 - RIVER.x0 + 2), 6);

  // ---- low lights along the walkway
  for (const [bx, by] of BOLLARDS) {
    fill("rgba(20,40,10,0.25)", bx + 1, by - 1, 10, 4);
    fill("#2a2350", bx - 3, by - 16, 7, 18);
    fill("#4b5563", bx - 2, by - 15, 5, 16);
    fill("#fde68a", bx - 2, by - 14, 5, 5);
  }

  // ---- Pune signboard by the walkway
  const sx = px(DOOR_X + 3);
  const sy = px(ROWS + 0.6);
  fill("#5c4033", sx + 10, sy + 30, 6, 34);
  fill("#5c4033", sx + 98, sy + 30, 6, 34);
  fill("#2a2350", sx - 2, sy - 2, 118, 38);
  fill("#f97316", sx, sy, 114, 34);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = "bold 13px ui-sans-serif, system-ui";
  ctx.fillText("पुणे · PUNE", sx + 57, sy + 15);
  ctx.font = "600 9px ui-sans-serif, system-ui";
  ctx.fillText("Portfolio ↑", sx + 57, sy + 28);

  // ---- Shaniwar Wada-style gate across the road
  wadaGate(ctx, px(10), px(ROAD.y1 + 2));
  // ---- chai tapri
  tapri(ctx, px(40), px(ROAD.y1 + 2.5));

  // ---- street lamps along the north footpath
  for (const [lx, ly] of LAMPS) lamp(ctx, lx, ly);

  // ---- trees, bushes and flowers (kept off roads, river and buildings)
  const blocked: Rect[] = [
    { x: -1.5, y: -1.5, w: COLS + 3, h: ROWS + 3 },
    { x: RIVER.x0 - 4, y: -OUT_MY, w: RIVER.x1 - RIVER.x0 + 8, h: ROWS + 2 * OUT_MY },
    { x: -OUT_MX, y: ROAD.y0 - 2, w: COLS + 2 * OUT_MX, h: ROAD.y1 - ROAD.y0 + 4 },
    { x: COLS + 3.5, y: 0.5, w: 13, h: 42 },
    { x: 2, y: -16, w: 27, h: 6 },
    { x: 8, y: ROAD.y1 + 1, w: 22, h: 10 },
    { x: 37, y: ROAD.y1 + 1, w: 10, h: 7 },
    { x: DOOR_X - 2.5, y: ROWS, w: 5, h: ROAD.y0 - ROWS },
  ];
  const objs: OutObj[] = [];
  let oid = 0;
  const trees: { x: number; y: number; kind: number }[] = [];
  for (let i = 0; i < 2400 && trees.length < 260; i++) {
    const x = -OUT_MX + 1 + rand() * (COLS + 2 * OUT_MX - 2);
    const y = -7 + rand() * (ROWS + OUT_M + 6);
    if (blocked.some((b) => inside(x, y, b))) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 2.4)) continue;
    trees.push({ x, y, kind: Math.floor(rand() * 4) });
  }
  // a neat row along the building's south side and the river bank
  for (let x = 2; x < COLS - 2; x += 4) if (Math.abs(x - DOOR_X) > 4) trees.push({ x, y: ROWS + 1.6, kind: x % 8 === 2 ? 1 : 0 });
  for (const t of trees) objs.push({ id: `t${oid++}`, type: "tree", x: t.x, y: t.y, kind: t.kind, seed: 1000 + oid });
  for (let i = 0; i < 520; i++) {
    const x = -OUT_MX + rand() * (COLS + 2 * OUT_MX);
    const y = -7 + rand() * (ROWS + OUT_M + 6);
    if (blocked.some((b) => inside(x, y, b))) continue;
    const roll = rand();
    const pick = (list: number[]) => `nature-${list[Math.floor(rand() * list.length)]}`;
    const key = roll < 0.3 ? pick(NATURE.bush) : roll < 0.45 ? pick(NATURE.plant) : roll < 0.75 ? pick(NATURE.flower) : pick(NATURE.grass);
    objs.push({ id: `s${oid++}`, type: "sprite", key, x, y, scale: roll < 0.3 ? 0.55 : 0.8, flip: rand() < 0.5, fb: roll < 0.5 ? "bush" : "flowers", seed: 5000 + oid });
  }
  setOutDefaults(objs);
  const all = getOutObjects();
  for (const o of all) {
    if (o.type === "tree") continue;
    if (o.type === "sprite") {
      const img = sprite(o.key!);
      if (img) stamp(ctx, img, px(o.x), px(o.y), o.scale ?? 0.8, !!o.flip);
      else if (o.fb === "bush") bush(ctx, px(o.x), px(o.y));
      else flowers(ctx, px(o.x), px(o.y), rng(o.seed));
    } else if (o.type === "bush") bush(ctx, px(o.x), px(o.y));
    else flowers(ctx, px(o.x), px(o.y), rng(o.seed));
  }
  // hedges and flower beds framing the building and the walkway
  const hedge = [sprite(`nature-${NATURE.hedge[0]}`), sprite(`nature-${NATURE.hedge[1]}`)];
  if (hedge[0]) {
    for (let x = 1.5; x < COLS - 1; x += 2.6) {
      if (Math.abs(x - DOOR_X) < 3) continue;
      stamp(ctx, hedge[Math.floor(x) % 2] ?? hedge[0]!, px(x), WORLD_H + 30, 0.5);
    }
    for (let y = 2; y < ROWS - 1; y += 2.4) {
      stamp(ctx, hedge[0]!, -20, px(y), 0.42);
      stamp(ctx, hedge[1] ?? hedge[0]!, WORLD_W + 20, px(y), 0.42);
    }
  }
  for (const fx of [DOOR_X - 2.8, DOOR_X + 2.8]) {
    for (let i = 0; i < 3; i++) {
      const f = sprite(`nature-${NATURE.flower[(i + (fx > DOOR_X ? 3 : 0)) % NATURE.flower.length]}`);
      if (f) stamp(ctx, f, px(fx), WORLD_H + px(0.9 + i * 0.9), 0.9);
    }
  }
  for (const o of all.filter((i) => i.type === "tree").sort((a, b) => a.y - b.y)) tree(ctx, px(o.x), px(o.y), o.kind ?? 0, rng(o.seed));

  if (night) nightFall(ctx);
  return c;
}

// ---------------------------------------------------------------------------
// sky
// ---------------------------------------------------------------------------

/** Smooth 1-D value noise from a seeded generator. */
function makeNoise(seed: number, spacing: number) {
  const r = rng(seed);
  const n = Math.ceil(OUT_W / spacing) + 3;
  const v = Array.from({ length: n }, () => r());
  return (x: number) => {
    const u = (x + MX) / spacing;
    const i = Math.floor(u);
    const f = u - i;
    const t = f * f * (3 - 2 * f);
    return v[i] * (1 - t) + v[i + 1] * t;
  };
}

/** One mountain range: a smooth ridged silhouette with faceted light, gullies, snow and a hazy foot. */
function drawRange(ctx: CanvasRenderingContext2D, r: Range, night: boolean) {
  const big = Math.max(260, OUT_W / r.peaks);
  const n1 = makeNoise(r.seed, big);
  const n2 = makeNoise(r.seed + 1, big * 0.42);
  const n3 = makeNoise(r.seed + 2, big * 0.16);
  const n4 = makeNoise(r.seed + 3, big * 0.07);
  const ridged = (v: number) => 1 - Math.abs(v * 2 - 1);
  const height = (x: number) => r.base - (r.base - r.top) * Math.min(1, 0.22 + 0.78 * (ridged(n1(x)) * 0.62 + ridged(n2(x)) * 0.26 + n3(x) * 0.08 + n4(x) * 0.04));
  const STEP = 4;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let x = -MX; x <= -MX + OUT_W; x += STEP) {
    xs.push(x);
    ys.push(Math.round(height(x)));
  }
  const silhouette = () => {
    ctx.beginPath();
    ctx.moveTo(xs[0], r.base + 2);
    for (let i = 0; i < xs.length; i++) ctx.lineTo(xs[i], ys[i]);
    ctx.lineTo(xs[xs.length - 1], r.base + 2);
    ctx.closePath();
  };
  // body: lit at the crest, hazy toward the foot
  const body = ctx.createLinearGradient(0, r.top, 0, r.base);
  body.addColorStop(0, r.light);
  body.addColorStop(1, r.dark);
  ctx.fillStyle = body;
  silhouette();
  ctx.fill();
  ctx.save();
  silhouette();
  ctx.clip();
  // local summits: a shaded right face, a sunlit left face and gullies between them
  const rr = rng(r.seed + 50);
  for (let i = 3; i < ys.length - 3; i++) {
    if (!(ys[i] < ys[i - 1] && ys[i] <= ys[i + 1] && ys[i] < ys[i - 3] && ys[i] < ys[i + 3])) continue;
    const px0 = xs[i];
    const py0 = ys[i];
    const drop = r.base - py0;
    if (drop < (r.base - r.top) * 0.3) continue;
    const reach = drop * (0.8 + rr() * 0.5);
    ctx.fillStyle = night ? "rgba(8,14,50,0.28)" : `${r.ridge}55`;
    ctx.beginPath();
    ctx.moveTo(px0, py0);
    ctx.lineTo(px0 + reach, r.base);
    ctx.lineTo(px0 + reach * 0.22, r.base);
    ctx.lineTo(px0 - 2, py0 + drop * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = night ? "rgba(150,170,255,0.09)" : "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(px0, py0);
    ctx.lineTo(px0 - reach * 0.9, r.base);
    ctx.lineTo(px0 - reach * 0.15, r.base);
    ctx.closePath();
    ctx.fill();
    // a couple of gullies running down the shaded side
    ctx.strokeStyle = night ? "rgba(8,14,50,0.3)" : `${r.ridge}66`;
    ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(px0 + 3 + g * 6, py0 + drop * (0.2 + g * 0.1));
      ctx.lineTo(px0 + reach * (0.35 + g * 0.18), r.base - drop * 0.12);
      ctx.stroke();
    }
  }
  // snow on the highest crests
  if (r.snow) {
    const line = r.top + (r.base - r.top) * 0.36;
    const sr = rng(r.seed + 90);
    ctx.fillStyle = r.snow;
    for (let i = 1; i < xs.length - 1; i++) {
      if (ys[i] >= line) continue;
      const depth = Math.min(34, (line - ys[i]) * 0.8 + 5);
      const jag = depth + (sr() - 0.5) * 9;
      ctx.fillRect(xs[i], ys[i], STEP, Math.max(3, Math.round(jag)));
    }
    ctx.fillStyle = night ? "rgba(120,140,220,0.3)" : "rgba(150,170,215,0.35)";
    for (let i = 1; i < xs.length - 1; i += 2) {
      if (ys[i] >= line || ys[i + 1] <= ys[i]) continue;
      ctx.fillRect(xs[i], ys[i] + 4, STEP, 5);
    }
  }
  // forest on the lower slopes of the greener ranges
  if (!r.snow && r.top > -14.6 * T) {
    const tr = rng(r.seed + 120);
    for (let i = 0; i < xs.length; i++) {
      const depth = r.base - ys[i];
      for (let k = 0; k < 2; k++) {
        const y = ys[i] + depth * (0.25 + tr() * 0.7);
        ctx.fillStyle = night ? "rgba(10,30,40,0.55)" : `${r.ridge}99`;
        ctx.fillRect(xs[i] + k * 2, Math.round(y) - 4, 2, 5);
        ctx.fillRect(xs[i] + k * 2 - 1, Math.round(y) - 6, 4, 3);
      }
    }
  }
  ctx.restore();
  // soft rim light along the crest
  ctx.strokeStyle = night ? "rgba(170,190,255,0.22)" : "rgba(255,255,255,0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < xs.length; i++) (i ? ctx.lineTo(xs[i], ys[i]) : ctx.moveTo(xs[i], ys[i]));
  ctx.stroke();
  // mist at the foot of each range
  const mist = ctx.createLinearGradient(0, r.base - 56, 0, r.base);
  mist.addColorStop(0, night ? "rgba(120,146,230,0)" : "rgba(255,255,255,0)");
  mist.addColorStop(1, night ? "rgba(120,146,230,0.3)" : "rgba(255,255,255,0.5)");
  ctx.fillStyle = mist;
  ctx.fillRect(-MX, r.base - 56, OUT_W, 56);
}

function daySky(ctx: CanvasRenderingContext2D, horizon: number) {
  const sky = ctx.createLinearGradient(0, -MY, 0, horizon);
  sky.addColorStop(0, "#3f8fe6");
  sky.addColorStop(0.35, "#6cb6f5");
  sky.addColorStop(0.72, "#b5e0fb");
  sky.addColorStop(1, "#fff0cf");
  ctx.fillStyle = sky;
  ctx.fillRect(-MX, -MY, OUT_W, horizon + MY);
  // high, thin cirrus streaks
  const cr = rng(33);
  for (let i = 0; i < 26; i++) {
    const cx = -MX + cr() * OUT_W;
    const cy = -MY + 10 + cr() * (horizon + MY - 150);
    const w = 90 + cr() * 220;
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = `rgba(255,255,255,${0.1 + cr() * 0.1})`;
      ctx.beginPath();
      ctx.ellipse(cx + k * 22, cy + k * 3, w * (1 - k * 0.22), 3 + cr() * 3, -0.04, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // the sun: a wide warm bloom, faint rays and a clean glowing disc
  const { x, y } = SUN;
  const bloom = ctx.createRadialGradient(x, y, 20, x, y, 330);
  bloom.addColorStop(0, "rgba(255,244,196,0.85)");
  bloom.addColorStop(0.25, "rgba(255,226,150,0.42)");
  bloom.addColorStop(1, "rgba(255,226,150,0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(x - 340, y - 340, 680, 680);
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 18; i++) {
    const a0 = (i / 18) * Math.PI * 2;
    const len = i % 2 ? 190 : 260;
    const g = ctx.createLinearGradient(0, 0, Math.cos(a0) * len, Math.sin(a0) * len);
    g.addColorStop(0, "rgba(255,240,180,0.3)");
    g.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a0 - 0.05) * len, Math.sin(a0 - 0.05) * len);
    ctx.lineTo(Math.cos(a0 + 0.05) * len, Math.sin(a0 + 0.05) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  disc(ctx, x, y, 50, "rgba(255,214,102,0.35)");
  const core = ctx.createRadialGradient(x - 10, y - 12, 4, x, y, 44);
  core.addColorStop(0, "#fffbe0");
  core.addColorStop(0.55, "#ffe27a");
  core.addColorStop(1, "#ffbf2f");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, 43, 0, Math.PI * 2);
  ctx.fill();
}

function nightSky(ctx: CanvasRenderingContext2D, horizon: number) {
  const sky = ctx.createLinearGradient(0, -MY, 0, horizon);
  sky.addColorStop(0, "#0a1034");
  sky.addColorStop(0.5, "#1c2762");
  sky.addColorStop(0.85, "#46458f");
  sky.addColorStop(1, "#8a62a8");
  ctx.fillStyle = sky;
  ctx.fillRect(-MX, -MY, OUT_W, horizon + MY);
  // a hazy band of the Milky Way, then the stars
  const r = rng(515);
  const h = horizon + MY;
  for (let i = 0; i < 900; i++) {
    const t = r();
    const x = -MX + t * OUT_W;
    const y = -MY + h * (0.42 - 0.3 * Math.sin(t * 5.2)) + (r() + r() - 1) * 44;
    ctx.fillStyle = `rgba(190,200,255,${0.05 + r() * 0.13})`;
    ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
  }
  for (let i = 0; i < 620; i++) {
    const x = Math.round(-MX + r() * OUT_W);
    const y = Math.round(-MY + r() * h);
    if (Math.hypot(x - MOON.x, y - MOON.y) < MOON.r + 14) continue;
    const big = r();
    ctx.fillStyle = `${r() < 0.8 ? "rgba(236,241,255" : "rgba(255,226,176"},${0.45 + r() * 0.55})`;
    ctx.fillRect(x, y, big > 0.86 ? 4 : 2, big > 0.86 ? 4 : 2);
    if (big > 0.96) {
      ctx.fillRect(x - 4, y + 1, 12, 2);
      ctx.fillRect(x + 1, y - 4, 2, 12);
    }
  }
  // the full moon: wide halo, a thin ring of light, shaded edge and craters
  const { x, y, r: mr } = MOON;
  for (const [radius, a] of [
    [420, 0.3],
    [170, 0.5],
    [86, 0.65],
  ]) {
    const halo = ctx.createRadialGradient(x, y, mr * 0.6, x, y, radius);
    halo.addColorStop(0, `rgba(214,226,255,${a})`);
    halo.addColorStop(1, "rgba(150,175,255,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  disc(ctx, x, y, mr, "#b9bdd6");
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, mr, 0, Math.PI * 2);
  ctx.clip();
  disc(ctx, x - 5, y - 4, mr, "#e4e5ec");
  disc(ctx, x - 11, y - 9, mr - 3, "#f7f4e6");
  for (const [dx, dy, q] of [
    [-20, -16, 11],
    [12, -24, 7],
    [18, 6, 13],
    [-10, 18, 9],
    [-32, 6, 6],
    [2, -4, 5],
    [8, 32, 6],
    [34, -12, 5],
  ]) {
    disc(ctx, x + dx + 1.5, y + dy + 1.5, q, "#ffffff");
    disc(ctx, x + dx, y + dy, q, "#d3d2d6");
    disc(ctx, x + dx + 1, y + dy + 1, q * 0.7, "#dfdddb");
  }
  ctx.restore();
}

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// night on the ground
// ---------------------------------------------------------------------------

/** Street lamps along the north footpath, and the low lights beside the walkway (feet, px). */
const LAMPS: [number, number][] = [];
for (let x = -OUT_MX; x < COLS + OUT_MX; x += 7) if (Math.abs(x - DOOR_X) >= 3) LAMPS.push([x * T, (ROAD.y0 - 1) * T + 4]);
const BOLLARDS: [number, number][] = [1, 1.9].flatMap((dy) => [-2.35, 2.35].map((dx): [number, number] => [(DOOR_X + dx) * T, (ROWS + dy) * T]));

/** Darken the ground to moonlight, then let the lamps, windows and the river shine. */
function nightFall(ctx: CanvasRenderingContext2D) {
  const top = -9.8 * T;
  const bottom = WORLD_H + MY;
  const door = DOOR_X * T;
  const wada = { x: 10 * T, y: (ROAD.y1 + 2) * T };
  const chai = { x: 42.5 * T, y: (ROAD.y1 + 4.4) * T };
  const itp = { x: (COLS + 5) * T, y: 2 * T };
  const lights: Light[] = [
    ...LAMPS.map(([x, y]) => ({ x: x + 11, y: y + 8, r: 128, c: WARM, a: 0.9, sy: 0.62 })),
    ...BOLLARDS.map(([x, y]) => ({ x, y, r: 60, c: WARM, a: 0.7 })),
    { x: door, y: WORLD_H + 20, r: 210, c: WARM, a: 0.95, sy: 0.6 },
    // light from the building's windows on the lawns around it
    ...[2, 6, 10, 14, 18].map((t) => ({ x: t * T, y: 29 * T + 10, r: 130, c: WARM, a: 0.4, sy: 0.6 })),
    ...[23, 27, 40, 44].map((t) => ({ x: t * T, y: WORLD_H + 10, r: 130, c: WARM, a: 0.4, sy: 0.6 })),
    ...[48, 52, 56].map((t) => ({ x: t * T, y: 35 * T + 10, r: 130, c: WARM, a: 0.4, sy: 0.6 })),
    ...[6, 12, 18, 24].flatMap((t) => [-14, WORLD_W + 14].map((x) => ({ x, y: t * T, r: 96, c: CYAN, a: 0.24, sy: 1.6 }))),
    // Shaniwar Wada is lit from below, the chai stall by a bulb
    ...[2.5, 6.5, 9, 11.5, 15.5].map((t) => ({ x: wada.x + t * T, y: wada.y + 5.6 * T, r: 135, c: AMBER, a: 0.72, sy: 1 })),
    { ...chai, r: 175, c: WARM, a: 1 },
    // IT park roof and car park
    { x: itp.x + 5 * T, y: itp.y + 18.5 * T, r: 120, c: COOL, a: 0.7 },
    { x: itp.x + 5 * T, y: itp.y + 5 * T, r: 170, c: COOL, a: 0.3 },
    { x: (COLS + 7) * T, y: 31 * T, r: 210, c: COOL, a: 0.6 },
    { x: (COLS + 13) * T, y: 37 * T, r: 210, c: COOL, a: 0.6 },
    { x: (DOOR_X + 4.8) * T, y: (ROWS + 1.2) * T, r: 90, c: WARM, a: 0.8 },
    // the moon itself
    { x: MOON.x, y: -6 * T, r: 1100, c: [70, 92, 160], a: 0.42, sy: 0.6 },
  ];
  // ease in over the tree line, so the mountains keep their own night colours
  applyNight(ctx, { x: -MX, y: top, w: OUT_W, h: bottom - top }, "#43549a", lights, 1.1 * T);

  // moonlight glittering on the river
  const r = rng(808);
  for (let i = 0; i < 420; i++) {
    const y = -8.4 * T + r() * (bottom + 8.4 * T);
    if (y > (ROAD.y0 - 1) * T && y < (ROAD.y1 + 1) * T) continue;
    const { cx, half } = riverCourse(y);
    const off = (r() + r() - 1) * half * 0.62;
    ctx.fillStyle = `rgba(214,228,255,${(0.75 * (1 - Math.abs(off) / (half * 0.62))) * (0.35 + r() * 0.65)})`;
    ctx.fillRect(Math.round(cx + off), Math.round(y), 6 + Math.round(r() * 14), 2);
  }
  // the lamps themselves
  for (const [x, y] of LAMPS) {
    bloom(ctx, x + 11, y - 26, 46, WARM, 0.85);
    ctx.fillStyle = "#fff6d6";
    ctx.fillRect(x + 8, y - 28, 7, 5);
  }
  for (const [x, y] of BOLLARDS) {
    bloom(ctx, x, y - 12, 22, WARM, 0.8);
    ctx.fillStyle = "#fff6d6";
    ctx.fillRect(x - 2, y - 14, 5, 5);
  }
  bloom(ctx, chai.x, chai.y - 40, 74, WARM, 0.6);
  for (let i = 0; i <= 8; i++) {
    const bx = chai.x - 86 + i * 21.5;
    bloom(ctx, bx, chai.y - 44, 12, i % 2 ? AMBER : WARM, 0.9);
    ctx.fillStyle = "#fff6d6";
    ctx.fillRect(Math.round(bx) - 1, chai.y - 45, 3, 3);
  }
  for (const t of [2.5, 6.5, 11.5, 15.5]) bloom(ctx, wada.x + t * T, wada.y + 5.7 * T, 34, AMBER, 0.8, 0.6);
  for (const [cx, cy] of [
    [0, 0],
    [10, 0],
    [0, 22],
    [10, 22],
  ]) {
    bloom(ctx, itp.x + cx * T, itp.y + cy * T, 20, [255, 70, 70], 0.9);
    ctx.fillStyle = "#ff8a8a";
    ctx.fillRect(itp.x + cx * T - 2, itp.y + cy * T - 2, 4, 4);
  }
}

// ---------------------------------------------------------------------------
// pieces
// ---------------------------------------------------------------------------

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fg: string, bg: string) {
  ctx.font = "bold 11px ui-sans-serif, system-ui";
  const w = ctx.measureText(text).width + 12;
  ctx.fillStyle = "#2a2350";
  ctx.fillRect(Math.round(x - w / 2) - 2, y - 13, w + 4, 20);
  ctx.fillStyle = bg;
  ctx.fillRect(Math.round(x - w / 2), y - 11, w, 16);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.fillText(text, x, y + 1);
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, kind: number, rand: () => number) {
  // kind 0 neem/banyan, 1 gulmohar (red blossoms), 2 mango (dark), 3 coconut palm
  ctx.fillStyle = "rgba(20,40,10,0.25)";
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 6, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b4423";
  ctx.fillRect(x - 4, y - 18, 8, 24);
  if (kind === 3) {
    ctx.fillRect(x - 3, y - 40, 6, 24);
    ctx.strokeStyle = "#3f7d2b";
    ctx.lineWidth = 6;
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 42);
      ctx.quadraticCurveTo(x + Math.cos(ang) * 18, y - 52 + Math.sin(ang) * 6, x + Math.cos(ang) * 30, y - 34 + Math.sin(ang) * 14);
      ctx.stroke();
    }
    return;
  }
  const base = kind === 2 ? "#2f6b2a" : kind === 1 ? "#3f8a35" : "#4c9a3a";
  const light = kind === 2 ? "#3f8338" : kind === 1 ? "#56a446" : "#62b34c";
  const blobs = [
    [0, -38, 22],
    [-16, -28, 16],
    [16, -28, 16],
    [0, -24, 18],
  ];
  ctx.fillStyle = "#2a2350";
  for (const [dx, dy, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = base;
  for (const [dx, dy, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x - 6, y - 44, 10, 0, Math.PI * 2);
  ctx.fill();
  if (kind === 1) {
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = rand() < 0.6 ? "#ef4444" : "#f97316";
      ctx.fillRect(Math.round(x - 26 + rand() * 52), Math.round(y - 54 + rand() * 40), 4, 4);
    }
  }
}

function bush(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#2a2350";
  ctx.beginPath();
  ctx.ellipse(x, y, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4f9a3c";
  ctx.beginPath();
  ctx.ellipse(x, y, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6cbf52";
  ctx.fillRect(x - 5, y - 4, 4, 3);
}

function flowers(ctx: CanvasRenderingContext2D, x: number, y: number, rand: () => number) {
  const cols = ["#fbbf24", "#f472b6", "#f8fafc", "#f97316"]; // marigolds & co.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
    ctx.fillRect(Math.round(x + rand() * 18), Math.round(y + rand() * 10), 3, 3);
  }
}

function car(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = "#2a2350";
  ctx.fillRect(x - 2, y - 2, 34, 60);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 30, 56);
  ctx.fillStyle = "#93c5fd";
  ctx.fillRect(x + 4, y + 10, 22, 10);
  ctx.fillRect(x + 4, y + 38, 22, 8);
}

function lamp(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#374151";
  ctx.fillRect(x, y - 30, 3, 30);
  ctx.fillRect(x, y - 30, 12, 3);
  ctx.fillStyle = "#fde68a";
  ctx.fillRect(x + 9, y - 28, 5, 4);
}

/** Simplified pixel take on Shaniwar Wada's Delhi Darwaza: bastions + arched gate. */
function wadaGate(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const w = 18 * T;
  const h = 6 * T;
  ctx.fillStyle = "rgba(20,40,10,0.25)";
  ctx.fillRect(x + 8, y + h, w, 10);
  // walls
  ctx.fillStyle = "#2a2350";
  ctx.fillRect(x - 2, y + 30, w + 4, h - 28);
  ctx.fillStyle = "#b5713d";
  ctx.fillRect(x, y + 32, w, h - 32);
  for (let r = 0; r < 6; r++) for (let k = 0; k < 36; k++) {
    ctx.fillStyle = (r + k) % 2 ? "#a8652f" : "#bf7a45";
    ctx.fillRect(x + k * 16 + (r % 2) * 8, y + 40 + r * 24, 14, 2);
  }
  // crenellations
  for (let k = 0; k < w; k += 18) {
    ctx.fillStyle = "#2a2350";
    ctx.fillRect(x + k - 1, y + 19, 12, 14);
    ctx.fillStyle = "#c98552";
    ctx.fillRect(x + k, y + 20, 10, 12);
  }
  // bastions
  for (const bx of [x + 3 * T, x + w - 5 * T]) {
    ctx.fillStyle = "#2a2350";
    ctx.fillRect(bx - 2, y - 2, 2 * T + 4, h + 4);
    ctx.fillStyle = "#9c5a2a";
    ctx.fillRect(bx, y, 2 * T, h);
    ctx.fillStyle = "#c98552";
    ctx.fillRect(bx, y, 2 * T, 10);
    ctx.fillStyle = "#7a4520";
    ctx.fillRect(bx + 26, y + 40, 12, 18);
  }
  // arched gate with iron spikes
  const gx = x + w / 2 - 40;
  ctx.fillStyle = "#2a2350";
  ctx.beginPath();
  ctx.moveTo(gx - 4, y + h + 2);
  ctx.lineTo(gx - 4, y + 70);
  ctx.quadraticCurveTo(gx + 40, y + 20, gx + 84, y + 70);
  ctx.lineTo(gx + 84, y + h + 2);
  ctx.fill();
  ctx.fillStyle = "#5c3416";
  ctx.beginPath();
  ctx.moveTo(gx, y + h);
  ctx.lineTo(gx, y + 72);
  ctx.quadraticCurveTo(gx + 40, y + 28, gx + 80, y + 72);
  ctx.lineTo(gx + 80, y + h);
  ctx.fill();
  ctx.fillStyle = "#d1d5db";
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) ctx.fillRect(gx + 8 + k * 12, y + 90 + r * 22, 3, 3);
  ctx.fillStyle = "#e8892b";
  ctx.fillRect(x + w / 2 - 1, y - 10, 2, 32);
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.moveTo(x + w / 2 + 1, y - 10);
  ctx.lineTo(x + w / 2 + 16, y - 5);
  ctx.lineTo(x + w / 2 + 1, y);
  ctx.fill();
  label(ctx, "SHANIWAR WADA", x + w / 2, y + h + 26, "#3f2f1a", "#f3e7c9");
}

function tapri(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const w = 5 * T;
  ctx.fillStyle = "rgba(20,40,10,0.25)";
  ctx.fillRect(x + 6, y + 96, w, 8);
  ctx.fillStyle = "#2a2350";
  ctx.fillRect(x - 2, y + 30, w + 4, 70);
  ctx.fillStyle = "#c2410c";
  ctx.fillRect(x, y + 32, w, 66);
  ctx.fillStyle = "#fef3c7";
  ctx.fillRect(x + 10, y + 50, w - 20, 22);
  // awning stripes
  for (let k = 0; k < 10; k++) {
    ctx.fillStyle = k % 2 ? "#f8fafc" : "#16a34a";
    ctx.fillRect(x - 6 + k * ((w + 12) / 10), y + 14, (w + 12) / 10, 18);
  }
  ctx.fillStyle = "#2a2350";
  ctx.fillRect(x - 6, y + 32, w + 12, 3);
  // kettle + glasses
  ctx.fillStyle = "#9ca3af";
  ctx.fillRect(x + 20, y + 40, 16, 12);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = "#d97706";
    ctx.fillRect(x + 60 + i * 12, y + 44, 6, 8);
  }
  ctx.fillStyle = "#7c2d12";
  ctx.font = "bold 12px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillText("चहा · CHAI", x + w / 2, y + 66);
  // stools
  for (const sx of [x + 10, x + w - 26]) {
    ctx.fillStyle = "#2a2350";
    ctx.fillRect(sx - 1, y + 105, 18, 12);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(sx, y + 106, 16, 10);
  }
}

// ---------------------------------------------------------------------------
// live: autos and a bus on the main road
// ---------------------------------------------------------------------------

const TRAFFIC: { lane: 0 | 1; speed: number; offset: number; kind: "auto" | VehicleKey }[] = [
  { lane: 0, speed: 70, offset: 0, kind: "auto" },
  { lane: 0, speed: 58, offset: 800, kind: "auto" },
  { lane: 0, speed: 66, offset: 1500, kind: "auto" },
  { lane: 1, speed: 80, offset: 200, kind: "auto" },
  { lane: 1, speed: 64, offset: 900, kind: "auto" },
  { lane: 1, speed: 74, offset: 1600, kind: "auto" },
];

const SCALE: Partial<Record<VehicleKey, number>> = { bus: 0.4, truck: 0.36, car1: 0.48, car2: 0.48, police: 0.48, ambulance: 0.4, scooter1: 0.55, scooter2: 0.55 };

const CLOUDS = [
  { y: -16.4, speed: 5, offset: 0, w: 170 },
  { y: -15.4, speed: 7, offset: 520, w: 120 },
  { y: -17.3, speed: 4, offset: 980, w: 210 },
  { y: -16.0, speed: 6, offset: 1500, w: 140 },
  { y: -17.0, speed: 3.5, offset: 2100, w: 190 },
  { y: -15.0, speed: 8, offset: 2600, w: 100 },
  { y: -16.6, speed: 4.5, offset: 3200, w: 160 },
];

/** Stars bright enough to twinkle, kept above the peaks and away from the moon. */
const TWINKLES = (() => {
  const r = rng(626);
  return Array.from({ length: 46 }, () => ({ x: -MX + r() * OUT_W, y: -MY + 8 + r() * 1.9 * T, p: r() * 6.3, s: 1.2 + r() * 2 })).filter((s) => Math.abs(s.x - MOON.x) > 90);
})();

/** Fireflies drift over the lawns between the trees. */
const FIREFLIES = (() => {
  const r = rng(717);
  const lawns: Rect[] = [
    { x: -6, y: -6, w: COLS + 8, h: 4 },
    { x: -6, y: 0, w: 5, h: 40 },
    { x: 1, y: 31, w: 19, h: 9 },
    { x: COLS - 12, y: 37, w: 13, h: 4 },
    { x: -6, y: ROAD.y1 + 2, w: COLS + 8, h: 6 },
  ];
  return Array.from({ length: 54 }, (_, i) => {
    const l = lawns[i % lawns.length];
    return { x: (l.x + r() * l.w) * T, y: (l.y + r() * l.h) * T, p: r() * 6.3, s: 0.5 + r() * 0.7 };
  });
})();

/** An airliner crossing the sky high above the peaks, leaving a fading contrail. */
function drawPlane(ctx: CanvasRenderingContext2D, seconds: number, n: number) {
  const speed = 42;
  const span = OUT_W + 900;
  const d = (seconds * speed + 600) % span;
  const x = -MX - 300 + d;
  const y = -16.2 * T + Math.sin(seconds * 0.35) * 5 + d * 0.006;
  // contrail
  for (let i = 0; i < 40; i++) {
    const tx = x - 26 - i * 9;
    if (tx < -MX) break;
    const a = (1 - i / 40) * (0.5 - 0.25 * n);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    const sp = 1 + i * 0.07;
    ctx.fillRect(Math.round(tx), Math.round(y + 2 - sp * 0.5), 9, Math.round(2 + sp * 0.4));
  }
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const body = n > 0.5 ? "#9aa6c8" : "#f8fafc";
  const shade = n > 0.5 ? "#6a76a0" : "#cbd5e1";
  const accent = n > 0.5 ? "#3a4a88" : "#2563eb";
  // far wing, fuselage, near wing
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(-4, 1);
  ctx.lineTo(-18, -9);
  ctx.lineTo(-12, -9);
  ctx.lineTo(4, 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(34, 2);
  ctx.quadraticCurveTo(30, -4, 20, -4);
  ctx.lineTo(-22, -3);
  ctx.lineTo(-34, 0);
  ctx.lineTo(-22, 4);
  ctx.lineTo(22, 5);
  ctx.quadraticCurveTo(32, 5, 34, 2);
  ctx.closePath();
  ctx.fill();
  // tail fin + stabiliser
  ctx.beginPath();
  ctx.moveTo(-22, -3);
  ctx.lineTo(-32, -15);
  ctx.lineTo(-27, -15);
  ctx.lineTo(-13, -3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-28, -7);
  ctx.lineTo(-32, -15);
  ctx.lineTo(-27, -15);
  ctx.lineTo(-24, -7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade;
  ctx.fillRect(-28, 0, 40, 2); // belly shade
  ctx.fillStyle = accent;
  ctx.fillRect(-20, 0, 44, 1.5); // cheatline
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(2, 2);
  ctx.lineTo(-12, 12);
  ctx.lineTo(-6, 12);
  ctx.lineTo(12, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade;
  ctx.fillRect(-2, 6, 6, 3); // engine
  // windows and cockpit
  ctx.fillStyle = n > 0.5 ? "#ffe2a0" : "#3b82f6";
  for (let i = 0; i < 9; i++) ctx.fillRect(-16 + i * 4, -2, 2, 1.6);
  ctx.fillStyle = "#1e3a8a";
  ctx.fillRect(25, -2, 4, 2);
  // navigation lights at night
  if (n > 0.3) {
    const on = Math.floor(seconds * 1.6) % 2 === 0;
    ctx.fillStyle = on ? "#ff3b30" : "#7f1d1d";
    ctx.fillRect(-16, -10, 2, 2);
    ctx.fillStyle = "#22ff88";
    ctx.fillRect(34, 1, 2, 2);
    if (on) {
      ctx.fillStyle = "rgba(255,80,60,0.35)";
      ctx.beginPath();
      ctx.arc(-15, -9, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** `n` is how far night has fallen (0 = day, 1 = night). */
export function drawOutdoorLive(ctx: CanvasRenderingContext2D, seconds: number, n: number) {
  if (n > 0.02) {
    for (const s of TWINKLES) {
      const a = n * Math.max(0, Math.sin(seconds * s.s + s.p));
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 3, 3);
      ctx.fillStyle = `rgba(214,226,255,${a * 0.6})`;
      ctx.fillRect(Math.round(s.x) - 4, Math.round(s.y) + 1, 11, 1);
      ctx.fillRect(Math.round(s.x) + 1, Math.round(s.y) - 4, 1, 11);
    }
    // now and then a shooting star
    const cycle = Math.floor(seconds / 11);
    const k = (seconds % 11) / 0.9;
    if (k < 1) {
      const x0 = -MX * 0.4 + ((cycle * 733) % (OUT_W * 0.8));
      const hx = x0 + k * 260;
      const hy = -MY + 14 + k * 54;
      const tail = ctx.createLinearGradient(hx - 90, hy - 19, hx, hy);
      tail.addColorStop(0, "rgba(255,255,255,0)");
      tail.addColorStop(1, `rgba(255,255,255,${n * Math.sin(k * Math.PI)})`);
      ctx.strokeStyle = tail;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx - 90, hy - 19);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    }
  }
  // drifting clouds over the mountains
  CLOUDS.forEach((c, i) => {
    const x = -MX + ((c.offset + seconds * c.speed) % (OUT_W + 400)) - 200;
    cloud(ctx, x, c.y * T, c.w, n, i + 1);
  });
  drawPlane(ctx, seconds, n);
  // flocks of birds gliding across the sky in V formation, wings flapping; they roost at night
  const flocks = [
    { y: -15.6, speed: 24, offset: 300, n: 7, dir: 1, size: 1 },
    { y: -13.4, speed: 16, offset: 1700, n: 5, dir: -1, size: 0.8 },
    { y: -16.6, speed: 30, offset: 2600, n: 3, dir: 1, size: 0.65 },
  ];
  if (n < 0.98) for (const f of flocks) {
    const span2 = OUT_W + 400;
    const raw = (f.offset + seconds * f.speed) % span2;
    const fx = f.dir > 0 ? -MX - 200 + raw : WORLD_W + MX + 200 - raw;
    for (let i = 0; i < f.n; i++) {
      const row = Math.ceil(i / 2);
      const side = i % 2 ? 1 : -1;
      const bx = fx - f.dir * row * 14 * f.size;
      const by = f.y * T + side * row * 7 * f.size + Math.sin(seconds * 1.6 + i) * 4;
      const ph = Math.sin(seconds * 9 + i * 1.7);
      const w = Math.round(6 * f.size);
      const lift = Math.round(ph * 3 * f.size);
      ctx.fillStyle = `rgba(42,35,80,${1 - n})`;
      // body and two wings that rise and fall
      ctx.fillRect(Math.round(bx - 1), Math.round(by), 3, 2);
      for (let k = 1; k <= w; k += 2) {
        const up = Math.round((k / w) * lift);
        ctx.fillRect(Math.round(bx - 1 - k - 1), Math.round(by - up), 3, 2);
        ctx.fillRect(Math.round(bx + 2 + k - 1), Math.round(by - up), 3, 2);
      }
    }
  }
  if (n > 0.02) for (const f of FIREFLIES) {
    const a = n * Math.max(0, Math.sin(seconds * f.s * 1.7 + f.p));
    if (a < 0.03) continue;
    const x = Math.round(f.x + Math.sin(seconds * f.s * 0.6 + f.p) * 26);
    const y = Math.round(f.y + Math.cos(seconds * f.s * 0.8 + f.p * 2) * 15);
    ctx.fillStyle = `rgba(214,255,120,${a * 0.2})`;
    ctx.fillRect(x - 4, y - 4, 11, 11);
    ctx.fillStyle = `rgba(236,255,170,${a})`;
    ctx.fillRect(x, y, 3, 3);
  }

  const span = OUT_W + 300;
  for (const v of TRAFFIC) {
    const d = (v.offset + seconds * v.speed) % span;
    const dir = v.lane === 0 ? 1 : -1;
    const x = dir > 0 ? -MX - 150 + d : WORLD_W + MX + 150 - d;
    const laneBottom = v.lane === 0 ? (ROAD.y0 + 2.4) * T : (ROAD.y1 - 0.2) * T;
    if (v.kind === "auto") {
      drawAuto(ctx, x, laneBottom - 36, dir, seconds, n);
      continue;
    }
    const img = vehicle(v.kind);
    if (!img) continue;
    const bob = v.kind.startsWith("scooter") ? Math.sin(seconds * 9 + x) * 0.8 : 0;
    // shadow, then the vehicle (sprites face left; flip when driving right)
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    const w = img.naturalWidth * (SCALE[v.kind] ?? 0.45);
    ctx.fillRect(Math.round(x - w * 0.42), Math.round(laneBottom - 6), Math.round(w * 0.84), 6);
    stamp(ctx, img, x, laneBottom + bob, SCALE[v.kind] ?? 0.45, dir > 0);
  }
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, n: number, seed = 1) {
  const mix = (a: number, b: number) => Math.round(a + (b - a) * n);
  const a = 0.96 - 0.4 * n;
  // deterministic puffs: a flat-bottomed heap of overlapping circles
  const r = rng(seed * 977);
  const puffs: { cx: number; cy: number; pr: number }[] = [];
  const count = 5 + Math.floor(w / 40);
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const hump = Math.sin(t * Math.PI);
    const pr = w * (0.09 + 0.1 * hump + r() * 0.04);
    puffs.push({ cx: x + t * w, cy: y - pr * (0.3 + hump * 0.55) + (r() - 0.5) * 4, pr });
  }
  const bottom = y + w * 0.03;
  const path = (dy: number) => {
    ctx.beginPath();
    for (const p of puffs) {
      ctx.moveTo(p.cx + p.pr, p.cy + dy);
      ctx.arc(p.cx, p.cy + dy, p.pr, 0, Math.PI * 2);
    }
    ctx.rect(x, bottom - w * 0.07 + dy, w, w * 0.07);
  };
  ctx.save();
  // clip the underside flat
  ctx.beginPath();
  ctx.rect(x - w, y - w, w * 3, bottom - (y - w) );
  ctx.clip();
  ctx.fillStyle = `rgba(${mix(168, 60)},${mix(190, 72)},${mix(226, 128)},${a})`; // shadowed underside
  path(w * 0.035);
  ctx.fill();
  ctx.fillStyle = `rgba(${mix(255, 120)},${mix(255, 136)},${mix(255, 196)},${a})`; // lit body
  path(0);
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - n)})`; // bright top edge
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.cx - p.pr * 0.18, p.cy - p.pr * 0.22, p.pr * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const AUTO_DAY = { line: "#2a2350", dark: "#111827", body: "#facc15", glass: "#93c5fd" };
const AUTO_NIGHT = { line: "#0b0f2c", dark: "#0a0e20", body: "#a2843a", glass: "#ffe2a0" };

function drawAuto(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, t: number, n: number) {
  const bob = Math.round(Math.sin(t * 12 + x) * 0.8);
  const c = n > 0.5 ? AUTO_NIGHT : AUTO_DAY;
  ctx.save();
  ctx.translate(Math.round(x), y + bob);
  if (dir < 0) ctx.scale(-1, 1);
  if (n > 0.02) {
    // headlight beam on the road
    const beam = ctx.createLinearGradient(24, 0, 170, 0);
    beam.addColorStop(0, `rgba(255,236,176,${0.62 * n})`);
    beam.addColorStop(1, "rgba(255,236,176,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(24, 18);
    ctx.lineTo(170, 2);
    ctx.lineTo(170, 48);
    ctx.lineTo(24, 28);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(-20, 30, 44, 6);
  ctx.fillStyle = c.line;
  ctx.fillRect(-22, -2, 48, 34);
  ctx.fillStyle = c.dark;
  ctx.fillRect(-20, 0, 44, 12); // black canopy
  ctx.fillStyle = c.body;
  ctx.fillRect(-20, 12, 44, 18); // yellow body
  ctx.fillStyle = c.glass;
  ctx.fillRect(14, 4, 8, 8);
  ctx.fillStyle = c.dark;
  ctx.fillRect(-14, 28, 8, 6);
  ctx.fillRect(14, 28, 8, 6);
  if (n > 0.5) {
    ctx.fillStyle = "#fffbe6";
    ctx.fillRect(21, 19, 5, 6);
    ctx.fillStyle = "rgba(255,60,60,0.35)";
    ctx.fillRect(-28, 14, 10, 12);
    ctx.fillStyle = "#ff5a5a";
    ctx.fillRect(-22, 17, 3, 6);
  }
  ctx.restore();
}

/** Clickable area of an outdoor object in world pixels (for the map editor). */
export function outObjBounds(o: OutObj) {
  const x = o.x * T;
  const y = o.y * T;
  if (o.type === "tree") return { x0: x - 28, y0: y - (o.kind === 3 ? 78 : 64), x1: x + 28, y1: y + 10 };
  if (o.type === "bush") return { x0: x - 14, y0: y - 10, x1: x + 14, y1: y + 10 };
  if (o.type === "flowers") return { x0: x - 2, y0: y - 2, x1: x + 20, y1: y + 14 };
  const img = o.key ? sprite(o.key) : null;
  if (!img) return { x0: x - 14, y0: y - 14, x1: x + 14, y1: y + 6 };
  const w = img.naturalWidth * (o.scale ?? 0.8);
  const h = img.naturalHeight * (o.scale ?? 0.8);
  return { x0: x - w / 2, y0: y - h, x1: x + w / 2, y1: y };
}
