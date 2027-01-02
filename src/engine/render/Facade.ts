/**
 * The building seen from outside: a white-framed glass startup HQ drawn as a solid, with a
 * four-storey entrance block between two lower wings and decorated roof terraces (Terrace.ts).
 * Day and night versions are pre-rendered once each; a small live pass animates the sign,
 * doors, LED ticker and the terrace.
 */
import { bloom, CYAN, PINK, WARM } from "./lighting";
import { BLOCKS, CAP, CY, DOOR_CX, E, EAST, FONT, INK, L, MAIN, MG, P, PAD, R, rng, SLAB, STORY, vgrad, WEST, X_EAST, X_WEST, type Block, type Ctx, type Pt } from "./buildingKit";
import { drawTerrace, drawTerraceLive } from "./Terrace";
import { WORLD_H, WORLD_W } from "../world/officeLayout";

/** Offset of the facade layer: draw it at (-FACADE_PAD, -FACADE_PAD). */
export const FACADE_PAD = PAD;

/** Entrance storey, and the storey above it that carries the signs. */
const DOOR_STORY = MAIN.s[3];
const SIGN_STORY = MAIN.s[2];

interface Skin {
  night: boolean;
  frame: string;
  frameHi: string;
  frameLo: string;
  outline: string;
  /** Glass from the top storey down: [top, bottom]. */
  glass: [string, string][];
  mullion: string;
  mullionHi: string;
  plinth: string;
  plinthHi: string;
}

const DAY: Skin = {
  night: false,
  frame: "#e9edf5",
  frameHi: "#ffffff",
  frameLo: "#a9b4c9",
  outline: "#39406a",
  glass: [
    ["#d9f3fd", "#86c3ec"],
    ["#bfe5f8", "#69abe0"],
    ["#a5d5f1", "#5595cf"],
    ["#93c7e8", "#4a86c0"],
  ],
  mullion: "#56729f",
  mullionHi: "rgba(255,255,255,0.75)",
  plinth: "#8e99b3",
  plinthHi: "#c3cbdc",
};
const NIGHT: Skin = {
  night: true,
  frame: "#39447a",
  frameHi: "#6474b8",
  frameLo: "#1e2650",
  outline: "#0b1030",
  glass: [
    ["#2b3f86", "#182457"],
    ["#24367a", "#152050"],
    ["#1f2f6e", "#121b47"],
    ["#1b2a64", "#10183f"],
  ],
  mullion: "#0f1638",
  mullionHi: "rgba(140,170,255,0.35)",
  plinth: "#1c2347",
  plinthHi: "#3b4781",
};

// ---------------------------------------------------------------------------
// walls
// ---------------------------------------------------------------------------

/** What can be seen through one pane. Dark shapes against the light behind them. */
function interior(ctx: Ctx, x: number, y: number, w: number, h: number, kind: number, ink: string, r: () => number) {
  const floor = y + h;
  if (kind < 0.2) {
    // someone at a desk
    R(ctx, ink, x + 6, floor - 17, w - 12, 3);
    R(ctx, ink, x + 8, floor - 15, 2, 15);
    R(ctx, ink, x + w - 10, floor - 15, 2, 15);
    R(ctx, ink, x + w * 0.52, floor - 31, 15, 11);
    E(ctx, ink, x + w * 0.3, floor - 32, 5, 5.5);
    R(ctx, ink, x + w * 0.3 - 6, floor - 27, 12, 14);
  } else if (kind < 0.34) {
    // a plant by the window
    R(ctx, ink, x + w * 0.5 - 6, floor - 12, 12, 12);
    for (const [dx, dy, q] of [
      [-7, -22, 8],
      [7, -21, 8],
      [0, -30, 9],
    ])
      E(ctx, ink, x + w * 0.5 + dx, floor + dy, q, q);
  } else if (kind < 0.46) {
    // pendant lamps
    for (const f of [0.3, 0.7]) {
      R(ctx, ink, x + w * f - 0.5, y, 1, 14);
      P(ctx, ink, [x + w * f - 3, y + 13], [x + w * f + 3, y + 13], [x + w * f + 8, y + 21], [x + w * f - 8, y + 21]);
    }
  } else if (kind < 0.58) {
    // book shelves
    for (let row = 0; row < 3; row++) {
      R(ctx, ink, x + 5, floor - 12 - row * 15, w - 10, 2);
      for (let bx = x + 7; bx < x + w - 9; bx += 4) if (r() < 0.72) R(ctx, ink, bx, floor - 21 - row * 15 + r() * 3, 3, 9);
    }
  } else if (kind < 0.68) {
    // two people talking
    for (const f of [0.32, 0.66]) {
      E(ctx, ink, x + w * f, floor - 37, 5, 5.5);
      R(ctx, ink, x + w * f - 6, floor - 31, 12, 31);
    }
  } else if (kind < 0.8) {
    // blinds, partly down
    const drop = 14 + r() * 26;
    for (let yy = y + 2; yy < y + drop; yy += 4) R(ctx, ink, x + 2, yy, w - 4, 1.5);
  }
}

function glassStory(ctx: Ctx, b: Block, i: number, skin: Skin) {
  const { x0, x1 } = b;
  const y = b.s[i];
  const r = rng(b.seed + i * 17);
  const depth = i + (4 - b.stories);
  R(ctx, vgrad(ctx, y, y + STORY, ...skin.glass[depth]), x0, y, x1 - x0, STORY);
  const cols = Math.round((x1 - x0) / 46);
  const pw = (x1 - x0) / cols;

  if (!skin.night) {
    // clouds mirrored in the upper floors, trees in the lower ones
    for (let k = 0; k < (x1 - x0) / 120; k++) {
      const cx = x0 + k * 120 + r() * 90;
      if (depth < 2) {
        const cy = y + 14 + r() * 30;
        E(ctx, "rgba(255,255,255,0.42)", cx, cy, 30 + r() * 16, 6);
        E(ctx, "rgba(255,255,255,0.42)", cx + 14, cy - 5, 16, 6);
      } else {
        E(ctx, "rgba(48,120,92,0.24)", cx, y + STORY - 4, 34 + r() * 20, 18 + r() * 12);
      }
    }
  }
  for (let c = 0; c < cols; c++) {
    const px = x0 + c * pw;
    const kind = r();
    if (skin.night) {
      const roll = r();
      if (roll < 0.66) {
        const [a, z] = roll < 0.42 ? ["#ffe9b4", "#f7a94c"] : roll < 0.52 ? ["#fff6dc", "#f2cd86"] : roll < 0.6 ? ["#bff3ff", "#3fa9d8"] : ["#f6c6ff", "#a154d8"];
        R(ctx, vgrad(ctx, y, y + STORY, a, z), px + 2, y + 1, pw - 4, STORY - 2);
        R(ctx, "rgba(255,255,255,0.55)", px + 6, y + 3, pw - 12, 2);
        interior(ctx, px, y, pw, STORY, kind, "rgba(58,30,44,0.62)", r);
      } else {
        // a dark office: only the night sky in the glass
        R(ctx, vgrad(ctx, y, y + STORY, "rgba(120,150,240,0.22)", "rgba(120,150,240,0)"), px + 2, y + 1, pw - 4, STORY - 2);
        if (roll > 0.9) R(ctx, "rgba(90,220,255,0.75)", px + pw * 0.4, y + STORY - 26, 12, 8);
      }
    } else {
      if (kind < 0.8) interior(ctx, px, y, pw, STORY, kind, "rgba(30,62,118,0.2)", r);
      if (r() < 0.3) R(ctx, "rgba(255,255,255,0.14)", px, y, pw, STORY);
      else if (r() < 0.25) R(ctx, "rgba(20,50,120,0.1)", px, y, pw, STORY);
    }
  }
  // light raking across the glass
  for (let sx = x0 - STORY; sx < x1; sx += 184) {
    const o = r() * 60;
    P(ctx, skin.night ? "rgba(170,195,255,0.07)" : "rgba(255,255,255,0.24)", [sx + o, y + STORY], [sx + o + 34, y + STORY], [sx + o + 34 + STORY * 0.7, y], [sx + o + STORY * 0.7, y]);
    P(ctx, skin.night ? "rgba(170,195,255,0.05)" : "rgba(255,255,255,0.16)", [sx + o + 44, y + STORY], [sx + o + 54, y + STORY], [sx + o + 54 + STORY * 0.7, y], [sx + o + 44 + STORY * 0.7, y]);
  }
  // transom and mullions
  R(ctx, skin.mullion, x0, y + 20, x1 - x0, 1.5);
  for (let c = 0; c <= cols; c++) {
    const px = x0 + c * pw;
    if (c % 4 === 0) {
      // structural column standing proud of the glass
      R(ctx, "rgba(10,18,60,0.24)", px + 6, y, 6, STORY);
      R(ctx, skin.outline, px - 6, y, 12, STORY);
      R(ctx, skin.frame, px - 5, y, 10, STORY);
      R(ctx, skin.frameHi, px - 5, y, 3, STORY);
      R(ctx, skin.frameLo, px + 2.5, y, 2.5, STORY);
    } else {
      R(ctx, skin.mullion, px - 1.5, y, 3, STORY);
      R(ctx, skin.mullionHi, px - 1.5, y, 1, STORY);
    }
  }
  // the ledge above throws a shadow on the glass
  R(ctx, vgrad(ctx, y, y + 11, "rgba(10,18,60,0.4)", "rgba(10,18,60,0)"), x0, y, x1 - x0, 11);
}

/** Floor slab between two storeys. */
function ledge(ctx: Ctx, b: Block, y: number, skin: Skin) {
  const w = b.x1 - b.x0;
  R(ctx, skin.outline, b.x0, y - 1, w, SLAB + 2);
  R(ctx, skin.frame, b.x0, y, w, SLAB);
  R(ctx, skin.frameHi, b.x0, y, w, 3);
  R(ctx, skin.frameLo, b.x0, y + SLAB - 2, w, 2);
  if (skin.night) {
    R(ctx, "#8df0ff", b.x0, y + SLAB - 1, w, 2);
    R(ctx, vgrad(ctx, y + SLAB, y + SLAB + 16, "rgba(80,220,255,0.42)", "rgba(80,220,255,0)"), b.x0, y + SLAB, w, 16);
  }
}

function leaves(ctx: Ctx, x: number, y: number, r: number, skin: Skin, k: number) {
  const g = skin.night
    ? [
        ["#143a38", "#1d5247", "#2c6d58"],
        ["#163f35", "#235a44", "#357553"],
      ]
    : [
        ["#2f7a3f", "#49a352", "#80cc6a"],
        ["#2a6e4a", "#3f9668", "#74c795"],
      ];
  const c = g[k % 2];
  E(ctx, skin.night ? "#0b1030" : "rgba(34,28,66,0.55)", x, y, r + 1.4, r * 0.84 + 1.4);
  E(ctx, c[0], x, y, r, r * 0.84);
  E(ctx, c[1], x - r * 0.14, y - r * 0.18, r * 0.76, r * 0.6);
  E(ctx, c[2], x - r * 0.32, y - r * 0.38, r * 0.36, r * 0.26);
}

/** A projecting balcony with a glass front, plants and a shadow on the floor below. */
function balcony(ctx: Ctx, x: number, w: number, floorY: number, skin: Skin, seed: number) {
  const r = rng(seed);
  P(ctx, "rgba(10,18,60,0.3)", [x + 4, floorY + 9], [x + w + 14, floorY + 9], [x + w + 24, floorY + 30], [x + 14, floorY + 30]);
  const n = Math.round(w / 15);
  for (let i = 0; i < n; i++) {
    leaves(ctx, x + 8 + (i * (w - 16)) / (n - 1), floorY - 16 - r() * 9, 8 + r() * 5, skin, i);
    if (r() < 0.6) R(ctx, ["#f472b6", "#fbbf24", "#fb7185"][Math.floor(r() * 3)], x + 6 + r() * (w - 14), floorY - 30 + r() * 12, 3, 3);
  }
  R(ctx, skin.night ? "rgba(120,170,255,0.24)" : "rgba(214,240,252,0.6)", x, floorY - 21, w, 21);
  for (let k = 0; k <= 4; k++) R(ctx, skin.frameHi, x + (k * (w - 2)) / 4, floorY - 21, 2, 21);
  R(ctx, skin.outline, x - 3, floorY - 25, w + 6, 5);
  R(ctx, skin.frameHi, x - 2, floorY - 24, w + 4, 3);
  R(ctx, skin.outline, x - 6, floorY - 1, w + 12, 12);
  R(ctx, skin.frame, x - 5, floorY, w + 10, 10);
  R(ctx, skin.frameHi, x - 5, floorY, w + 10, 3);
  R(ctx, skin.frameLo, x - 5, floorY + 7, w + 10, 3);
  if (skin.night) {
    R(ctx, "#ffd890", x, floorY + 10, w, 2);
    bloom(ctx, x + w / 2, floorY + 14, w * 0.7, WARM, 0.36, 0.4);
  }
}

/** Creepers spilling over the roof edge. */
function creeper(ctx: Ctx, x: number, w: number, y: number, skin: Skin, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < w / 6; i++) {
    const vx = x + r() * w;
    const len = 12 + r() * 34 * Math.sin(((vx - x) / w) * Math.PI);
    for (let d = 0; d < len; d += 6) leaves(ctx, vx + Math.sin(d + i) * 2, y + d, 5.4 - (d / len) * 2.4, skin, i);
    if (r() < 0.5) R(ctx, skin.night ? "#b8569a" : "#f472b6", vx - 1, y + len * r(), 3, 3);
  }
}

/** The side wall between the roof edge and the ground; `wing` is the lower block hiding its foot. */
function sideWall(ctx: Ctx, b: Block, side: -1 | 1, skin: Skin, wing?: Block) {
  const roof = side < 0 ? b.rx0 : b.rx1;
  const ground = side < 0 ? b.x0 : b.x1;
  const at = (f: number) => roof + (ground - roof) * f;
  const outline: Pt[] = [[roof, 0]];
  if (wing) {
    const rise = b.h - wing.h;
    outline.push([at(rise / b.h), rise], [at(rise / b.h), wing.y0], [ground, wing.yb], [ground, b.yb]);
  } else {
    outline.push([ground, b.h], [ground, b.yb]);
  }
  outline.push([roof, b.y0]);
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of outline) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.clip();
  // the west side catches the light, the east side is in shade
  const lit = side < 0;
  const g = ctx.createLinearGradient(roof, 0, ground, 0);
  const [a, z] = skin.night ? (lit ? ["#4a5aa6", "#2a3672"] : ["#28336c", "#131a40"]) : lit ? ["#d3edfb", "#84bce6"] : ["#7fa6cf", "#4671a5"];
  g.addColorStop(0, a);
  g.addColorStop(1, z);
  R(ctx, g, Math.min(roof, ground), 0, Math.abs(ground - roof), b.yb);
  const floors = Array.from({ length: b.stories + 1 }, (_, i) => Math.min(1, (CAP + i * (STORY + SLAB)) / b.h));
  for (let y = -b.h, k = 0; y < b.y0; y += 38, k++) {
    if (skin.night)
      for (let i = 0; i < b.stories; i++) {
        if ((k * 3 + i * 5) % 4 === 0) continue;
        const [f0, f1] = [floors[i] + 0.03, floors[i + 1] - 0.06];
        P(ctx, (k + i) % 5 ? "rgba(255,200,112,0.85)" : "rgba(120,220,255,0.7)", [at(f0), y + 5 + b.h * f0], [at(f1), y + 5 + b.h * f1], [at(f1), y + 33 + b.h * f1], [at(f0), y + 33 + b.h * f0]);
      }
    L(ctx, skin.night ? "rgba(12,16,50,0.7)" : "rgba(60,84,130,0.45)", 2, [roof, y], [ground, y + b.h]);
  }
  for (const f of floors.slice(1, -1)) L(ctx, skin.night ? "#7be4f7" : skin.frameHi, skin.night ? 1.5 : 2.5, [at(f), 0], [at(f), b.yb]);
  ctx.restore();
  ctx.lineJoin = "round";
  ctx.strokeStyle = skin.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const [x, y] of outline) ctx.lineTo(x, y);
  ctx.stroke();
}

function front(ctx: Ctx, b: Block, skin: Skin) {
  const { x0, x1, y0, yb, s, pl } = b;
  const w = x1 - x0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, yb);
  ctx.lineTo(b.rx0, y0 - 3);
  ctx.lineTo(b.rx1, y0 - 3);
  ctx.lineTo(x1, yb);
  ctx.closePath();
  ctx.clip();
  // the leaning wings are a little wider at the top than on the ground
  const wide: Block = { ...b, x0: Math.min(x0, b.rx0), x1: Math.max(x1, b.rx1) };
  s.forEach((_, i) => glassStory(ctx, wide, i, skin));
  for (let i = 0; i < b.stories - 1; i++) ledge(ctx, wide, s[i] + STORY, skin);
  // roof edge
  R(ctx, skin.outline, wide.x0, y0 - 3, wide.x1 - wide.x0, CAP + 4);
  R(ctx, skin.frame, wide.x0, y0 - 2, wide.x1 - wide.x0, CAP + 2);
  R(ctx, skin.frameHi, wide.x0, y0 - 2, wide.x1 - wide.x0, 4);
  R(ctx, skin.frameLo, wide.x0, y0 + CAP - 3, wide.x1 - wide.x0, 3);
  if (skin.night) {
    R(ctx, "#f3b0ff", wide.x0, y0 + CAP - 1, wide.x1 - wide.x0, 2);
    R(ctx, vgrad(ctx, y0 + CAP, y0 + CAP + 20, "rgba(232,121,249,0.42)", "rgba(232,121,249,0)"), wide.x0, y0 + CAP, wide.x1 - wide.x0, 20);
  }
  // plinth with a hedge in front of it
  R(ctx, skin.outline, x0, pl - 1, w, yb - pl + 1);
  R(ctx, skin.plinth, x0, pl, w, yb - pl);
  R(ctx, skin.plinthHi, x0, pl, w, 3);
  for (let x = x0 + 20; x < x1; x += 40) R(ctx, "rgba(10,18,60,0.22)", x, pl + 3, 1.5, yb - pl);
  if (skin.night) for (let x = x0 + 26; x < x1 - 10; x += 40) R(ctx, "#8df0ff", x, pl + 7, 20, 2);
  ctx.restore();

  const hedge = rng(b.seed + 5);
  for (let x = x0 + 16; x < x1 - 12; x += 15) {
    if (b === MAIN && Math.abs(x - DOOR_CX) < 176) continue;
    leaves(ctx, x, yb - 9 - hedge() * 3, 9 + hedge() * 3, skin, Math.floor(x));
    if (hedge() < 0.45) R(ctx, ["#fbbf24", "#f472b6", "#f8fafc"][Math.floor(hedge() * 3)], x - 4 + hedge() * 8, yb - 17 + hedge() * 7, 3, 3);
  }
  // corner posts
  if (b.rx0 > x0) {
    L(ctx, skin.outline, 7, [x0 + 2, yb], [b.rx0 + 2, y0]);
    L(ctx, skin.frameHi, 4, [x0 + 2, yb], [b.rx0 + 2, y0]);
  }
  if (b.rx1 < x1) {
    L(ctx, skin.outline, 7, [x1 - 2, yb], [b.rx1 - 2, y0]);
    L(ctx, skin.frame, 4, [x1 - 2, yb], [b.rx1 - 2, y0]);
  }
}

// ---------------------------------------------------------------------------
// entrance and signs
// ---------------------------------------------------------------------------

function entrance(ctx: Ctx, skin: Skin) {
  const doorTop = DOOR_STORY;
  const bottom = MAIN.yb;
  const ex = DOOR_CX;
  // portal and the lobby behind the glass
  R(ctx, skin.outline, ex - 114, doorTop - 4, 228, bottom - doorTop + 4);
  R(ctx, skin.frame, ex - 112, doorTop - 2, 224, bottom - doorTop + 2);
  R(ctx, skin.frameHi, ex - 112, doorTop - 2, 5, bottom - doorTop + 2);
  R(ctx, skin.frameLo, ex + 107, doorTop - 2, 5, bottom - doorTop + 2);
  R(ctx, skin.outline, ex - 102, doorTop, 204, bottom - doorTop);
  R(ctx, skin.night ? vgrad(ctx, doorTop, bottom, "#fff1c9", "#ffc870") : vgrad(ctx, doorTop, bottom, "#eefaff", "#bfe3f3"), ex - 98, doorTop + 2, 196, bottom - doorTop - 2);
  for (const dx of [-60, 0, 60]) {
    R(ctx, INK, ex + dx, doorTop + 2, 1, 12);
    E(ctx, "rgba(255,196,90,0.55)", ex + dx, doorTop + 17, 14, 8);
    E(ctx, "#fff8e2", ex + dx, doorTop + 16, 7, 5);
  }
  // reception desk, plant, sofa
  R(ctx, INK, ex - 33, bottom - 34, 66, 21);
  R(ctx, "#a8703f", ex - 31, bottom - 32, 62, 18);
  R(ctx, "#f6ead6", ex - 33, bottom - 35, 66, 4);
  R(ctx, "#8a5a36", ex - 84, bottom - 22, 12, 12);
  E(ctx, "#2f7d3e", ex - 78, bottom - 32, 11, 12);
  E(ctx, "#56a84f", ex - 81, bottom - 37, 7, 7);
  R(ctx, "#5b46c9", ex + 58, bottom - 30, 34, 12);
  R(ctx, "#7c68e8", ex + 56, bottom - 20, 38, 9);
  R(ctx, "rgba(40,30,70,0.2)", ex - 98, bottom - 10, 196, 10);
  for (const sx of [ex - 98, ex + 58]) {
    const g = ctx.createLinearGradient(sx, doorTop, sx + 40, bottom);
    g.addColorStop(0, skin.night ? "rgba(255,224,160,0.35)" : "rgba(196,236,252,0.6)");
    g.addColorStop(1, skin.night ? "rgba(180,110,60,0.3)" : "rgba(90,150,215,0.42)");
    R(ctx, g, sx, doorTop + 2, 40, bottom - doorTop - 2);
    R(ctx, "rgba(255,255,255,0.4)", sx + 6, doorTop + 6, 4, bottom - doorTop - 14);
  }
  for (const px of [ex - 59, ex + 53]) {
    R(ctx, skin.outline, px, doorTop, 6, bottom - doorTop);
    R(ctx, skin.frameHi, px + 1, doorTop, 3, bottom - doorTop);
  }
  // timber canopy
  P(ctx, "rgba(10,18,60,0.34)", [ex - 126, doorTop + 6], [ex + 138, doorTop + 6], [ex + 124, doorTop + 24], [ex - 112, doorTop + 24]);
  R(ctx, skin.outline, ex - 138, doorTop - 17, 276, 24);
  R(ctx, skin.night ? "#7a4e33" : "#d49a68", ex - 136, doorTop - 15, 272, 7);
  R(ctx, skin.night ? "#54331f" : "#a06a40", ex - 136, doorTop - 8, 272, 13);
  for (let x = ex - 126; x < ex + 130; x += 14) R(ctx, "rgba(50,26,10,0.35)", x, doorTop - 8, 1.5, 13);
  R(ctx, skin.night ? "#ffe2a0" : CY, ex - 130, doorTop + 4, 260, 2);

  // sign board
  const sy = SIGN_STORY + STORY - 14;
  const sx = ex - 178;
  R(ctx, "rgba(10,18,60,0.35)", sx + 5, sy - 22, 356, 42);
  R(ctx, "#0a1130", sx, sy - 28, 356, 42);
  ctx.strokeStyle = CY;
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 1, sy - 27, 354, 40);
  R(ctx, MG, sx + 8, sy + 8, 340, 2);
  R(ctx, INK, sx + 8, sy - 22, 26, 26);
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 9, sy - 21, 24, 24);
  ctx.fillStyle = "#f59e0b";
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("GP", sx + 21, sy - 4);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(154,235,255,0.55)";
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText("GAJANAN.DEV", sx + 44, sy - 4);
  ctx.fillStyle = "rgba(240,160,252,0.95)";
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillText("FULL-STACK · AI · PUNE", sx + 208, sy - 6);
  if (skin.night) bloom(ctx, ex, sy - 6, 230, CYAN, 0.24, 0.3);

  // planters beside the door
  for (const px of [ex - 166, ex + 126]) {
    P(ctx, "rgba(10,18,60,0.28)", [px + 40, bottom - 20], [px + 54, bottom - 8], [px + 54, bottom + 8], [px + 6, bottom + 8], [px, bottom]);
    R(ctx, skin.outline, px - 1, bottom - 25, 42, 28);
    R(ctx, skin.night ? "#7a4a3a" : "#c4714a", px, bottom - 24, 40, 26);
    R(ctx, skin.night ? "#a56a50" : "#e39a72", px, bottom - 24, 40, 5);
    leaves(ctx, px + 10, bottom - 32, 12, skin, 0);
    leaves(ctx, px + 30, bottom - 32, 12, skin, 1);
    leaves(ctx, px + 20, bottom - 42, 14, skin, 0);
    for (const [fx, fy, c] of [
      [8, 36, "#f472b6"],
      [22, 48, "#fbbf24"],
      [31, 34, "#f472b6"],
      [15, 30, "#f8fafc"],
    ] as const)
      R(ctx, c, px + fx, bottom - fy, 4, 4);
  }
  R(ctx, "#dfe4ee", ex - 102, bottom, 204, 4);
  R(ctx, "#a9b4c9", ex - 102, bottom + 4, 204, 2);
  if (skin.night) bloom(ctx, ex, bottom - 34, 170, WARM, 0.22, 0.6);
}

function board(ctx: Ctx, x: number, y: number, w: number, h: number) {
  R(ctx, "rgba(10,18,60,0.35)", x + 4, y + 5, w, h);
  R(ctx, "#0a1130", x, y, w, h);
  ctx.strokeStyle = CY;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
}

function banners(ctx: Ctx, skin: Skin) {
  // west wing: the motto
  {
    const y = WEST.s[1] + 10;
    board(ctx, X_WEST / 2 - 208, y, 416, 52);
    ctx.textAlign = "center";
    ctx.shadowColor = MG;
    ctx.shadowBlur = skin.night ? 14 : 6;
    ctx.fillStyle = "#fde7ff";
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText("BUILD · SHIP · REPEAT", X_WEST / 2, y + 27);
    ctx.shadowColor = CY;
    ctx.fillStyle = "rgba(190,245,255,0.95)";
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillText("PRODUCT LAB  //  PANTRY  //  MEETING ROOMS", X_WEST / 2, y + 43);
    ctx.shadowBlur = 0;
    ctx.textAlign = "left";
    if (skin.night) bloom(ctx, X_WEST / 2, y + 26, 260, PINK, 0.24, 0.34);
  }
  // frames for the scrolling panels beside the main sign
  for (const [px, title] of [
    [X_WEST + 30, "STACK"],
    [X_EAST - 210, "AI LAB"],
  ] as const) {
    board(ctx, px, SIGN_STORY + 24, 180, 44);
    ctx.fillStyle = MG;
    ctx.font = `bold 8px ${FONT}`;
    ctx.fillText(title, px + 5, SIGN_STORY + 34);
  }
  // east wing: LED ticker
  {
    const px = X_EAST + 64;
    board(ctx, px - 4, EAST.s[2] + 10, 320, 46);
    ctx.fillStyle = MG;
    ctx.font = `bold 9px ${FONT}`;
    ctx.fillText("SEMINAR HALL", px + 4, EAST.s[2] + 22);
  }
}

// ---------------------------------------------------------------------------
// build
// ---------------------------------------------------------------------------

function groundShadow(ctx: Ctx, night: boolean) {
  const c = night ? "rgba(4,6,28,0.4)" : "rgba(24,22,60,0.3)";
  const [sx, sy] = [58, 34];
  // everything the blocks cover, slid to the lower right
  for (const b of BLOCKS) P(ctx, c, [b.x1, b.h], [b.x1 + sx, b.h + sy], [b.x1 + sx, b.yb + sy], [b.x0 + sx * 0.6, b.yb + sy], [b.x0, b.yb]);
}

export function buildFacadeLayer(night: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = WORLD_W + 2 * PAD;
  c.height = WORLD_H + 2 * PAD;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(PAD, PAD);
  const skin = night ? NIGHT : DAY;

  groundShadow(ctx, night);
  // the wings first, then the taller main block over them
  for (const b of BLOCKS) {
    if (b !== EAST) sideWall(ctx, b, -1, skin, b === MAIN ? WEST : undefined);
    if (b !== WEST) sideWall(ctx, b, 1, skin, b === MAIN ? EAST : undefined);
    drawTerrace(ctx, b, night);
    front(ctx, b, skin);
    if (b === EAST) {
      // the main block stands in front: its corner darkens the wing next to it
      const g = ctx.createLinearGradient(X_EAST, 0, X_EAST + 90, 0);
      g.addColorStop(0, "rgba(10,14,50,0.42)");
      g.addColorStop(1, "rgba(10,14,50,0)");
      P(ctx, g, [EAST.rx0, EAST.y0], [X_EAST + 90, EAST.y0], [X_EAST + 90, EAST.yb], [X_EAST, EAST.yb]);
    }
  }
  const pitch = 46;
  balcony(ctx, 46, pitch * 3, WEST.s[0] + STORY, skin, 1);
  balcony(ctx, 484, pitch * 3, WEST.s[0] + STORY, skin, 2);
  balcony(ctx, X_WEST + 60, pitch * 3, MAIN.s[0] + STORY, skin, 3);
  balcony(ctx, X_EAST - 198, pitch * 3, MAIN.s[0] + STORY, skin, 4);
  balcony(ctx, DOOR_CX - 92, pitch * 4, MAIN.s[1] + STORY - 14, skin, 5);
  balcony(ctx, X_EAST + 150, pitch * 4, EAST.s[0] + STORY, skin, 6);
  creeper(ctx, 236, 130, WEST.y0 + 4, skin, 11);
  creeper(ctx, X_WEST + 250, 90, MAIN.y0 + 4, skin, 12);
  creeper(ctx, X_EAST - 330, 90, MAIN.y0 + 4, skin, 13);
  creeper(ctx, X_EAST + 26, 100, EAST.y0 + 4, skin, 14);
  creeper(ctx, WORLD_W - 110, 74, EAST.y0 + 4, skin, 15);
  entrance(ctx, skin);
  banners(ctx, skin);
  return c;
}

// ---------------------------------------------------------------------------
// live pass
// ---------------------------------------------------------------------------

let doorOpen = 0;
let doorTarget = 0;
let lastT = 0;

/** 0 = closed, 1 = open: the sliding doors follow whoever is walking up to them. */
export function setFacadeDoorTarget(v: number) {
  doorTarget = v;
}

// ---- a little web-slinger crawling over the main facade
interface Way {
  x: number;
  y: number;
  pause: number;
}
function spiderRoute(): Way[] {
  const s = MAIN.s;
  const Lx = X_WEST + 64;
  const Rr = X_EAST - 64;
  const top = s[0] + 20;
  const mid = s[1] + 14;
  const low = s[3] + 22;
  return [
    { x: Lx, y: top, pause: 1.2 },
    { x: Rr, y: top, pause: 1.6 },
    { x: Rr, y: mid, pause: 1 },
    { x: Lx + 40, y: mid, pause: 1 },
    { x: Lx + 40, y: low, pause: 1.2 },
    { x: DOOR_CX - 150, y: low, pause: 2.4 },
    { x: Lx + 40, y: low, pause: 0.4 },
    { x: Lx, y: top, pause: 0 },
  ];
}
const SPIDER_SPEED = 46;
let route: Way[] | null = null;
let routeCycle = 0;

function spiderAt(t: number) {
  if (!route) {
    route = spiderRoute();
    routeCycle = 0;
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[i];
      const b = route[i + 1];
      routeCycle += a.pause + Math.hypot(b.x - a.x, b.y - a.y) / SPIDER_SPEED;
    }
  }
  let u = t % routeCycle;
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    if (u < a.pause) return { x: a.x, y: a.y, hx: 0, hy: 0, moving: false };
    u -= a.pause;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const dur = d / SPIDER_SPEED;
    if (u < dur) {
      const k = u / dur;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, hx: (b.x - a.x) / d, hy: (b.y - a.y) / d, moving: true };
    }
    u -= dur;
  }
  const last = route[0];
  return { x: last.x, y: last.y, hx: 0, hy: 0, moving: false };
}

let lastAng = 0;

function drawSpider(ctx: Ctx, t: number) {
  const p = spiderAt(t);
  const capY = MAIN.y0 + CAP;
  // head leads the way; when still, he turns to face the street
  let target = p.moving ? Math.atan2(p.hx, -p.hy) : 0;
  let d = target - lastAng;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  lastAng += d * 0.12;
  const ang = lastAng;
  const ph = t * 9;
  // web strand when climbing or descending
  if (p.moving && Math.abs(p.hy) > Math.abs(p.hx)) {
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x, capY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  E(ctx, "rgba(0,0,40,0.28)", 4, 6, 12, 14);
  ctx.rotate(ang);
  ctx.scale(1.25, 1.25);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const sw = p.moving ? Math.sin(ph) : Math.sin(t * 2) * 0.3;
  const limb = (sx: number, sy: number, ex: number, ey: number, hx: number, hy: number, color: string) => {
    for (const [w, c] of [
      [5.2, INK],
      [3, color],
    ] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    }
  };
  // legs (blue boots), arms (red)
  limb(-3, 6, -10, 8 + sw * 2, -12, 16 + sw * 3, "#2747b8");
  limb(3, 6, 10, 8 - sw * 2, 12, 16 - sw * 3, "#2747b8");
  limb(-5, -4, -11, -5 - sw * 2, -14, -13 - sw * 4, "#d62839");
  limb(5, -4, 11, -5 + sw * 2, 14, -13 + sw * 4, "#d62839");
  // torso
  E(ctx, INK, 0, 0, 7.2, 9.2);
  E(ctx, "#d62839", 0, -1, 6, 8);
  E(ctx, "#2747b8", 0, 4.5, 5, 4.5);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 1);
  ctx.moveTo(-2.5, -2.5);
  ctx.lineTo(2.5, -0.5);
  ctx.moveTo(2.5, -2.5);
  ctx.lineTo(-2.5, -0.5);
  ctx.stroke();
  // head
  E(ctx, INK, 0, -11.5, 6.4, 6.4);
  E(ctx, "#d62839", 0, -11.5, 5.4, 5.4);
  ctx.strokeStyle = "rgba(60,0,10,0.7)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(0, -6);
  ctx.moveTo(-4, -14);
  ctx.lineTo(4, -14);
  ctx.moveTo(-5, -11);
  ctx.lineTo(5, -11);
  ctx.stroke();
  for (const sg of [-1, 1]) {
    ctx.fillStyle = "#0b0b14";
    ctx.beginPath();
    ctx.moveTo(sg * 0.8, -11.5);
    ctx.lineTo(sg * 4.6, -13.4);
    ctx.lineTo(sg * 4.2, -10.2);
    ctx.lineTo(sg * 1.2, -9.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(sg * 1.5, -11.2);
    ctx.lineTo(sg * 3.9, -12.5);
    ctx.lineTo(sg * 3.6, -10.7);
    ctx.lineTo(sg * 1.7, -10.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.lineCap = "butt";
}

function chaser(ctx: Ctx, x0: number, x1: number, y: number, t: number, speed: number, color: string, dir: 1 | -1) {
  const w = x1 - x0;
  for (let k = 0; k < 3; k++) {
    const pos = (((t * speed + (k * w) / 3) % w) + w) % w;
    for (let i = 0; i < 7; i++) {
      const px = dir > 0 ? x0 + pos - i * 5 : x1 - pos + i * 5;
      if (px < x0 || px > x1) continue;
      ctx.fillStyle = `rgba(${color},${0.95 - i * 0.13})`;
      ctx.fillRect(Math.round(px), y, 5, 2);
    }
  }
}

function holoText(ctx: Ctx, px: number, py: number, msg: string, t: number, color: string) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(px + 3, py + 12, 174, 30);
  ctx.clip();
  ctx.font = `bold 15px ${FONT}`;
  const w = ctx.measureText(msg).width;
  const off = (t * 32) % w;
  ctx.fillStyle = color;
  ctx.fillText(msg, px + 5 - off, py + 33);
  ctx.fillText(msg, px + 5 - off + w, py + 33);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  for (let y = py + 12; y < py + 42; y += 3) ctx.fillRect(px + 3, y, 174, 1);
  ctx.restore();
}

/** `alpha` fades the whole pass as you step inside; `n` is how far night has fallen (0..1). */
export function drawFacadeLive(ctx: Ctx, t: number, alpha: number, n: number) {
  const dt = Math.min(0.1, Math.max(0, t - lastT));
  lastT = t;
  doorOpen += (doorTarget - doorOpen) * Math.min(1, dt * 6);
  ctx.save();
  ctx.globalAlpha = alpha;

  // sliding glass doors
  {
    const doorTop = DOOR_STORY;
    const bottom = MAIN.yb;
    const ex = DOOR_CX;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ex - 53, doorTop + 6, 106, bottom - doorTop - 6);
    ctx.clip();
    for (const side of [-1, 1]) {
      const x = side < 0 ? ex - 54 - doorOpen * 48 : ex + doorOpen * 48;
      const g = ctx.createLinearGradient(x, doorTop, x + 54, bottom);
      g.addColorStop(0, n > 0.5 ? "rgba(255,232,180,0.34)" : "rgba(190,238,255,0.5)");
      g.addColorStop(1, n > 0.5 ? "rgba(170,120,80,0.34)" : "rgba(80,140,215,0.46)");
      ctx.fillStyle = g;
      ctx.fillRect(x, doorTop + 2, 54, bottom - doorTop - 2);
      ctx.strokeStyle = n > 0.5 ? "rgba(20,26,66,0.95)" : "rgba(57,64,106,0.9)";
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1.5, doorTop + 3.5, 51, bottom - doorTop - 5);
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillRect(x + 9, doorTop + 14, 4, bottom - doorTop - 34);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(side < 0 ? x + 44 : x + 7, bottom - 52, 3, 22);
    }
    ctx.restore();
  }

  // neon sign
  {
    const sy = SIGN_STORY + STORY - 14;
    const sx = DOOR_CX - 178;
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.2) + (Math.sin(t * 17) > 0.97 ? -0.3 : 0);
    ctx.shadowColor = CY;
    ctx.shadowBlur = 8 + pulse * 12;
    ctx.fillStyle = `rgba(190,245,255,${0.55 + pulse * 0.45})`;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText("GAJANAN.DEV", sx + 44, sy - 4);
    ctx.shadowColor = "#f59e0b";
    ctx.shadowBlur = 6 + pulse * 6;
    ctx.fillStyle = `rgba(251,191,36,${0.6 + pulse * 0.4})`;
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("GP", sx + 21, sy - 4);
    ctx.textAlign = "left";
    ctx.shadowBlur = 0;
    // scrolling panels beside the entrance
    holoText(ctx, X_WEST + 30, SIGN_STORY + 24, "  React · TypeScript · FastAPI · AWS · Next.js · Postgres  ", t, "#7dd3fc");
    holoText(ctx, X_EAST - 210, SIGN_STORY + 24, "  LLMs · RAG · AI agents · Evals · Scrapify · BeachRecs  ", t + 3, "#f0abfc");
  }

  // lights racing along the ledges after dark
  if (n > 0.02) {
    ctx.globalAlpha = alpha * n;
    for (const b of BLOCKS) {
      const inset = 24;
      chaser(ctx, b.rx0 + 4, b.rx1 - 4, b.y0 + CAP - 1, t, 90, "255,214,255", -1);
      for (let i = 0; i < 2; i++) chaser(ctx, b.x0 + inset, b.x1 - inset, b.s[i] + STORY + SLAB - 1, t + i * 2.3, 110, "214,250,255", i ? -1 : 1);
    }
    ctx.globalAlpha = alpha;
  }

  // east wing LED ticker
  {
    const y = EAST.s[2];
    const px = X_EAST + 64;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px - 1, y + 24, 314, 28);
    ctx.clip();
    const msg = "  ▶ NOW: 100x Resume   ·   NEXT: BeachRecs   ·   Scrapify live demo   ·   Open to opportunities   ·   ";
    ctx.fillStyle = "#34d399";
    ctx.font = `bold 15px ${FONT}`;
    const w = ctx.measureText(msg).width;
    const off = (t * 38) % w;
    ctx.fillText(msg, px - off, y + 44);
    ctx.fillText(msg, px - off + w, y + 44);
    ctx.restore();
  }

  drawTerraceLive(ctx, t, n);
  drawSpider(ctx, t);
  ctx.restore();
}
