/**
 * The decorated roof terraces: a pool, rooftop bar, party deck with pergola and string lights on
 * the main block; sports, solar and a kitchen garden on the west wing; a walled garden with a
 * fountain and a stargazing corner on the east wing. Painted in day colours; night comes from a light map.
 */
import { AMBER, COOL, CYAN, PINK, WARM, applyNight, bloom, type Light, type Rgb } from "./lighting";
import { box, CY, E, EAST, FONT, INK, L, MAIN, P, R, rng, shadow, vgrad, WEST, wire, type Block, type Ctx, type Pt } from "./buildingKit";

/** The painted roof logo, with the hologram rising from it. */
const LOGO = { x: 1074, y: 418, r: 88 };
const POOL = { x: 744, y: 272, w: 136, d: 286 };
const FIRE = { x: 1074, y: 836 };
const FOUNTAIN = { x: 1688, y: 500 };
const BEACON = { x: 1392, y: 92 };
const TURBINES: Pt[] = [
  [1712, 272],
  [1770, 272],
  [1828, 272],
];
const AMBIENT = "#4a5a98";

// ---------------------------------------------------------------------------
// string lights: hooks on the poles, bulbs along the wires
// ---------------------------------------------------------------------------

const POLE_H = 58;
/** Feet of the light poles around the party deck and the kitchen garden. */
const DECK_POLES: Pt[] = [
  [736, 652],
  [966, 652],
  [1190, 652],
  [1412, 652],
  [736, 926],
  [966, 926],
  [1190, 926],
  [1412, 926],
];
const FARM_POLES: Pt[] = [
  [52, 462],
  [250, 462],
  [446, 462],
];
const hook = (p: Pt): Pt => [p[0], p[1] - POLE_H];
const DECK_WIRES: Pt[][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [0, 5],
  [5, 2],
  [2, 7],
  [4, 5],
  [5, 6],
  [6, 7],
].map(([a, b]) => wire(hook(DECK_POLES[a]), hook(DECK_POLES[b]), 13, 10));
const FARM_WIRES: Pt[][] = [
  [0, 1],
  [1, 2],
].map(([a, b]) => wire(hook(FARM_POLES[a]), hook(FARM_POLES[b]), 13, 8));
const BULB_COLORS: Rgb[] = [
  [255, 214, 120],
  [255, 170, 90],
  [255, 236, 190],
  [255, 150, 170],
];
const BULBS = [...DECK_WIRES, ...FARM_WIRES].flatMap((w) => w.slice(1, -1)).map((p, i) => ({ x: p[0], y: p[1] + 3, c: BULB_COLORS[i % 4] }));

/** Akash kandil: the paper lanterns hung out for Diwali in Maharashtra. */
const LANTERNS: { x: number; y: number; c: string; rgb: Rgb }[] = [
  { x: DECK_WIRES[0][5][0], y: DECK_WIRES[0][5][1], c: "#f97316", rgb: [255, 140, 60] },
  { x: DECK_WIRES[1][5][0], y: DECK_WIRES[1][5][1], c: "#ec4899", rgb: [255, 110, 180] },
  { x: DECK_WIRES[2][5][0], y: DECK_WIRES[2][5][1], c: "#facc15", rgb: [255, 214, 90] },
  { x: FARM_WIRES[0][4][0], y: FARM_WIRES[0][4][1], c: "#facc15", rgb: [255, 214, 90] },
  { x: FARM_WIRES[1][4][0], y: FARM_WIRES[1][4][1], c: "#f97316", rgb: [255, 140, 60] },
];

// ---------------------------------------------------------------------------
// furniture and plants
// ---------------------------------------------------------------------------

function shrub(ctx: Ctx, x: number, y: number, r: number, k: number) {
  const g = [
    ["#2c6e3c", "#3f9550", "#6cc06a"],
    ["#33783a", "#4fa24b", "#86cc66"],
    ["#246654", "#36907a", "#64bd9f"],
  ][k % 3];
  E(ctx, "rgba(34,28,66,0.6)", x, y, r + 1.5, r * 0.86 + 1.5);
  E(ctx, g[0], x, y, r, r * 0.86);
  E(ctx, g[1], x - r * 0.12, y - r * 0.18, r * 0.8, r * 0.64);
  E(ctx, g[2], x - r * 0.32, y - r * 0.4, r * 0.4, r * 0.28);
}

const BLOOMS = ["#f472b6", "#fbbf24", "#f8fafc", "#fb7185", "#c084fc"];

/** A long planter filled with shrubs and flowers. */
function planter(ctx: Ctx, x: number, y: number, w: number, seed: number, front = "#b86a45", top = "#d98a62") {
  box(ctx, x, y, w, 15, 14, top, front);
  R(ctx, "#4a3526", x + 3, y - 11, w - 6, 9);
  const r = rng(seed);
  for (let i = 0, n = Math.max(2, Math.round(w / 17)); i < n; i++) shrub(ctx, x + (i + 0.5) * (w / n), y - 14 - r() * 3, 9 + r() * 3, Math.floor(r() * 3));
  for (let i = 0; i < w / 9; i++) R(ctx, BLOOMS[Math.floor(r() * BLOOMS.length)], x + 4 + r() * (w - 10), y - 24 + r() * 15, 3, 3);
}

/** A round pot with a small tree. */
function potTree(ctx: Ctx, x: number, y: number, r: number, k: number) {
  E(ctx, "rgba(24,22,60,0.26)", x + r * 0.9, y + 5, r * 1.1, r * 0.5);
  P(ctx, "#8d98ae", [x - 11, y - 12], [x + 11, y - 12], [x + 8, y + 5], [x - 8, y + 5]);
  R(ctx, "#eef2f8", x - 12, y - 15, 24, 4);
  R(ctx, "#6b4a32", x - 2, y - 28, 4, 15);
  shrub(ctx, x - r * 0.45, y - 30, r * 0.7, k);
  shrub(ctx, x + r * 0.45, y - 31, r * 0.7, k);
  shrub(ctx, x, y - 34 - r * 0.4, r * 0.86, k);
}

function palm(ctx: Ctx, x: number, y: number, s = 1) {
  E(ctx, "rgba(24,22,60,0.26)", x + 16 * s, y + 6, 24 * s, 9 * s);
  P(ctx, "#c4714a", [x - 11, y - 13], [x + 11, y - 13], [x + 8, y + 5], [x - 8, y + 5]);
  R(ctx, "#e39a72", x - 12, y - 16, 24, 4);
  L(ctx, "#6b4a32", 5 * s, [x, y - 14], [x + 2 * s, y - 34 * s], [x, y - 52 * s]);
  L(ctx, "#8b6748", 2 * s, [x - 1, y - 14], [x + 1 * s, y - 34 * s], [x - 1, y - 52 * s]);
  for (const [w, c] of [
    [8 * s, "#235c33"],
    [4.5 * s, "#4fa24b"],
  ] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    for (let a = 0; a < 7; a++) {
      const t = (a / 7) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(x, y - 52 * s);
      ctx.quadraticCurveTo(x + Math.cos(t) * 16 * s, y + (-62 + Math.sin(t) * 6) * s, x + Math.cos(t) * 28 * s, y + (-46 + Math.sin(t) * 15) * s);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
  }
}

/** A dining set: round table, four chairs and a tilted parasol. */
function parasolTable(ctx: Ctx, x: number, y: number, a: string, b: string) {
  for (const [dx, dy] of [
    [-32, 4],
    [22, 4],
    [-5, -18],
  ] as const)
    box(ctx, x + dx, y + dy, 12, 10, 8, "#f8fafc", "#b6bfd0");
  E(ctx, "rgba(24,22,60,0.26)", x + 24, y + 15, 38, 16);
  E(ctx, "#8a5a36", x, y + 4, 19, 12);
  E(ctx, "#dcae7c", x, y, 19, 12);
  E(ctx, "#fff7e6", x - 8, y - 1, 3, 2);
  E(ctx, "#fff7e6", x + 7, y + 3, 3, 2);
  box(ctx, x - 5, y + 21, 12, 10, 8, "#f8fafc", "#b6bfd0");
  R(ctx, "#eef2f8", x - 1.5, y - 40, 3, 40);
  const cy = y - 34;
  const n = 10;
  E(ctx, "rgba(34,28,66,0.72)", x, cy, 37, 21);
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * Math.PI * 2;
    const t1 = ((i + 1) / n) * Math.PI * 2;
    P(ctx, i % 2 ? a : b, [x - 3, cy - 13], [x + Math.cos(t0) * 35.5, cy + Math.sin(t0) * 19.5], [x + Math.cos((t0 + t1) / 2) * 34.5, cy + Math.sin((t0 + t1) / 2) * 18.4], [x + Math.cos(t1) * 35.5, cy + Math.sin(t1) * 19.5]);
  }
  // the side away from the light
  ctx.fillStyle = "rgba(30,22,70,0.16)";
  ctx.beginPath();
  ctx.moveTo(x - 3, cy - 13);
  ctx.ellipse(x, cy, 35.5, 19.5, 0, -0.5, Math.PI * 0.62);
  ctx.closePath();
  ctx.fill();
  E(ctx, "#f8fafc", x - 3, cy - 14, 3, 2.4);
}

function lounger(ctx: Ctx, x: number, y: number, color: string) {
  box(ctx, x, y, 54, 20, 6, "#fffaf0", "#a9825a");
  R(ctx, color, x + 15, y - 4, 36, 16);
  R(ctx, "rgba(255,255,255,0.35)", x + 15, y - 4, 36, 3);
  for (let k = 0; k < 3; k++) R(ctx, "rgba(0,0,0,0.12)", x + 24 + k * 9, y - 4, 1, 16);
  // raised back rest and pillow
  P(ctx, color, [x - 3, y - 15], [x + 13, y - 6], [x + 13, y + 12], [x - 3, y + 3]);
  P(ctx, "rgba(255,255,255,0.65)", [x - 1, y - 10], [x + 6, y - 6], [x + 6, y + 4], [x - 1, y]);
}

function deck(ctx: Ctx, x: number, y: number, w: number, d: number) {
  box(ctx, x, y, w, d, 7, "#c4925f", "#7d5635");
  for (let yy = y - 7; yy < y + d - 7; yy += 10) R(ctx, "rgba(94,58,30,0.42)", x, yy, w, 1);
  const r = rng(x * 7 + y);
  for (let i = 0; i < (w * d) / 420; i++) {
    const row = Math.floor(r() * (d / 10));
    R(ctx, r() < 0.5 ? "rgba(255,226,180,0.24)" : "rgba(94,58,30,0.2)", x + r() * (w - 46), y - 6 + row * 10, 20 + r() * 26, 9);
  }
  R(ctx, "#e2b684", x, y - 7, w, 3);
  R(ctx, "#e2b684", x, y - 7, 3, d);
}

function sofa(ctx: Ctx, x: number, y: number, w: number, d: number, cushions: string[]) {
  box(ctx, x, y, w, d, 11, "#eef0f6", "#a7b0c4");
  const n = cushions.length;
  const along = w >= d;
  cushions.forEach((c, i) => {
    const cx = along ? x + 4 + (i * (w - 8)) / n : x + 4;
    const cy = along ? y - 8 : y - 8 + (i * (d - 8)) / n;
    const cw = along ? (w - 8) / n - 2 : w - 8;
    const cd = along ? d - 9 : (d - 8) / n - 2;
    R(ctx, "#cfd6e6", cx, cy, cw, cd);
    R(ctx, c, cx + cw / 2 - 5, cy + cd / 2 - 5, 11, 10);
    R(ctx, "rgba(255,255,255,0.35)", cx + cw / 2 - 5, cy + cd / 2 - 5, 11, 2);
  });
}

/** Marigold garland. */
function toran(ctx: Ctx, x0: number, x1: number, y: number) {
  const n = Math.round((x1 - x0) / 26);
  for (let k = 0; k < n; k++) {
    const a = x0 + (k * (x1 - x0)) / n;
    const b = x0 + ((k + 1) * (x1 - x0)) / n;
    wire([a, y], [b, y], 9, 6).forEach(([px, py], i) => {
      E(ctx, "rgba(120,40,0,0.5)", px, py + 1, 3.4, 3.2);
      E(ctx, i % 2 ? "#f59e0b" : "#f97316", px, py, 2.9, 2.7);
    });
    P(ctx, "#2f8f46", [a - 3, y + 1], [a + 3, y + 1], [a, y + 12]);
  }
}

/** Timber pergola: `under` draws what stands beneath it, between the back and front posts. */
function pergola(ctx: Ctx, x: number, y: number, w: number, d: number, h: number, under: () => void) {
  shadow(ctx, x, y + 6, w, d - 6, h, "rgba(24,22,60,0.16)");
  const post = (px: number, foot: number) => {
    R(ctx, "rgba(34,28,66,0.72)", px - 1, foot - h, 9, h);
    R(ctx, "#8a5a36", px, foot - h, 7, h - 1);
    R(ctx, "#b87d4e", px, foot - h, 2, h - 1);
  };
  post(x + 4, y + 10);
  post(x + w - 11, y + 10);
  under();
  post(x + 4, y + d);
  post(x + w - 11, y + d);
  // roof slats let the light through
  R(ctx, "rgba(255,244,214,0.12)", x, y - h, w, d);
  for (let i = 0; i <= Math.floor(w / 13); i++) {
    const sx = x + i * (w / Math.floor(w / 13)) - 2;
    R(ctx, "rgba(34,28,66,0.5)", sx + 3, y - h, 2, d);
    R(ctx, "#c48a58", sx, y - h - 4, 4, d + 6);
  }
  for (const by of [y - h, y - h + d - 6]) {
    R(ctx, "rgba(34,28,66,0.72)", x - 7, by - 1, w + 14, 10);
    R(ctx, "#9a673f", x - 6, by, w + 12, 8);
    R(ctx, "#d29a68", x - 6, by, w + 12, 2);
  }
  // bougainvillea over the back and left edges
  const r = rng(x + y);
  for (let i = 0; i < 26; i++) {
    const left = i > 17;
    const vx = left ? x - 4 + r() * 16 : x + r() * w;
    const vy = left ? y - h + r() * d * 0.9 : y - h - 2 + r() * 14;
    shrub(ctx, vx, vy, 6 + r() * 5, i);
    for (let k = 0; k < 4; k++) R(ctx, k % 2 ? "#ec4899" : "#f9a8d4", vx - 7 + r() * 13, vy - 6 + r() * 11, 3, 3);
  }
  toran(ctx, x + 6, x + w - 6, y - h + d + 3);
}

function pole(ctx: Ctx, [x, y]: Pt) {
  E(ctx, "rgba(24,22,60,0.26)", x + 5, y + 2, 9, 4);
  box(ctx, x - 6, y - 5, 12, 9, 6, "#c9d1e0", "#8791a8", false);
  R(ctx, "rgba(34,28,66,0.72)", x - 2.5, y - POLE_H - 3, 5, POLE_H - 3);
  R(ctx, "#eef2f8", x - 1.5, y - POLE_H - 2, 3, POLE_H - 4);
  E(ctx, "#f59e0b", x, y - POLE_H - 3, 3.4, 3.4);
}

function wires(ctx: Ctx, list: Pt[][]) {
  for (const w of list) L(ctx, "rgba(40,30,50,0.75)", 1.2, ...w);
}

function lantern(ctx: Ctx, x: number, y: number, c: string) {
  L(ctx, "#5b3a22", 1, [x, y], [x, y + 7]);
  const cy = y + 18;
  const star = (r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rr = i % 2 ? r * 0.72 : r;
      ctx.lineTo(x + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  };
  star(13.5, "rgba(34,28,66,0.75)");
  star(12, c);
  star(6.5, "#fff3c9");
  for (const dx of [-6, 0, 6]) {
    R(ctx, c, x + dx - 1, cy + 9, 2, 11);
    R(ctx, "#fff3c9", x + dx - 1, cy + 18, 2, 3);
  }
}

function rangoli(ctx: Ctx, x: number, y: number, r: number) {
  const sq = 0.78;
  const petals = (n: number, dist: number, rx: number, ry: number, c: string, off = 0) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + off;
      ctx.save();
      ctx.translate(x + Math.cos(a) * dist, y + Math.sin(a) * dist * sq);
      ctx.scale(1, sq);
      ctx.rotate(a);
      E(ctx, c, 0, 0, rx, ry);
      ctx.restore();
    }
  };
  petals(16, r * 0.92, 5, 4, "#f8fafc");
  petals(12, r * 0.72, r * 0.2, r * 0.13, "#ec4899");
  petals(12, r * 0.56, r * 0.17, r * 0.1, "#facc15", 0.26);
  petals(8, r * 0.36, r * 0.18, r * 0.11, "#22c1b5");
  petals(8, r * 0.2, r * 0.12, r * 0.08, "#f97316", 0.39);
  E(ctx, "#f8fafc", x, y, r * 0.11, r * 0.09);
}

function solarArray(ctx: Ctx, x: number, y: number, cols: number, rows: number) {
  const pw = 45;
  const ph = 26;
  for (let r = 0; r < rows; r++) {
    const py = y + r * 42;
    shadow(ctx, x, py, cols * pw, ph + 8, 14);
    // legs, then the tilted row of panels
    for (let c = 0; c <= cols; c++) R(ctx, "#7a859c", x + c * pw - 1, py + 14, 3, 20);
    R(ctx, "rgba(34,28,66,0.72)", x - 2, py - 8, cols * pw + 3, ph + 10);
    for (let c = 0; c < cols; c++) {
      const px = x + c * pw;
      R(ctx, "#dfe6f2", px, py - 6, pw - 2, ph + 5);
      const g = ctx.createLinearGradient(px, py - 6, px + pw, py + ph);
      g.addColorStop(0, "#4d79cf");
      g.addColorStop(0.5, "#23468f");
      g.addColorStop(1, "#16306e");
      R(ctx, g, px + 1.5, py - 4, pw - 5, ph + 1);
      for (let k = 1; k < 4; k++) R(ctx, "rgba(190,214,255,0.4)", px + (k * pw) / 4, py - 4, 1, ph + 1);
      R(ctx, "rgba(190,214,255,0.4)", px + 1.5, py + 9, pw - 5, 1);
      P(ctx, "rgba(255,255,255,0.2)", [px + 4, py + ph - 3], [px + 17, py - 4], [px + 25, py - 4], [px + 12, py + ph - 3]);
    }
  }
}

function hvac(ctx: Ctx, x: number, y: number, w: number, d: number) {
  const h = 20;
  box(ctx, x, y, w, d, h, "#e6eaf2", "#a3adc0");
  for (let lx = x + 5; lx < x + w - 6; lx += 5) R(ctx, "rgba(50,58,84,0.4)", lx, y + d - h + 5, 2, h - 9);
  const fans = Math.max(1, Math.floor(w / 34));
  for (let i = 0; i < fans; i++) {
    const cx = x + ((i + 0.5) * w) / fans;
    const cy = y - h + d / 2;
    E(ctx, "#8a94aa", cx, cy, 14, 11);
    E(ctx, "#3a4157", cx, cy, 12, 9.4);
    L(ctx, "#9aa4b8", 2, [cx - 10, cy - 3], [cx + 10, cy + 3]);
    L(ctx, "#9aa4b8", 2, [cx - 5, cy + 7], [cx + 5, cy - 7]);
    E(ctx, "#c9d1e0", cx, cy, 3, 2.4);
  }
}

/** Glass-roofed volume with a ridge along its length (skylights, the greenhouse). */
function gable(ctx: Ctx, x: number, y: number, w: number, d: number, h: number, back: string, front: string, frame: string, wall = 8) {
  shadow(ctx, x, y, w, d, h);
  const top = y - wall;
  const ridge = y + d * 0.42 - h;
  const hip = Math.min(22, w * 0.12);
  R(ctx, "rgba(34,28,66,0.72)", x - 3, top - 2, w + 6, d + wall + 4);
  R(ctx, frame, x - 2, top - 1, w + 4, d + wall + 2);
  R(ctx, "rgba(34,28,66,0.22)", x - 2, y + d - wall + 1, w + 4, wall);
  P(ctx, back, [x, top], [x + w, top], [x + w - hip, ridge], [x + hip, ridge]);
  P(ctx, "rgba(255,255,255,0.75)", [x, top], [x + hip, ridge], [x, y + d - wall]);
  P(ctx, "rgba(24,50,110,0.6)", [x + w, top], [x + w - hip, ridge], [x + w, y + d - wall]);
  P(ctx, front, [x + hip, ridge], [x + w - hip, ridge], [x + w, y + d - wall], [x, y + d - wall]);
  const n = Math.round(w / 34);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const rx = x + hip + (w - 2 * hip) * t;
    L(ctx, frame, 2, [x + w * t, top], [rx, ridge], [x + w * t, y + d - wall]);
  }
  L(ctx, frame, 2, [x + hip / 2, (ridge + y + d - wall) / 2], [x + w - hip / 2, (ridge + y + d - wall) / 2]);
  L(ctx, frame, 3, [x, y + d - wall], [x + hip, ridge], [x + w - hip, ridge], [x + w, y + d - wall]);
  L(ctx, frame, 3, [x, top], [x + hip, ridge]);
  L(ctx, frame, 3, [x + w, top], [x + w - hip, ridge]);
}

// ---------------------------------------------------------------------------
// the three terraces
// ---------------------------------------------------------------------------

function westTerrace(ctx: Ctx) {
  hvac(ctx, 62, 68, 120, 40);
  hvac(ctx, 200, 68, 84, 40);
  solarArray(ctx, 420, 56, 5, 3);
  planter(ctx, 306, 84, 88, 4);

  // pickleball court
  {
    const [x, y, w, d] = [62, 148, 336, 244];
    R(ctx, "rgba(34,28,66,0.6)", x - 2, y - 2, w + 4, d + 4);
    R(ctx, "#2f7f8f", x, y, w, d);
    R(ctx, "#3f9f6d", x + 22, y + 22, w - 44, d - 44);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 22, y + 22, w - 44, d - 44);
    for (const lx of [x + 22 + 96, x + w - 22 - 96]) {
      L(ctx, "#f8fafc", 2.5, [lx, y + 22], [lx, y + d - 22]);
    }
    L(ctx, "#f8fafc", 2.5, [x + 22, y + d / 2], [x + 118, y + d / 2]);
    L(ctx, "#f8fafc", 2.5, [x + w - 22, y + d / 2], [x + w - 118, y + d / 2]);
    // net, standing up
    const nx = x + w / 2;
    P(ctx, "rgba(24,22,60,0.22)", [nx, y + 12], [nx + 14, y + 18], [nx + 14, y + d - 6], [nx, y + d - 12]);
    R(ctx, "rgba(230,236,246,0.55)", nx - 2, y - 6, 4, d - 8);
    for (let yy = y - 4; yy < y + d - 16; yy += 5) R(ctx, "rgba(34,28,66,0.45)", nx - 2, yy, 4, 1.5);
    R(ctx, "#f8fafc", nx - 2, y - 8, 4, 4);
    for (const py of [y + 12, y + d - 10]) {
      R(ctx, INK, nx - 4, py - 22, 8, 23);
      R(ctx, "#f59e0b", nx - 3, py - 21, 6, 21);
    }
    // two paddles and a ball mid-rally
    for (const [px, py, c] of [
      [x + 74, y + 146, "#ef4444"],
      [x + w - 78, y + 88, "#3b82f6"],
    ] as const) {
      E(ctx, "rgba(24,22,60,0.3)", px + 5, py + 8, 10, 6);
      E(ctx, INK, px, py, 9, 10.5);
      E(ctx, c, px, py, 7.5, 9);
      R(ctx, "#5b3a22", px - 2, py + 9, 4, 9);
    }
    E(ctx, "rgba(24,22,60,0.3)", x + 140, y + 122, 5, 3);
    E(ctx, "#fde047", x + 136, y + 110, 5, 5);
    // floodlights at the back corners
    for (const fx of [x + 6, x + w - 6]) {
      R(ctx, INK, fx - 3, y - 44, 6, 50);
      R(ctx, "#c9d1e0", fx - 2, y - 43, 4, 49);
      box(ctx, fx - 13, y - 38, 26, 5, 8, "#5d6880", "#fff6d8", false);
    }
    for (const bx of [x + 14, x + w - 98]) box(ctx, bx, y + d + 10, 84, 12, 9, "#d9a673", "#8a5a36");
  }

  // giant chess
  {
    const [x, y, c] = [452, 232, 21];
    R(ctx, "rgba(34,28,66,0.72)", x - 8, y - 8, c * 8 + 16, c * 8 + 16);
    R(ctx, "#8a5a36", x - 6, y - 6, c * 8 + 12, c * 8 + 12);
    for (let i = 0; i < 64; i++) R(ctx, (i + (i >> 3)) % 2 ? "#5f7397" : "#eef2f8", x + (i % 8) * c, y + (i >> 3) * c, c, c);
    const piece = (cx: number, cy: number, white: boolean, tall: number) => {
      const px = x + (cx + 0.5) * c;
      const py = y + (cy + 0.8) * c;
      E(ctx, "rgba(24,22,60,0.3)", px + 6, py + 1, 9, 4);
      const body = white ? "#ffffff" : "#39405c";
      R(ctx, INK, px - 6, py - tall - 1, 12, tall + 3);
      R(ctx, body, px - 5, py - 5, 10, 6);
      R(ctx, body, px - 3, py - tall, 6, tall);
      E(ctx, INK, px, py - tall - 2, 6, 6);
      E(ctx, body, px, py - tall - 2, 4.6, 4.6);
      if (tall > 14) R(ctx, "#f59e0b", px - 1, py - tall - 11, 2, 5);
    };
    for (const [cx, cy, w, t] of [
      [0, 0, 0, 12],
      [3, 0, 0, 17],
      [4, 0, 0, 18],
      [7, 0, 0, 12],
      [1, 1, 0, 8],
      [2, 1, 0, 8],
      [5, 1, 0, 8],
      [6, 1, 0, 8],
      [4, 3, 0, 8],
      [3, 4, 1, 8],
      [5, 5, 1, 12],
      [0, 6, 1, 8],
      [1, 6, 1, 8],
      [6, 6, 1, 8],
      [7, 6, 1, 8],
      [3, 7, 1, 17],
      [4, 7, 1, 18],
      [7, 7, 1, 12],
    ])
      piece(cx, cy, !!w, t);
  }

  // kitchen garden in raised beds
  R(ctx, "rgba(214,190,150,0.8)", 52, 446, 398, 128);
  for (let i = 0; i < 130; i++) R(ctx, i % 2 ? "rgba(120,96,64,0.3)" : "rgba(255,246,224,0.45)", 54 + ((i * 97) % 392), 448 + ((i * 53) % 122), 4, 2);
  for (let row = 0; row < 2; row++)
    for (let c = 0; c < 4; c++) {
      const x = 62 + c * 97;
      const y = 482 + row * 56;
      box(ctx, x, y, 82, 28, 12, "#b9834f", "#875934");
      R(ctx, "#4a3526", x + 4, y - 8, 74, 20);
      const kind = row * 4 + c;
      for (let i = 0; i < 5; i++) {
        const px = x + 12 + i * 14.5;
        const py = y + 1;
        if (kind % 4 === 0) {
          shrub(ctx, px, py, 7, 1);
          R(ctx, "#ef4444", px - 4, py - 3, 4, 4);
          R(ctx, "#ef4444", px + 2, py + 1, 4, 4);
        } else if (kind % 4 === 1) {
          E(ctx, "#3f8f45", px, py, 7, 6);
          E(ctx, "#a8dc7a", px, py - 1, 4.5, 3.6);
        } else if (kind % 4 === 2) {
          R(ctx, "#3f8f45", px - 1, py - 15, 3, 18);
          E(ctx, "#f59e0b", px, py - 16, 6, 5.4);
          E(ctx, "#6b3f1d", px, py - 16, 2.6, 2.4);
        } else {
          shrub(ctx, px, py, 7, 2);
          R(ctx, "#c084fc", px - 3, py - 6, 3, 5);
          R(ctx, "#a855f7", px + 1, py - 8, 3, 6);
        }
      }
    }
  for (const p of FARM_POLES) pole(ctx, p);
  wires(ctx, FARM_WIRES);

  // stair house
  {
    const [x, y, w, d, h] = [506, 506, 132, 60, 52];
    box(ctx, x, y, w, d, h, "#eef2f8", "#cdd5e3");
    R(ctx, "#b9c3d6", x + 8, y - h + 8, w - 16, d - 16);
    R(ctx, "#dfe6f1", x + 10, y - h + 10, w - 20, d - 20);
    const fy = y + d;
    R(ctx, INK, x + 42, fy - 44, 48, 44);
    R(ctx, vgrad(ctx, fy - 42, fy, "#ffe9b8", "#f3c987"), x + 45, fy - 41, 42, 41);
    R(ctx, INK, x + 65, fy - 41, 2, 41);
    box(ctx, x + 34, fy - 2, 64, 8, 5, "#c9d1e0", "#8791a8", false);
    R(ctx, "#f59e0b", x + 36, fy - 50, 60, 5);
    potTree(ctx, x + 18, fy + 8, 13, 1);
    potTree(ctx, x + w - 18, fy + 8, 13, 0);
  }

  // hammock and yoga mats along the front
  palm(ctx, 72, 646, 0.92);
  palm(ctx, 204, 646, 0.92);
  ctx.fillStyle = "rgba(24,22,60,0.24)";
  E(ctx, "rgba(24,22,60,0.24)", 144, 646, 46, 7);
  for (const [w, c] of [
    [13, "rgba(34,28,66,0.72)"],
    [10, "#f472b6"],
    [4, "#fde68a"],
  ] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(84, 612);
    ctx.quadraticCurveTo(138, 644, 194, 612);
    ctx.stroke();
  }
  ["#a78bfa", "#38bdf8", "#34d399", "#fb923c"].forEach((c, i) => {
    const x = 262 + i * 52;
    R(ctx, "rgba(24,22,60,0.3)", x + 2, 596, 32, 56);
    R(ctx, c, x, 594, 32, 56);
    R(ctx, "rgba(255,255,255,0.35)", x + 3, 597, 26, 2);
    R(ctx, "rgba(0,0,0,0.14)", x, 640, 32, 2);
    E(ctx, "rgba(255,255,255,0.5)", x + 16, 622, 7, 6);
  });
}

function mainTerrace(ctx: Ctx) {
  // atrium skylights
  gable(ctx, 736, 76, 284, 122, 24, "#e2f6ff", "#7cc0ea", "#f4f7fc");
  gable(ctx, 1056, 76, 246, 122, 24, "#e2f6ff", "#7cc0ea", "#f4f7fc");
  hvac(ctx, 1334, 158, 86, 42);
  box(ctx, BEACON.x - 26, BEACON.y - 8, 52, 24, 18, "#dfe5ef", "#97a2b7");

  // pool deck
  deck(ctx, 724, 256, 248, 322);
  {
    const { x, y, w, d } = POOL;
    R(ctx, "rgba(34,28,66,0.72)", x - 8, y - 9, w + 16, d + 14);
    R(ctx, "#f4f7fc", x - 7, y - 8, w + 14, d + 12);
    R(ctx, "#2492b8", x, y, w, d - 4);
    R(ctx, "#bfeaf3", x, y, w, 12);
    for (let k = 0; k < w; k += 12) R(ctx, "rgba(20,90,130,0.35)", x + k, y, 1, 12);
    R(ctx, vgrad(ctx, y + 12, y + d, "#74e3ee", "#37bfdb", "#1f93c4"), x, y + 12, w, d - 16);
    R(ctx, "rgba(10,60,110,0.22)", x, y + 12, 8, d - 16);
    const r = rng(31);
    for (let i = 0; i < 42; i++) R(ctx, i % 3 ? "rgba(255,255,255,0.42)" : "rgba(16,110,160,0.35)", x + 8 + r() * (w - 34), y + 20 + r() * (d - 40), 8 + r() * 14, 2);
    for (let k = 0; k < 3; k++) R(ctx, "rgba(255,255,255,0.3)", x + 8, y + d - 12 - k * 7, 44 - k * 9, 4);
    // ladder, flamingo ring and a beach ball
    for (const lx of [x + w - 30, x + w - 18]) R(ctx, "#e6ecf5", lx, y - 14, 3, 32);
    for (let k = 0; k < 3; k++) R(ctx, "#e6ecf5", x + w - 28, y + 2 + k * 7, 12, 2);
    E(ctx, "rgba(10,60,110,0.3)", x + 48, y + 108, 26, 17);
    E(ctx, "#ec5f9d", x + 44, y + 100, 26, 18);
    E(ctx, "#fba6cb", x + 42, y + 97, 22, 14);
    E(ctx, "#39c3dc", x + 44, y + 100, 12, 8);
    L(ctx, "#ec5f9d", 6, [x + 62, y + 94], [x + 72, y + 80], [x + 66, y + 68]);
    E(ctx, "#fba6cb", x + 65, y + 67, 6, 5);
    P(ctx, INK, [x + 60, y + 65], [x + 60, y + 71], [x + 54, y + 71]);
    E(ctx, "rgba(10,60,110,0.3)", x + 98, y + 212, 12, 7);
    E(ctx, "#f8fafc", x + 96, y + 204, 11, 11);
    P(ctx, "#ef4444", [x + 96, y + 204], [x + 88, y + 196], [x + 98, y + 193]);
    P(ctx, "#facc15", [x + 96, y + 204], [x + 106, y + 200], [x + 104, y + 211]);
    P(ctx, "#3b82f6", [x + 96, y + 204], [x + 90, y + 213], [x + 85, y + 204]);
  }
  ["#fb7185", "#fbbf24", "#34d399", "#60a5fa"].forEach((c, i) => lounger(ctx, 906, 286 + i * 72, c));
  for (const uy of [322, 466]) {
    box(ctx, 916, uy - 2, 22, 12, 9, "#f8fafc", "#b6bfd0");
    E(ctx, "#fb923c", 922, uy - 7, 3, 3);
    R(ctx, "#38bdf8", 930, uy - 14, 4, 8);
  }

  // painted logo pad
  {
    const { x, y, r } = LOGO;
    E(ctx, "rgba(34,28,66,0.72)", x, y, r + 5, (r + 5) * 0.92);
    E(ctx, "#eef2f8", x, y, r + 3, (r + 3) * 0.92);
    E(ctx, "#f59e0b", x, y, r - 4, (r - 4) * 0.92);
    E(ctx, "#fcd34d", x - 3, y - 4, r - 9, (r - 9) * 0.92);
    E(ctx, INK, x, y, r - 16, (r - 16) * 0.92);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      E(ctx, i % 3 ? "rgba(255,255,255,0.35)" : CY, x + Math.cos(a) * (r - 23), y + Math.sin(a) * (r - 23) * 0.92, 1.8, 1.8);
    }
    ctx.fillStyle = "#f59e0b";
    ctx.font = `bold 58px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("GP", x, y + 3);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
  }
  planter(ctx, 990, 560, 168, 9, "#c9d1e0", "#eef2f8");
  potTree(ctx, 1000, 316, 15, 0);
  potTree(ctx, 1148, 316, 15, 2);

  // rooftop bar
  {
    R(ctx, "rgba(34,28,66,0.5)", 1182, 246, 240, 330);
    for (let i = 0; i < 8 * 11; i++) R(ctx, (i + Math.floor(i / 8)) % 2 ? "#e7d8c3" : "#cdb79a", 1184 + (i % 8) * 29.5, 248 + Math.floor(i / 8) * 29.7, 29.5, 29.7);
    // back shelf with bottles
    box(ctx, 1200, 268, 206, 18, 44, "#8a5a36", "#5f3d25");
    for (let row = 0; row < 2; row++) {
      R(ctx, "#ffe2a8", 1206, 246 + row * 20, 194, 15);
      R(ctx, "#c48a58", 1206, 261 + row * 20, 194, 2);
      for (let i = 0; i < 17; i++) {
        const c = ["#22a06b", "#e11d48", "#f59e0b", "#7c3aed", "#0ea5e9"][(i * 3 + row) % 5];
        const h = 8 + ((i * 7 + row * 5) % 5);
        R(ctx, c, 1211 + i * 11, 261 + row * 20 - h, 5, h);
        R(ctx, "#f8fafc", 1212.5 + i * 11, 259 + row * 20 - h, 2, 2);
      }
    }
    // counter and striped awning on posts
    box(ctx, 1196, 340, 214, 26, 26, "#f6ead6", "#a8703f");
    for (let k = 0; k < 10; k++) R(ctx, "rgba(74,44,20,0.35)", 1196 + k * 21.4, 341, 1.5, 25);
    R(ctx, CY, 1196, 364, 214, 2);
    for (const [gx, c] of [
      [1220, "#fb923c"],
      [1262, "#f472b6"],
      [1330, "#a3e635"],
      [1378, "#fbbf24"],
    ] as const) {
      R(ctx, "rgba(255,255,255,0.85)", gx, 316, 7, 10);
      R(ctx, c, gx + 1, 319, 5, 6);
    }
    for (const px of [1192, 1408]) {
      R(ctx, INK, px - 1, 276, 7, 92);
      R(ctx, "#d29a68", px, 277, 5, 90);
    }
    for (let k = 0; k < 12; k++) {
      const x = 1184 + k * 19.8;
      R(ctx, k % 2 ? "#f8fafc" : "#ef5a6f", x, 288, 19.8, 20);
      E(ctx, k % 2 ? "#dfe5ef" : "#c93d55", x + 9.9, 308, 9.9, 6);
    }
    R(ctx, INK, 1184, 286, 237.6, 2);
    for (let i = 0; i < 6; i++) {
      const sx = 1216 + i * 35;
      E(ctx, "rgba(24,22,60,0.26)", sx + 5, 398, 9, 4);
      R(ctx, "#5d6880", sx - 1.5, 382, 3, 15);
      E(ctx, INK, sx, 381, 9.5, 6);
      E(ctx, i % 2 ? "#22c1b5" : "#f59e0b", sx, 379.6, 8.5, 5);
    }
    // high tables
    for (const [tx, ty] of [
      [1232, 470],
      [1302, 498],
      [1374, 470],
    ]) {
      E(ctx, "rgba(24,22,60,0.26)", tx + 12, ty + 4, 22, 9);
      R(ctx, "#5d6880", tx - 2, ty - 24, 4, 26);
      E(ctx, INK, tx, ty - 24, 21, 13);
      E(ctx, "#f8fafc", tx, ty - 26, 20, 12);
      E(ctx, "#f59e0b", tx - 6, ty - 27, 3.5, 2.6);
      R(ctx, "#38bdf8", tx + 5, ty - 34, 5, 8);
    }
    planter(ctx, 1190, 552, 222, 12);
  }

  // ---- party deck
  deck(ctx, 724, 628, 700, 322);
  rangoli(ctx, 1076, 718, 50);
  for (const p of DECK_POLES.slice(0, 4)) pole(ctx, p);

  pergola(ctx, 752, 700, 206, 128, 58, () => {
    R(ctx, "#7c2d4f", 782, 716, 150, 92);
    R(ctx, "#b04a72", 787, 721, 140, 82);
    for (let k = 0; k < 7; k++) E(ctx, "#fcd34d", 797 + k * 20, 762, 4, 4);
    sofa(ctx, 780, 716, 150, 24, ["#f59e0b", "#22c1b5", "#ec4899"]);
    sofa(ctx, 776, 746, 26, 62, ["#ec4899", "#f59e0b"]);
    box(ctx, 836, 768, 56, 24, 12, "#dcae7c", "#8a5a36");
    E(ctx, "#fff7e6", 852, 764, 4, 3);
    E(ctx, "#fff7e6", 874, 768, 4, 3);
    R(ctx, "#2f8f46", 861, 752, 4, 8);
  });

  // fire pit with a round bench
  {
    const { x, y } = FIRE;
    E(ctx, "rgba(24,22,60,0.26)", x + 7, y + 9, 74, 52);
    ctx.lineCap = "round";
    for (const [w, c, oy] of [
      [25, "rgba(34,28,66,0.72)", 0],
      [22, "#8d98ae", 0],
      [20, "#f1f4fa", -7],
    ] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      for (const [a0, a1] of [
        [-0.42, 0.42],
        [0.58, 1.42],
        [1.58, 2.42],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, y + oy, 60, 42, 0, a0 * Math.PI + 1.571, a1 * Math.PI + 1.571);
        ctx.stroke();
      }
    }
    ctx.lineCap = "butt";
    ["#f59e0b", "#ec4899", "#22c1b5", "#a78bfa", "#fb7185", "#34d399"].forEach((c, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.52;
      E(ctx, "rgba(34,28,66,0.3)", x + Math.cos(a) * 60, y - 5 + Math.sin(a) * 42, 8, 7);
      E(ctx, c, x + Math.cos(a) * 60, y - 8 + Math.sin(a) * 42, 7.4, 6.4);
    });
    E(ctx, "rgba(34,28,66,0.72)", x, y + 1, 29, 21);
    E(ctx, "#8b8fa3", x, y, 27, 19);
    E(ctx, "#c6cad8", x, y - 6, 27, 18);
    E(ctx, "#3a2a2a", x, y - 6, 19, 12);
    for (const [a, b] of [
      [-12, 6],
      [12, 5],
      [0, 8],
    ])
      L(ctx, "#7a4a28", 5, [x + a, y - 6 + b * 0.6], [x - a * 0.7, y - 12]);
  }

  parasolTable(ctx, 1240, 736, "#ef5a6f", "#fff1e6");
  parasolTable(ctx, 1362, 736, "#22a7d6", "#f0fbff");
  parasolTable(ctx, 1240, 850, "#f5b52e", "#fff8e1");
  parasolTable(ctx, 1362, 850, "#8b6cf0", "#f6f1ff");
  planter(ctx, 752, 918, 196, 21);
  planter(ctx, 1206, 918, 192, 22);
  for (const p of DECK_POLES.slice(4)) pole(ctx, p);
  wires(ctx, DECK_WIRES);
}

function eastTerrace(ctx: Ctx) {
  solarArray(ctx, 1510, 56, 7, 3);
  // greenhouse full of seedlings
  gable(ctx, 1514, 224, 148, 74, 24, "#e4fbf0", "#a5e0c8", "#f4f7fc", 14);
  for (let i = 0; i < 7; i++) shrub(ctx, 1528 + i * 20, 270 + (i % 2) * 4, 7, i);
  R(ctx, "rgba(210,255,236,0.28)", 1516, 232, 144, 52);

  // walled garden
  {
    const [x, y, w, d] = [1508, 336, 366, 326];
    box(ctx, x, y, w, d, 9, "#eef2f8", "#a7b0c4");
    const [gx, gy, gw, gd] = [x + 7, y - 2, w - 14, d - 14];
    R(ctx, "#74b552", gx, gy, gw, gd);
    const r = rng(2026);
    for (let i = 0; i < 520; i++) R(ctx, r() < 0.5 ? "#63a344" : "#8ecb66", gx + r() * (gw - 4), gy + r() * (gd - 3), 4, 2);
    // stone paths meeting at the fountain
    const { x: fx, y: fy } = FOUNTAIN;
    for (const [px, py, pw, pd] of [
      [gx, fy - 17, gw, 34],
      [fx - 17, gy, 34, gd],
    ]) {
      R(ctx, "#b7a988", px, py, pw, pd);
      R(ctx, "#e4d9bf", px + 2, py + 2, pw - 4, pd - 4);
      for (let i = 0; i < (pw * pd) / 170; i++) R(ctx, r() < 0.5 ? "#cfc2a3" : "#f3ebd8", px + 3 + r() * (pw - 16), py + 3 + r() * (pd - 10), 10, 6);
    }
    E(ctx, "#b7a988", fx, fy, 66, 52);
    E(ctx, "#e4d9bf", fx, fy, 63, 49);
    // flower beds in the four corners
    for (const [bx, by, c] of [
      [gx + 70, gy + 62, "#f472b6"],
      [gx + gw - 70, gy + 62, "#fbbf24"],
      [gx + 70, gy + gd - 56, "#c084fc"],
      [gx + gw - 70, gy + gd - 56, "#fb7185"],
    ] as const) {
      E(ctx, "#4a3526", bx, by, 46, 27);
      E(ctx, "#3f8f45", bx, by - 2, 43, 24);
      for (let i = 0; i < 70; i++) {
        const a = r() * Math.PI * 2;
        const q = Math.sqrt(r());
        R(ctx, r() < 0.7 ? c : "#fff7e6", bx + Math.cos(a) * 38 * q, by - 4 + Math.sin(a) * 19 * q, 4, 4);
      }
    }
    // two-tier fountain
    E(ctx, "rgba(24,22,60,0.26)", fx + 8, fy + 9, 44, 32);
    E(ctx, "rgba(34,28,66,0.72)", fx, fy + 3, 43, 32);
    E(ctx, "#a7b0c4", fx, fy + 2, 41, 30);
    E(ctx, "#f4f7fc", fx, fy - 5, 41, 29);
    E(ctx, "#33b4dc", fx, fy - 5, 35, 23);
    E(ctx, "#8be4f4", fx - 6, fy - 10, 20, 9);
    R(ctx, "#c9d1e0", fx - 4, fy - 32, 8, 26);
    E(ctx, "rgba(34,28,66,0.72)", fx, fy - 31, 17, 10);
    E(ctx, "#f4f7fc", fx, fy - 32, 16, 9);
    E(ctx, "#5fd0ea", fx, fy - 32, 12, 6);
    // benches and corner trees
    for (const [bx, by] of [
      [gx + 74, fy - 30],
      [gx + gw - 132, fy - 30],
    ])
      box(ctx, bx, by, 58, 11, 10, "#d9a673", "#8a5a36");
    for (const [tx, ty, k] of [
      [gx + 22, gy + 58, 0],
      [gx + gw - 22, gy + 58, 1],
      [gx + 22, gy + gd - 14, 1],
      [gx + gw - 22, gy + gd - 14, 0],
    ])
      potTree(ctx, tx, ty, 21, k);
    for (const [lx, ly] of GARDEN_LAMPS) {
      R(ctx, INK, lx - 2.5, ly - 17, 5, 18);
      R(ctx, "#fff0c2", lx - 1.5, ly - 16, 3, 6);
      R(ctx, "#5d6880", lx - 1.5, ly - 10, 3, 10);
    }
  }

  // stargazing corner: a telescope, bean bags and a star rug
  deck(ctx, 1622, 706, 252, 134);
  {
    E(ctx, "#1f2a5c", 1748, 772, 66, 42);
    E(ctx, "#33408a", 1748, 772, 60, 37);
    const r = rng(77);
    for (let i = 0; i < 26; i++) R(ctx, i % 4 ? "#e8edff" : "#fde68a", 1700 + r() * 94, 744 + r() * 54, 3, 3);
    E(ctx, "#fde68a", 1772, 762, 10, 10);
    E(ctx, "#33408a", 1777, 758, 9, 9);
    for (const [bx, by, c] of [
      [1656, 778, "#fb7185"],
      [1686, 812, "#22c1b5"],
      [1836, 806, "#f59e0b"],
    ] as const) {
      E(ctx, "rgba(24,22,60,0.26)", bx + 6, by + 6, 21, 11);
      E(ctx, "rgba(34,28,66,0.72)", bx, by, 20, 15);
      E(ctx, c, bx, by, 18.5, 13.5);
      E(ctx, "rgba(255,255,255,0.28)", bx - 5, by - 5, 8, 4.6);
      E(ctx, "rgba(0,0,0,0.16)", bx + 2, by + 1, 9, 5);
    }
    // telescope aimed at the moon
    const [tx, ty] = [1826, 744];
    E(ctx, "rgba(24,22,60,0.26)", tx + 10, ty + 4, 22, 8);
    for (const lx of [-13, 0, 13]) L(ctx, INK, 3.4, [tx, ty - 32], [tx + lx, ty + (lx ? 2 : 7)]);
    L(ctx, INK, 15, [tx + 15, ty - 22], [tx - 25, ty - 52]);
    L(ctx, "#f4f7fc", 11, [tx + 13, ty - 23.5], [tx - 23, ty - 50.5]);
    L(ctx, "#f59e0b", 11, [tx - 14, ty - 43.8], [tx - 18, ty - 46.8]);
    L(ctx, "#5d6880", 7, [tx + 20, ty - 18], [tx + 13, ty - 23.5]);
  }
  hvac(ctx, 1512, 724, 88, 42);
  planter(ctx, 1512, 818, 90, 33);
}

const GARDEN_LAMPS: Pt[] = [
  [1562, 474],
  [1562, 538],
  [1814, 474],
  [1814, 538],
  [1662, 380],
  [1714, 380],
  [1662, 630],
  [1714, 630],
];

// ---------------------------------------------------------------------------
// roof surface, parapet and railing
// ---------------------------------------------------------------------------

function pavers(ctx: Ctx, b: Block, base: string) {
  const w = b.rx1 - b.rx0;
  R(ctx, base, b.rx0, 0, w, b.y0 + 2);
  const r = rng(b.seed);
  for (let y = 0; y < b.y0; y += 24)
    for (let x = b.rx0; x < b.rx1; x += 48) {
      const v = r();
      const off = (y / 24) % 2 ? 24 : 0;
      if (v < 0.22) R(ctx, "rgba(255,255,255,0.3)", x - off, y, 47, 23);
      else if (v > 0.8) R(ctx, "rgba(70,78,120,0.1)", x - off, y, 47, 23);
      R(ctx, "rgba(70,78,120,0.17)", x - off, y, 1.5, 24);
    }
  for (let y = 0; y < b.y0; y += 24) R(ctx, "rgba(70,78,120,0.17)", b.rx0, y, w, 1.5);
}

/** Low wall around the roof; `left`/`right` say which sides are open to the outside. */
function parapet(ctx: Ctx, b: Block, left: boolean, right: boolean) {
  const w = b.rx1 - b.rx0;
  // north: the inner face looks at us
  R(ctx, "rgba(24,22,60,0.2)", b.rx0, 26, w, 9);
  R(ctx, "#b4bccd", b.rx0, 9, w, 17);
  for (let x = b.rx0 + 40; x < b.rx1; x += 64) R(ctx, "rgba(60,66,104,0.25)", x, 9, 1.5, 17);
  R(ctx, "#f6f8fc", b.rx0, 0, w, 9);
  R(ctx, "#ffffff", b.rx0, 0, w, 2);
  R(ctx, "rgba(34,28,66,0.4)", b.rx0, 9, w, 1);
  if (left) {
    R(ctx, "rgba(24,22,60,0.16)", b.rx0 + 11, 26, 9, b.y0 - 26);
    R(ctx, "#f6f8fc", b.rx0, 0, 11, b.y0);
    R(ctx, "rgba(34,28,66,0.4)", b.rx0 + 11, 9, 1, b.y0 - 9);
  }
  if (right) {
    R(ctx, "#eceff6", b.rx1 - 11, 0, 11, b.y0);
    R(ctx, "rgba(34,28,66,0.4)", b.rx1 - 12, 9, 1, b.y0 - 9);
  }
}

/** Glass balustrade along the front edge. */
function railing(ctx: Ctx, b: Block) {
  const top = b.y0 - 24;
  R(ctx, "rgba(196,232,250,0.34)", b.rx0 + 4, top, b.rx1 - b.rx0 - 8, 24);
  for (let x = b.rx0 + 30; x < b.rx1 - 20; x += 96) P(ctx, "rgba(255,255,255,0.3)", [x, b.y0], [x + 14, top], [x + 26, top], [x + 12, b.y0]);
  for (let x = b.rx0 + 4; x < b.rx1; x += 48) {
    R(ctx, "rgba(34,28,66,0.6)", x - 1, top, 5, 24);
    R(ctx, "#eef2f8", x, top, 3, 24);
  }
  R(ctx, "rgba(34,28,66,0.6)", b.rx0 + 2, top - 4, b.rx1 - b.rx0 - 4, 6);
  R(ctx, "#ffffff", b.rx0 + 2, top - 3, b.rx1 - b.rx0 - 4, 3);
}

// ---------------------------------------------------------------------------
// night
// ---------------------------------------------------------------------------

const strings = (list: Pt[][]): Light[] => list.flatMap((w) => [2, 5, 8].map((i) => ({ x: (w[i] ?? w[w.length - 1])[0], y: (w[i] ?? w[w.length - 1])[1] + 44, r: 92, c: WARM, a: 0.42 })));

const LIGHTS = {
  west: [
    { x: 70, y: 180, r: 210, c: COOL, a: 0.8 },
    { x: 390, y: 180, r: 210, c: COOL, a: 0.8 },
    { x: 230, y: 290, r: 210, c: COOL, a: 0.5 },
    { x: 536, y: 330, r: 150, c: WARM, a: 0.75 },
    { x: 572, y: 588, r: 130, c: WARM, a: 0.95 },
    { x: 138, y: 640, r: 120, c: WARM, a: 0.5 },
    { x: 340, y: 630, r: 140, c: PINK, a: 0.35 },
    ...strings(FARM_WIRES),
  ] as Light[],
  main: [
    { x: 878, y: 150, r: 220, c: WARM, a: 0.7 },
    { x: 1180, y: 150, r: 200, c: WARM, a: 0.7 },
    { x: 812, y: 415, r: 210, c: CYAN, a: 0.95, sy: 1.2 },
    { x: 940, y: 400, r: 130, c: WARM, a: 0.5, sy: 1.4 },
    { x: LOGO.x, y: LOGO.y, r: 170, c: AMBER, a: 0.8 },
    { x: 1302, y: 320, r: 190, c: WARM, a: 1 },
    { x: 1302, y: 470, r: 150, c: AMBER, a: 0.55 },
    { x: FIRE.x, y: FIRE.y, r: 170, c: AMBER, a: 1 },
    { x: 856, y: 770, r: 150, c: WARM, a: 0.8 },
    { x: 1302, y: 800, r: 190, c: WARM, a: 0.55 },
    ...strings(DECK_WIRES),
  ] as Light[],
  east: [
    { x: 1588, y: 264, r: 130, c: [150, 255, 190], a: 0.8 },
    { x: FOUNTAIN.x, y: FOUNTAIN.y, r: 130, c: CYAN, a: 0.75 },
    { x: 1748, y: 772, r: 150, c: PINK, a: 0.4 },
    { x: 1836, y: 790, r: 100, c: WARM, a: 0.6 },
    ...GARDEN_LAMPS.map(([x, y]) => ({ x, y: y + 4, r: 74, c: WARM, a: 0.85 })),
  ] as Light[],
};

/** What shines by itself once the roof is dark. */
function mainGlow(ctx: Ctx) {
  for (const [x, w] of [
    [736, 284],
    [1056, 246],
  ]) {
    R(ctx, vgrad(ctx, 78, 190, "rgba(255,214,140,0.25)", "rgba(255,196,106,0.62)"), x + 4, 74, w - 8, 112);
    bloom(ctx, x + w / 2, 140, w * 0.7, WARM, 0.32, 0.6);
  }
  R(ctx, "rgba(96,240,255,0.26)", POOL.x, POOL.y + 12, POOL.w, POOL.d - 16);
  for (let i = 0; i < 4; i++) for (const px of [POOL.x + 6, POOL.x + POOL.w - 6]) bloom(ctx, px, POOL.y + 40 + i * 68, 34, CYAN, 0.75);
  bloom(ctx, 1302, 262, 130, WARM, 0.4, 0.4);
  R(ctx, "rgba(120,240,255,0.95)", 1196, 364, 214, 2);
  bloom(ctx, 1302, 368, 120, CYAN, 0.35, 0.2);
}

function hang(ctx: Ctx, minX: number, maxX: number, night: boolean) {
  for (const l of LANTERNS) if (l.x >= minX && l.x < maxX) {
    lantern(ctx, l.x, l.y, l.c);
    if (night) bloom(ctx, l.x, l.y + 18, 54, l.rgb, 0.75);
  }
  for (const b of BULBS) if (b.x >= minX && b.x < maxX) {
    E(ctx, "rgba(34,28,66,0.7)", b.x, b.y, 3.6, 3.8);
    E(ctx, night ? "#fff8e0" : `rgb(${b.c.join(",")})`, b.x, b.y, 2.7, 3);
    if (night) bloom(ctx, b.x, b.y, 15, b.c, 0.7);
  }
}

/** Paint one block's roof, from the back parapet to the front railing. */
export function drawTerrace(ctx: Ctx, b: Block, night: boolean) {
  const [paint, lights, base] = b === WEST ? ([westTerrace, LIGHTS.west, "#d5d9e4"] as const) : b === MAIN ? ([mainTerrace, LIGHTS.main, "#dfe2ea"] as const) : ([eastTerrace, LIGHTS.east, "#d5d9e4"] as const);
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.rx0, 0, b.rx1 - b.rx0, b.y0 + 1);
  ctx.clip();
  pavers(ctx, b, base);
  parapet(ctx, b, b !== EAST, b !== WEST);
  // the taller main block shades the east wing
  if (b === EAST) R(ctx, "rgba(24,22,60,0.2)", b.rx0, 0, 52, b.y0);
  paint(ctx);
  railing(ctx, b);
  if (night) {
    applyNight(ctx, { x: b.rx0, y: 0, w: b.rx1 - b.rx0, h: b.y0 + 1 }, AMBIENT, lights);
    if (b === MAIN) mainGlow(ctx);
    if (b === WEST) for (const fx of [68, 392]) bloom(ctx, fx, 108, 46, COOL, 0.8);
    if (b === EAST) {
      for (const [x, y] of GARDEN_LAMPS) bloom(ctx, x, y - 13, 20, WARM, 0.8);
      bloom(ctx, FOUNTAIN.x, FOUNTAIN.y - 8, 52, CYAN, 0.5, 0.7);
      bloom(ctx, 1588, 262, 90, [120, 255, 170], 0.3, 0.5);
    }
  }
  hang(ctx, b.rx0, b.rx1, night);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// live pass
// ---------------------------------------------------------------------------

const glows = new Map<string, HTMLCanvasElement>();
/** A cached glow dot, so twinkling bulbs cost one drawImage each. */
function glowDot(c: Rgb): HTMLCanvasElement {
  const key = c.join(",");
  let g = glows.get(key);
  if (!g) {
    g = document.createElement("canvas");
    g.width = g.height = 40;
    bloom(g.getContext("2d")!, 20, 20, 20, c, 1);
    glows.set(key, g);
  }
  return g;
}

/** Water, fire, fairy lights, turbines and the hologram. `n` is how far night has fallen (0..1). */
export function drawTerraceLive(ctx: Ctx, t: number, n: number) {
  const alpha = ctx.globalAlpha;

  // pool: light bands drifting over the water
  for (let i = 0; i < 7; i++) {
    const k = (t * 0.05 + i / 7) % 1;
    const y = POOL.y + 18 + k * (POOL.d - 32);
    const x = POOL.x + 12 + Math.sin(t * 0.7 + i * 2.1) * 8 + (i % 3) * 26;
    R(ctx, `rgba(255,255,255,${0.42 * Math.sin(k * Math.PI)})`, x, y, 34 + (i % 2) * 14, 2);
  }

  // fountain: droplets on their way down
  for (let i = 0; i < 14; i++) {
    const k = (t * 0.9 + i / 14) % 1;
    const a = (i * 2.4) % (Math.PI * 2);
    const y = FOUNTAIN.y - 38 - Math.sin(k * Math.PI) * 14 + k * 32 + Math.sin(a) * k * 14;
    R(ctx, `rgba(225,248,255,${0.95 - k * 0.5})`, FOUNTAIN.x + Math.cos(a) * k * 28 - 1, y, 2.5, 3.5);
  }

  // fire pit: embers by day, a proper fire by night
  {
    const { x, y } = FIRE;
    const size = 0.45 + 0.55 * n;
    for (const [w, h, c, sp] of [
      [13, 30, "rgba(249,115,22,0.9)", 7],
      [9, 21, "rgba(251,191,36,0.95)", 9],
      [5, 12, "rgba(255,247,214,0.95)", 12],
    ] as const) {
      const f = size * (0.86 + 0.14 * Math.sin(t * sp));
      const lean = Math.sin(t * sp * 0.6) * 3;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - w * f, y - 7);
      ctx.quadraticCurveTo(x - w * f, y - 7 - h * f * 0.6, x + lean, y - 8 - h * f);
      ctx.quadraticCurveTo(x + w * f, y - 7 - h * f * 0.6, x + w * f, y - 7);
      ctx.quadraticCurveTo(x, y - 2, x - w * f, y - 7);
      ctx.fill();
    }
    if (n > 0.02) {
      bloom(ctx, x, y - 14, 74, AMBER, n * (0.3 + 0.07 * Math.sin(t * 8)));
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.5 + i / 5) % 1;
        R(ctx, `rgba(255,190,90,${n * (1 - k)})`, x + Math.sin(i * 5 + t * 2) * 9, y - 24 - k * 46, 2, 2);
      }
    }
  }

  // fairy lights take turns shining brighter
  if (n > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    BULBS.forEach((b, i) => {
      const p = Math.sin(t * 2.4 + i * 1.9);
      if (p <= 0) return;
      ctx.globalAlpha = alpha * n * p * 0.8;
      ctx.drawImage(glowDot(b.c), b.x - 20, b.y - 20);
    });
    ctx.restore();
  }

  // hologram over the logo: faint by day
  {
    const { x, y } = LOGO;
    ctx.save();
    ctx.globalAlpha = alpha * (0.4 + 0.6 * n);
    P(ctx, vgrad(ctx, y - 200, y, "rgba(34,211,238,0)", "rgba(34,211,238,0.3)"), [x - 58, y], [x - 22, y - 200], [x + 22, y - 200], [x + 58, y]);
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.35 + i / 4) % 1;
      const rw = 58 - k * 34;
      ctx.strokeStyle = `rgba(${i % 2 ? "240,171,252" : "125,235,255"},${0.9 * (1 - k)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y - k * 190, rw, rw * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.shadowColor = CY;
    ctx.shadowBlur = 14;
    ctx.fillStyle = "rgba(200,250,255,0.9)";
    ctx.font = `bold 34px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("GP", x, y - 84 - Math.sin(t * 2) * 5);
    ctx.restore();
  }

  // antenna beacon
  {
    const { x, y } = BEACON;
    R(ctx, "#475569", x - 1.5, y - 74, 3, 60);
    L(ctx, "#94a3b8", 2, [x - 11, y - 46], [x + 11, y - 46]);
    L(ctx, "#94a3b8", 2, [x - 7, y - 58], [x + 7, y - 58]);
    const on = Math.floor(t * 1.4) % 2 === 0;
    E(ctx, on ? "#ef4444" : "#7f1d1d", x, y - 76, 3.5, 3.5);
    if (on) E(ctx, "rgba(239,68,68,0.3)", x, y - 76, 9 + n * 5, 9 + n * 5);
  }

  // wind turbines
  const blade = n > 0.5 ? "#aab6d8" : "#ffffff";
  for (const [x, y] of TURBINES) {
    E(ctx, "rgba(24,22,60,0.2)", x + 14, y + 4, 17, 5);
    R(ctx, INK, x - 3, y - 47, 6, 49);
    R(ctx, blade, x - 2, y - 46, 4, 47);
    for (let k = 0; k < 3; k++) {
      const a = t * 2.4 + x + (k * Math.PI * 2) / 3;
      const tip: Pt = [x + Math.cos(a) * 24, y - 47 + Math.sin(a) * 24];
      L(ctx, INK, 5.5, [x, y - 47], tip);
      L(ctx, blade, 3.4, [x, y - 47], tip);
    }
    E(ctx, INK, x, y - 47, 4.5, 4.5);
    E(ctx, "#f59e0b", x, y - 47, 3, 3);
  }
}
