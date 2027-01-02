/**
 * Procedural pixel-art characters.
 *
 * Every developer is generated from an Appearance (skin, hair style, clothes,
 * accessories) into small frames: 4 directions x poses x animation frames.
 * Shapes are drawn into a pixel buffer, auto-outlined and cached as canvases,
 * so the art stays crisp at any zoom and no external character sheets are used.
 */
import type { Dir, Pose } from "@/animation/types";
import type { Appearance, HairStyle } from "@/data/types";

export const SPRITE_W = 28;
export const SPRITE_H = 44;
/** Anchor inside the frame that maps to the character's world position. */
export const ANCHOR_X = 14;
export const ANCHOR_Y = 40;

type View = "front" | "back" | "side";

// ---------------------------------------------------------------------------
// colour helpers
// ---------------------------------------------------------------------------

function parse(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function toHex([r, g, b]: [number, number, number]) {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}
export function shade(hex: string, amt: number) {
  const [r, g, b] = parse(hex);
  if (amt < 0) return toHex([r * (1 + amt), g * (1 + amt), b * (1 + amt)]);
  return toHex([r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt]);
}
function mix(a: string, b: string, t: number) {
  const A = parse(a);
  const B = parse(b);
  return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}
function u32(hex: string): number {
  const [r, g, b] = parse(hex);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

// ---------------------------------------------------------------------------
// pixel buffer
// ---------------------------------------------------------------------------

class Buf {
  data: Uint32Array;
  constructor(public w: number, public h: number) {
    this.data = new Uint32Array(w * h);
  }
  set(x: number, y: number, c: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = c;
  }
  get(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[y * this.w + x];
  }
  rect(x0: number, y0: number, x1: number, y1: number, c: number) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: number, keep?: (x: number, y: number) => boolean) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!keep || keep(x, y))) this.set(x, y, c);
      }
    }
  }
  outline(c: number) {
    const src = this.data.slice();
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (src[y * this.w + x] !== 0) continue;
        const n =
          (x > 0 && src[y * this.w + x - 1] !== 0) ||
          (x < this.w - 1 && src[y * this.w + x + 1] !== 0) ||
          (y > 0 && src[(y - 1) * this.w + x] !== 0) ||
          (y < this.h - 1 && src[(y + 1) * this.w + x] !== 0);
        if (n) this.data[y * this.w + x] = c;
      }
    }
  }
  flipX(): Buf {
    const out = new Buf(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) out.data[y * this.w + (this.w - 1 - x)] = this.data[y * this.w + x];
    return out;
  }
  toCanvas(): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = this.w;
    canvas.height = this.h;
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(this.w, this.h);
    new Uint32Array(img.data.buffer).set(this.data);
    ctx.putImageData(img, 0, 0);
    return canvas;
  }
}

// ---------------------------------------------------------------------------
// palette
// ---------------------------------------------------------------------------

interface Palette {
  outline: number;
  skin: number;
  skinShade: number;
  hair: number;
  hairShade: number;
  hairHi: number;
  shirt: number;
  shirtShade: number;
  shirtHi: number;
  pants: number;
  pantsShade: number;
  shoes: number;
  eye: number;
  white: number;
  mouth: number;
  blush: number;
  glass: number;
  phones: number;
  phonesShade: number;
  lensRim: number;
  lens: number;
  inner: number;
  stubble: number;
  blazer: boolean;
}

function palette(a: Appearance): Palette {
  return {
    outline: u32("#1d1622"),
    skin: u32(a.skin),
    skinShade: u32(shade(a.skin, -0.13)),
    hair: u32(a.hair),
    hairShade: u32(shade(a.hair, -0.3)),
    hairHi: u32(shade(a.hair, 0.28)),
    shirt: u32(a.shirt),
    shirtShade: u32(shade(a.shirt, -0.22)),
    shirtHi: u32(shade(a.shirt, 0.2)),
    pants: u32(a.pants),
    pantsShade: u32(shade(a.pants, -0.25)),
    shoes: u32(a.shoes),
    eye: u32("#1d1622"),
    white: u32("#ffffff"),
    mouth: u32(shade(a.skin, -0.45)),
    blush: u32(mix(a.skin, "#ff5d7a", 0.38)),
    glass: u32(a.clearGlasses ? "#e6eefb" : "#2a2433"),
    phones: u32(a.headphones ?? "#333333"),
    phonesShade: u32(shade(a.headphones ?? "#333333", -0.3)),
    lensRim: u32("#3a3446"),
    lens: u32("#bfe8ff"),
    inner: u32("#f4f6fb"),
    stubble: u32(mix(a.skin, a.hair, 0.38)),
    blazer: !!a.blazer,
  };
}

// ---------------------------------------------------------------------------
// figure description
// ---------------------------------------------------------------------------

type ArmMode =
  | "down"
  | "up"
  | "gesture"
  | "chin"
  | "thumb"
  | "point"
  | "magnifier"
  | "spread"
  | "typing";
type Expr = "normal" | "blink" | "happy" | "wide" | "talk" | "lookup";

interface Spec {
  view: View;
  oy: number; // whole-body vertical offset
  headOy: number; // extra head offset
  legs: "stand" | "stepA" | "stepB" | "none";
  arms: ArmMode;
  armPhase: number; // small per-frame variation
  expr: Expr;
  /** Three-quarter turn toward the viewer's right (1) for diagonal facing; 0 = straight. */
  turn?: number;
  /** Stride multiplier for side-view legs (running takes bigger steps). */
  stride?: number;
}

const HCX = 13.5;
const HCY = 12.5;
const HRX = 9.5;
const HRY = 9;

function inHead(x: number, y: number, oy: number, grow = 0) {
  const dx = (x + 0.5 - HCX) / (HRX + grow);
  const dy = (y + 0.5 - (HCY + oy)) / (HRY + grow);
  return dx * dx + dy * dy <= 1;
}

function drawHead(b: Buf, p: Palette, s: Spec) {
  const oy = s.oy + s.headOy;
  b.ellipse(HCX, HCY + oy, HRX, HRY, p.skin);
  // jaw shading on the right edge
  for (let y = 4 + oy; y <= 21 + oy; y++) {
    for (let x = 18; x <= 23; x++) {
      if (inHead(x, y, oy) && !inHead(x + 1, y, oy)) b.set(x, y, p.skinShade);
    }
  }
}

function drawHair(b: Buf, p: Palette, s: Spec, style: HairStyle) {
  const oy = s.oy + s.headOy;
  const curly = style === "curly" || style === "curlytop";
  const vol = style === "buzz" ? 0 : style === "formal" ? 0.6 : curly ? (style === "curlytop" ? 1.9 : 1.6) : 0.9;
  const top = (x: number, y: number, limit: number) => inHead(x, y, oy, vol) && y <= limit + oy;

  if (s.view === "front") {
    const line = style === "buzz" ? 8 : style === "formal" ? 9 : 10;
    for (let y = 1 + oy; y <= line + oy; y++) for (let x = 2; x <= 25; x++) if (top(x, y, line)) b.set(x, y, p.hair);
    if (style !== "buzz") {
      // bangs
      if (style === "formal") {
        // neat side-swept fringe, clean tapered sides
        for (let x = 6; x <= 21; x++) b.set(x, 10 + oy, p.hair);
        for (let x = 6; x <= 14; x++) b.set(x, 11 + oy, p.hair);
      } else {
        for (let x = 6; x <= 21; x++) if ((x + 1) % 4 !== 0) b.set(x, 11 + oy, p.hair);
        for (let x = 7; x <= 20; x += 4) b.set(x, 12 + oy, p.hair);
      }
      // side locks
      const sideEnd = style === "formal" ? 12 : style === "bob" || style === "curly" ? 19 : style === "curlytop" ? 13 : style === "long" ? 28 : 14;
      for (let y = 11 + oy; y <= sideEnd + oy; y++) {
        const w = y > 21 + oy ? 3 : 2;
        for (let i = 0; i < w; i++) {
          b.set(4 + i - (y > 13 + oy ? 1 : 0), y, p.hair);
          b.set(23 - i + (y > 13 + oy ? 1 : 0), y, p.hair);
        }
      }
    }
    if (style === "spiky") {
      for (let x = 5; x <= 21; x += 4) {
        b.set(x, 1 + oy, p.hair);
        b.set(x + 1, 1 + oy, p.hair);
        b.set(x + 1, 0 + oy, p.hair);
      }
    }
    if (style === "bun") b.ellipse(HCX, 1.5 + oy, 3.6, 3, p.hair);
    if (curly) {
      for (let x = 4; x <= 23; x += 3) b.ellipse(x + 0.5, 2.5 + oy + (x % 2), 2, 2, p.hair);
      if (style === "curlytop") for (let x = 5; x <= 22; x += 3) b.ellipse(x + 0.5, 0.5 + oy + ((x + 1) % 2), 1.8, 1.8, p.hair);
    }
    if (style === "formal") {
      // side parting and a soft sheen
      for (let y = 2 + oy; y <= 8 + oy; y++) b.set(16 - Math.floor((y - oy) / 3), y, p.hairShade);
      for (let x = 17; x <= 21; x++) b.set(x, 4 + oy, p.hairHi);
    }
    // highlight + shade
    for (let x = 8; x <= 12; x++) b.set(x, 4 + oy, p.hairHi);
    b.set(7, 5 + oy, p.hairHi);
    for (let y = 5 + oy; y <= 10 + oy; y++) b.set(22, y, p.hairShade);
  } else if (s.view === "back") {
    const end = style === "buzz" ? 17 : style === "long" ? 28 : style === "bob" || style === "curly" ? 21 : style === "curlytop" ? 18 : 19;
    for (let y = 0 + oy; y <= end + oy; y++) {
      for (let x = 2; x <= 25; x++) {
        const inside = inHead(x, y, oy, vol) || (y > 16 + oy && (style === "long" || style === "bob") && x >= 4 && x <= 23);
        if (inside) b.set(x, y, y > 14 + oy && (x === 4 || x === 23) ? p.hairShade : p.hair);
      }
    }
    if (style === "spiky") for (let x = 5; x <= 21; x += 4) { b.set(x + 1, 0 + oy, p.hair); b.set(x, 1 + oy, p.hair); }
    if (style === "bun") b.ellipse(HCX, 1.5 + oy, 3.6, 3, p.hairShade);
    if (style === "ponytail") b.rect(12, 18 + oy, 15, 26 + oy, p.hair);
    if (curly) for (let x = 4; x <= 23; x += 3) b.ellipse(x + 0.5, 2.5 + oy + (x % 2), 2, 2, p.hair);
    for (let x = 9; x <= 13; x++) b.set(x, 3 + oy, p.hairHi);
    for (let x = 6; x <= 21; x++) b.set(x, end + oy, p.hairShade);
  } else {
    // side view facing right: hair over the back half and the top
    for (let y = 0 + oy; y <= 20 + oy; y++) {
      for (let x = 2; x <= 25; x++) {
        if (!inHead(x, y, oy, vol)) continue;
        const back = x <= 14 && y <= (style === "buzz" ? 15 : 19) + oy;
        const crown = y <= (style === "buzz" ? 7 : 10) + oy;
        const bang = style !== "buzz" && x >= 15 && x <= 21 && y <= 11 + oy && (x + y) % 3 !== 0;
        if (back || crown || bang) b.set(x, y, p.hair);
      }
    }
    if (style === "long") b.rect(4, 14 + oy, 10, 28 + oy, p.hair);
    if (style === "bob" || style === "curly") b.rect(4, 14 + oy, 11, 21 + oy, p.hair);
    if (style === "ponytail") {
      b.rect(2, 9 + oy, 5, 12 + oy, p.hair);
      b.rect(1, 12 + oy, 4, 21 + oy, p.hair);
    }
    if (style === "bun") b.ellipse(10, 2 + oy, 3.4, 3, p.hair);
    if (style === "spiky") for (let x = 6; x <= 18; x += 4) { b.set(x, 0 + oy, p.hair); b.set(x + 1, 1 + oy, p.hair); }
    if (curly) for (let x = 4; x <= 20; x += 3) b.ellipse(x + 0.5, 2.5 + oy, 2, 2, p.hair);
    for (let x = 10; x <= 15; x++) b.set(x, 3 + oy, p.hairHi);
    // ear
    b.set(12, 14 + oy, p.skin);
    b.set(13, 14 + oy, p.skin);
    b.set(12, 15 + oy, p.skinShade);
    b.set(13, 15 + oy, p.skin);
  }
}

/** Three-quarter views: more hair on the far side, an ear on the near side. */
function drawTurnDetails(b: Buf, p: Palette, s: Spec) {
  if (!s.turn) return;
  const oy = s.oy + s.headOy;
  if (s.view === "front") {
    // the far (left) side of the head turns away: hair covers it
    for (let y = 5 + oy; y <= 15 + oy; y++) for (let x = 3; x <= 7; x++) if (inHead(x, y, oy) && (x < 6 || y < 11 + oy)) b.set(x, y, p.hair);
  } else if (s.view === "back") {
    // the near (right) ear and cheek peek out
    b.set(23, 14 + oy, p.skin);
    b.set(23, 15 + oy, p.skinShade);
    b.set(22, 17 + oy, p.skin);
    for (let y = 5 + oy; y <= 16 + oy; y++) b.set(5, y, p.hairShade);
  }
}

function drawHeadphones(b: Buf, p: Palette, s: Spec) {
  const oy = s.oy + s.headOy;
  if (s.view === "side") {
    for (let x = 9; x <= 16; x++) b.set(x, 2 + oy + (x < 11 || x > 14 ? 1 : 0), p.phonesShade);
    b.rect(10, 12 + oy, 14, 17 + oy, p.phones);
    b.rect(11, 13 + oy, 13, 16 + oy, p.phonesShade);
    return;
  }
  for (let x = 6; x <= 21; x++) {
    const y = x < 9 || x > 18 ? 3 : 2;
    b.set(x, y + oy, p.phonesShade);
  }
  b.rect(3, 12 + oy, 5, 17 + oy, p.phones);
  b.rect(22, 12 + oy, 24, 17 + oy, p.phones);
  b.set(4, 14 + oy, p.phonesShade);
  b.set(23, 14 + oy, p.phonesShade);
}

function drawTorso(b: Buf, p: Palette, s: Spec) {
  const oy = s.oy;
  if (s.view === "side") {
    b.rect(10, 21 + oy, 17, 30 + oy, p.shirt);
    b.set(10, 21 + oy, 0);
    b.set(17, 21 + oy, 0);
    for (let y = 22 + oy; y <= 30 + oy; y++) b.set(10, y, p.shirtShade);
    if (p.blazer) {
      b.set(17, 22 + oy, p.inner);
      b.set(17, 23 + oy, p.inner);
      b.set(16, 22 + oy, p.inner);
      b.set(17, 24 + oy, p.shirtHi);
      for (let y = 25 + oy; y <= 29 + oy; y += 2) b.set(14, y, p.shirtShade);
    }
    if (s.legs !== "none") b.rect(10, 31 + oy, 17, 32 + oy, p.pants);
    return;
  }
  b.rect(8, 21 + oy, 19, 30 + oy, p.shirt);
  b.set(8, 21 + oy, 0);
  b.set(19, 21 + oy, 0);
  if (s.turn) for (let y = 22 + oy; y <= 30 + oy; y++) b.set(8, y, p.shirtShade);
  for (let y = 22 + oy; y <= 30 + oy; y++) b.set(19, y, p.shirtShade);
  for (let x = 8; x <= 19; x++) b.set(x, 30 + oy, p.shirtShade);
  if (s.view === "front") {
    // collar
    b.set(12, 21 + oy, p.shirtHi);
    b.set(15, 21 + oy, p.shirtHi);
    b.set(13, 22 + oy, p.shirtHi);
    b.set(14, 22 + oy, p.shirtHi);
    b.set(10, 23 + oy, p.shirtHi);
    if (p.blazer) {
      // white shirt in a V between the lapels, with a fine check on the jacket
      const v: [number, number, number][] = [
        [21, 11, 16],
        [22, 11, 16],
        [23, 12, 15],
        [24, 12, 15],
        [25, 13, 14],
        [26, 13, 14],
        [27, 13, 14],
      ];
      for (const [y, x0, x1] of v) {
        b.rect(x0, y + oy, x1, y + oy, p.inner);
        b.set(x0 - 1, y + oy, p.shirtHi);
        b.set(x1 + 1, y + oy, p.shirtHi);
      }
      b.set(13, 24 + oy, p.shirtShade);
      b.set(14, 24 + oy, p.shirtShade);
      for (let y = 25 + oy; y <= 29 + oy; y += 2) b.set(13, y + 1, p.shirtShade);
      for (let y = 22 + oy; y <= 29 + oy; y += 3) for (let x = 9; x <= 18; x += 3) if (x < 11 || x > 16 || y > 27 + oy) b.set(x, y, p.shirtShade);
    }
  }
  if (s.legs !== "none") b.rect(9, 31 + oy, 18, 32 + oy, p.pants);
}

function drawLegs(b: Buf, p: Palette, s: Spec) {
  const oy = s.oy;
  if (s.legs === "none") return;
  if (s.view === "side") {
    const k = s.stride ?? 1;
    const off = Math.round((s.legs === "stepA" ? 2 : s.legs === "stepB" ? -2 : 0) * k);
    const legX = [12 + off, 13 - off];
    legX.forEach((x0, i) => {
      b.rect(x0, 33 + oy, x0 + 2, 36 + oy, i === 0 ? p.pants : p.pantsShade);
      b.rect(x0, 37 + oy, x0 + 3, 39 + oy, p.shoes);
    });
    return;
  }
  const big = (s.stride ?? 1) > 1 ? 2 : 1;
  const liftL = s.legs === "stepA" ? big : 0;
  const liftR = s.legs === "stepB" ? big : 0;
  // three-quarter views: the stepping foot moves toward the turn
  const sL = s.turn && s.legs === "stepA" ? 1 : 0;
  const sR = s.turn && s.legs === "stepB" ? 1 : 0;
  b.rect(9 + sL, 33 + oy, 12 + sL, 36 + oy - liftL, p.pants);
  b.rect(15 + sR, 33 + oy, 18 + sR, 36 + oy - liftR, p.pants);
  b.rect(9 + sL, 33 + oy, 9 + sL, 36 + oy - liftL, p.pantsShade);
  b.rect(18 + sR, 33 + oy, 18 + sR, 36 + oy - liftR, p.pantsShade);
  b.rect(8 + sL, 37 + oy - liftL, 12 + sL, 39 + oy - liftL, p.shoes);
  b.rect(15 + sR, 37 + oy - liftR, 19 + sR, 39 + oy - liftR, p.shoes);
}

function arm(b: Buf, p: Palette, x0: number, x1: number, sleeveTop: number, sleeveBot: number, handTop: number, handBot: number) {
  b.rect(x0, sleeveTop, x1, sleeveBot, p.shirt);
  b.rect(x0, handTop, x1, handBot, p.skin);
}

function drawArms(b: Buf, p: Palette, s: Spec) {
  const oy = s.oy;
  const ph = s.armPhase;
  if (s.view === "side") {
    switch (s.arms) {
      case "typing":
        b.rect(14, 23 + oy, 19, 25 + oy, p.shirt);
        b.rect(20, 24 + oy + ph, 21, 25 + oy + ph, p.skin);
        return;
      case "magnifier":
        b.rect(14, 22 + oy, 19, 24 + oy, p.shirt);
        b.rect(20, 22 + oy, 21, 23 + oy, p.skin);
        lens(b, p, 23, 16 + oy + ph);
        return;
      case "thumb":
        b.rect(14, 22 + oy, 18, 24 + oy, p.shirt);
        b.rect(19, 21 + oy, 21, 23 + oy, p.skin);
        b.set(20, 20 + oy, p.skin);
        b.set(20, 19 + oy, p.skin);
        return;
      case "gesture":
      case "point":
        b.rect(14, 21 + oy, 18, 23 + oy, p.shirt);
        b.rect(19, 19 + oy - ph, 21, 21 + oy - ph, p.skin);
        return;
      case "up":
        b.rect(13, 14 + oy, 15, 20 + oy, p.shirt);
        b.rect(13, 11 + oy, 15, 13 + oy, p.skin);
        return;
      case "spread":
        b.rect(15, 21 + oy, 19, 23 + oy, p.shirt);
        b.rect(20, 20 + oy, 21, 22 + oy, p.skin);
        return;
      default: {
        const swing = ph;
        b.rect(13 + swing, 22 + oy, 15 + swing, 26 + oy, p.shirt);
        b.rect(13 + swing * 1.5, 27 + oy, 15 + swing * 1.5, 29 + oy, p.skin);
        for (let y = 22 + oy; y <= 26 + oy; y++) b.set(13 + swing, y, p.shirtShade);
        return;
      }
    }
  }

  const back = s.view === "back";
  // left arm (viewer's left)
  const leftDown = () => arm(b, p, 6, 7, 22 + oy, 25 + oy + (ph > 0 ? 1 : 0), 26 + oy + (ph > 0 ? 1 : 0), 28 + oy + (ph > 0 ? 1 : 0));
  const rightDown = () => arm(b, p, 20, 21, 22 + oy, 25 + oy + (ph < 0 ? 1 : 0), 26 + oy + (ph < 0 ? 1 : 0), 28 + oy + (ph < 0 ? 1 : 0));

  switch (s.arms) {
    case "down":
      leftDown();
      rightDown();
      break;
    case "up": {
      const lift = ph ? 1 : 0;
      arm(b, p, 5, 6, 15 + oy + lift, 21 + oy, 12 + oy + lift, 14 + oy + lift);
      arm(b, p, 21, 22, 15 + oy + (1 - lift), 21 + oy, 12 + oy + (1 - lift), 14 + oy + (1 - lift));
      break;
    }
    case "spread":
      arm(b, p, 5, 6, 21 + oy, 24 + oy, 25 + oy, 26 + oy);
      arm(b, p, 21, 22, 21 + oy, 24 + oy, 25 + oy, 26 + oy);
      break;
    case "gesture":
      leftDown();
      if (back) {
        arm(b, p, 20, 21, 20 + oy, 24 + oy, 18 + oy - ph, 19 + oy - ph);
      } else {
        b.rect(19, 22 + oy, 21, 24 + oy, p.shirt);
        b.rect(17 - ph, 20 + oy, 19 - ph, 22 + oy, p.skin);
      }
      break;
    case "chin":
      leftDown();
      b.rect(19, 22 + oy, 21, 25 + oy, p.shirt);
      b.rect(16, 19 + oy, 18, 21 + oy, p.skin);
      break;
    case "thumb":
      leftDown();
      arm(b, p, 20, 21, 17 + oy, 22 + oy, 14 + oy, 16 + oy);
      b.set(22, 15 + oy, p.skin);
      b.set(21, 12 + oy, p.skin);
      b.set(21, 13 + oy, p.skin);
      break;
    case "point":
      leftDown();
      arm(b, p, 20, 21, 15 + oy, 21 + oy, 11 + oy + ph, 14 + oy + ph);
      break;
    case "magnifier":
      leftDown();
      if (back) {
        arm(b, p, 20, 21, 18 + oy, 22 + oy, 16 + oy, 17 + oy);
        lens(b, p, 22, 12 + oy + ph);
      } else {
        b.rect(19, 21 + oy, 21, 23 + oy, p.shirt);
        b.rect(18, 19 + oy, 20, 20 + oy, p.skin);
        lens(b, p, 22, 15 + oy + ph);
      }
      break;
    case "typing":
      if (back) {
        b.rect(6, 22 + oy, 7, 24 + oy + ph, p.shirt);
        b.rect(20, 22 + oy, 21, 24 + oy - ph, p.shirt);
      } else {
        b.rect(6, 22 + oy, 7, 26 + oy, p.shirt);
        b.rect(20, 22 + oy, 21, 26 + oy, p.shirt);
        b.rect(8, 27 + oy + ph, 11, 28 + oy + ph, p.skin);
        b.rect(16, 27 + oy - ph, 19, 28 + oy - ph, p.skin);
      }
      break;
  }
}

function lens(b: Buf, p: Palette, cx: number, cy: number) {
  b.ellipse(cx + 0.5, cy + 0.5, 3.2, 3.2, p.lensRim);
  b.ellipse(cx + 0.5, cy + 0.5, 2.1, 2.1, p.lens);
  b.set(cx - 1, cy - 1, p.white);
  b.set(cx - 2, cy + 3, p.lensRim);
  b.set(cx - 3, cy + 4, p.lensRim);
}

function drawFace(b: Buf, p: Palette, s: Spec, a: Appearance) {
  if (s.view === "back") return;
  const oy = s.oy + s.headOy;
  if (s.view === "side") {
    const ey = s.expr === "lookup" ? 12 : 13;
    if (s.expr === "blink" || s.expr === "happy") {
      b.set(18, 15 + oy, p.eye);
      b.set(19, 15 + oy, p.eye);
    } else {
      b.rect(18, ey + oy, 19, ey + 2 + oy + (s.expr === "wide" ? 1 : 0), p.eye);
      b.set(18, ey + oy, p.white);
    }
    b.set(19, 17 + oy, p.blush);
    b.set(20, 17 + oy, p.blush);
    if (s.expr === "talk" || s.expr === "wide" || s.expr === "happy") {
      b.set(21, 18 + oy, p.mouth);
      b.set(21, 19 + oy, p.mouth);
    } else b.set(21, 18 + oy, p.mouth);
    if (a.stubble) for (let x = 16; x <= 20; x += 2) b.set(x, 20 + oy, p.stubble);
    if (a.mustache) {
      b.set(19, 17 + oy, p.hair);
      b.set(20, 17 + oy, p.hair);
      b.set(21, 17 + oy, p.hair);
    }
    if (a.glasses) {
      b.rect(17, 12 + oy, 21, 12 + oy, p.glass);
      b.set(17, 13 + oy, p.glass);
      b.set(21, 13 + oy, p.glass);
      b.rect(17, 16 + oy, 21, 16 + oy, p.glass);
      b.rect(14, 13 + oy, 16, 13 + oy, p.glass);
    }
    return;
  }
  // front (shifted toward the turn for three-quarter views)
  const t = s.turn ? 2 : 0;
  const eyeTop = s.expr === "lookup" ? 12 : 13;
  const eyes: [number, number][] = [
    [9 + t, 10 + t],
    [17 + t, 18 + t],
  ];
  for (const [x0, x1] of eyes) {
    if (s.expr === "blink") {
      b.rect(x0, 15 + oy, x1, 15 + oy, p.eye);
    } else if (s.expr === "happy") {
      b.set(x0 - 1, 15 + oy, p.eye);
      b.set(x0, 14 + oy, p.eye);
      b.set(x1, 14 + oy, p.eye);
      b.set(x1 + 1, 15 + oy, p.eye);
    } else if (s.expr === "wide") {
      b.rect(x0 - 1, 12 + oy, x1, 15 + oy, p.eye);
      b.set(x0, 13 + oy, p.white);
      b.set(x0 - 1, 12 + oy, p.white);
    } else {
      b.rect(x0, eyeTop + oy, x1, eyeTop + 2 + oy, p.eye);
      b.set(x0, eyeTop + oy, p.white);
    }
  }
  // blush
  if (!t) {
    b.set(7, 17 + oy, p.blush);
    b.set(8, 17 + oy, p.blush);
  }
  b.set(19 + t, 17 + oy, p.blush);
  b.set(20 + t, 17 + oy, p.blush);
  // mouth
  if (s.expr === "happy") {
    b.rect(12 + t, 18 + oy, 15 + t, 18 + oy, p.mouth);
    b.rect(13 + t, 19 + oy, 14 + t, 19 + oy, p.mouth);
  } else if (s.expr === "talk" || s.expr === "wide") {
    b.rect(13 + t, 18 + oy, 14 + t, 19 + oy, p.mouth);
  } else {
    b.rect(13 + t, 18 + oy, 14 + t, 18 + oy, p.mouth);
  }
  if (a.stubble) for (let x = 9; x <= 19; x += 2) b.set(x + t, 20 + oy, p.stubble);
  if (a.stubble) for (let y = 17; y <= 19; y += 2) {
    b.set(6, y + oy, p.stubble);
    b.set(21 + t, y + oy, p.stubble);
  }
  if (a.mustache) {
    b.rect(11 + t, 17 + oy, 16 + t, 17 + oy, p.hair);
    b.set(10 + t, 18 + oy, p.hair);
    b.set(17 + t, 18 + oy, p.hair);
  }
  if (a.glasses) {
    for (const [x0, x1] of eyes) {
      b.rect(x0 - 2, 12 + oy, x1 + 1, 12 + oy, p.glass);
      b.rect(x0 - 2, 16 + oy, x1 + 1, 16 + oy, p.glass);
      b.set(x0 - 2, 13 + oy, p.glass);
      b.set(x0 - 2, 14 + oy, p.glass);
      b.set(x0 - 2, 15 + oy, p.glass);
      b.set(x1 + 1, 13 + oy, p.glass);
      b.set(x1 + 1, 14 + oy, p.glass);
      b.set(x1 + 1, 15 + oy, p.glass);
    }
    b.rect(12 + t, 13 + oy, 15 + t, 13 + oy, p.glass);
  }
}

// ---------------------------------------------------------------------------
// pose -> spec
// ---------------------------------------------------------------------------

export const POSE_FRAMES: Record<Pose, number> = {
  idle: 2,
  walk: 4,
  run: 4,
  sit: 2,
  type: 2,
  talk: 2,
  cheer: 2,
  alert: 2,
  investigate: 2,
  think: 2,
  approve: 1,
  present: 2,
};

/** Frames per second for each pose's animation. */
export const POSE_FPS: Record<Pose, number> = {
  idle: 1,
  walk: 8,
  run: 13,
  sit: 1,
  type: 6,
  talk: 4,
  cheer: 6,
  alert: 8,
  investigate: 3,
  think: 2,
  approve: 1,
  present: 3,
};

export type Diag = "none" | "dl" | "dr" | "ul" | "ur";

function specFor(pose: Pose, dir: Dir, frame: number, diag: Diag = "none"): { spec: Spec; mirror: boolean } {
  const turning = diag !== "none" && (pose === "walk" || pose === "run" || pose === "idle");
  let mirror = dir === "left";
  let view: View = dir === "up" ? "back" : dir === "down" ? "front" : "side";
  if (turning) {
    view = diag[0] === "d" ? "front" : "back";
    mirror = diag[1] === "l";
  }
  const spec: Spec = { view, oy: 0, headOy: 0, legs: "stand", arms: "down", armPhase: 0, expr: "normal", turn: turning ? 1 : 0 };

  switch (pose) {
    case "idle":
      spec.expr = frame === 1 ? "blink" : "normal";
      break;
    case "walk": {
      const f = frame % 4;
      spec.legs = f === 1 ? "stepA" : f === 3 ? "stepB" : "stand";
      spec.oy = f === 1 || f === 3 ? -1 : 0;
      spec.armPhase = view === "side" ? (f === 1 ? 2 : f === 3 ? -2 : 0) : f === 1 ? 1 : f === 3 ? -1 : 0;
      break;
    }
    case "run": {
      // bigger stride, both feet off the ground in turns, arms pumping
      const f = frame % 4;
      spec.legs = f % 2 === 0 ? "stepA" : "stepB";
      spec.stride = 1.6;
      spec.oy = f === 1 || f === 3 ? -2 : 0;
      spec.headOy = view === "side" ? 1 : 0;
      spec.armPhase = view === "side" ? (f % 2 === 0 ? 3 : -3) : f % 2 === 0 ? 1 : -1;
      spec.expr = "normal";
      break;
    }
    case "sit":
    case "type":
      if (view === "side") view = spec.view = "front";
      spec.oy = 10;
      spec.legs = "none";
      spec.arms = "typing";
      spec.armPhase = pose === "type" ? (frame % 2 ? 1 : 0) : 0;
      spec.headOy = pose === "type" && frame % 2 ? 0 : 0;
      spec.expr = pose === "sit" && frame === 1 ? "blink" : "normal";
      break;
    case "talk":
      spec.expr = frame % 2 ? "normal" : "talk";
      spec.arms = frame % 2 ? "gesture" : "down";
      spec.armPhase = frame % 2;
      break;
    case "cheer":
      if (view !== "front") spec.view = "front";
      spec.arms = "up";
      spec.armPhase = frame % 2;
      spec.expr = "happy";
      spec.legs = frame % 2 ? "stepA" : "stepB";
      break;
    case "alert":
      if (view === "back") spec.view = "front";
      spec.arms = "spread";
      spec.expr = "wide";
      spec.headOy = frame % 2 ? -1 : 0;
      break;
    case "investigate":
      spec.arms = "magnifier";
      spec.armPhase = frame % 2 ? 1 : -1;
      spec.expr = frame % 2 ? "normal" : "lookup";
      break;
    case "think":
      if (view === "back") {
        spec.arms = "down";
      } else {
        spec.view = "front";
        spec.arms = "chin";
        spec.expr = "lookup";
      }
      spec.headOy = frame % 2 ? -1 : 0;
      break;
    case "approve":
      if (view === "back") spec.view = "front";
      spec.arms = "thumb";
      spec.expr = "happy";
      break;
    case "present":
      spec.arms = "point";
      spec.armPhase = frame % 2;
      spec.expr = "talk";
      break;
  }
  return { spec, mirror: mirror && (spec.view === "side" || !!spec.turn) };
}

function renderFigure(a: Appearance, pose: Pose, dir: Dir, frame: number, diag: Diag): HTMLCanvasElement {
  const p = palette(a);
  const { spec, mirror } = specFor(pose, dir, frame, diag);
  const b = new Buf(SPRITE_W, SPRITE_H);

  if (spec.view === "back") {
    drawLegs(b, p, spec);
    drawTorso(b, p, spec);
    drawArms(b, p, spec);
    drawHead(b, p, spec);
    drawHair(b, p, spec, a.hairStyle);
    drawTurnDetails(b, p, spec);
  } else {
    drawLegs(b, p, spec);
    if (spec.view === "front" && a.hairStyle === "long") {
      // long hair falls behind the shoulders
      const oy = spec.oy + spec.headOy;
      b.rect(3, 18 + oy, 6, 28 + oy, p.hairShade);
      b.rect(21, 18 + oy, 24, 28 + oy, p.hairShade);
    }
    drawTorso(b, p, spec);
    drawHead(b, p, spec);
    drawHair(b, p, spec, a.hairStyle);
    drawTurnDetails(b, p, spec);
    drawArms(b, p, spec);
  }
  if (a.headphones) drawHeadphones(b, p, spec);
  b.outline(p.outline);
  drawFace(b, p, spec, a);

  return (mirror ? b.flipX() : b).toCanvas();
}

// ---------------------------------------------------------------------------
// cache
// ---------------------------------------------------------------------------

export class SpriteFactory {
  private cache = new Map<string, HTMLCanvasElement>();

  frame(id: string, a: Appearance, pose: Pose, dir: Dir, frame: number, diag: Diag = "none"): HTMLCanvasElement {
    const n = POSE_FRAMES[pose];
    const f = ((frame % n) + n) % n;
    const key = `${id}|${pose}|${dir}|${f}|${diag}`;
    let c = this.cache.get(key);
    if (!c) {
      c = renderFigure(a, pose, dir, f, diag);
      this.cache.set(key, c);
    }
    return c;
  }
}

/** Head-and-shoulders portrait as a data URL for the dashboard UI. */
export function renderPortrait(a: Appearance, scale = 3): string {
  const src = renderFigure(a, "idle", "down", 0, "none");
  const crop = { x: 2, y: 0, w: 24, h: 31 };
  const canvas = document.createElement("canvas");
  canvas.width = crop.w * scale;
  canvas.height = crop.h * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL();
}
