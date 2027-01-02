/**
 * Meeting room dressing (Experience): a framed company wall with the Ethosh
 * and Coditas logos (newest first, NOW badge), wall sconces, a patterned rug
 * and warm pendant light pools. Drawn after the static layer and before
 * furniture, so nothing on the map moves and collisions are untouched.
 */
import { T } from "../world/officeLayout";
import { EXPERIENCE } from "@/portfolio/content";

interface Logo {
  img: HTMLImageElement;
  /** Crop of the logo inside its (mostly white) source image. */
  crop: { x: number; y: number; w: number; h: number };
}

let logos: Logo[] | null = null;

function loadLogos(): Logo[] {
  if (logos) return logos;
  logos = EXPERIENCE.filter((e) => e.logo).map((e) => {
    const img = new Image();
    img.src = e.logo!.src;
    return { img, crop: e.logo!.crop };
  });
  return logos;
}

const ROOM = { x: 34 * T, y: 4 * T, w: 11 * T, h: 10 * T };

/** Floor layer: rug and light pools (call before furniture). */
export function drawMeetingFloor(ctx: CanvasRenderingContext2D, seconds: number) {
  // rug under the round sofa
  const rx = 35.5 * T;
  const ry = 7.6 * T;
  const rw = 8 * T;
  const rh = 5.4 * T;
  ctx.fillStyle = "rgba(42,35,80,0.25)";
  ctx.fillRect(rx + 3, ry + 4, rw, rh);
  ctx.fillStyle = "#2b3a67";
  ctx.fillRect(rx, ry, rw, rh);
  ctx.fillStyle = "#c9a24b";
  ctx.fillRect(rx + 6, ry + 6, rw - 12, rh - 12);
  ctx.fillStyle = "#34477c";
  ctx.fillRect(rx + 10, ry + 10, rw - 20, rh - 20);
  // diamond pattern
  ctx.fillStyle = "#3f5592";
  for (let y = ry + 18; y < ry + rh - 18; y += 16)
    for (let x = rx + 18 + (((y - ry) / 16) % 2) * 8; x < rx + rw - 18; x += 16) ctx.fillRect(x, y, 4, 4);
  // fringe
  ctx.fillStyle = "#e8dcc0";
  for (let x = rx + 2; x < rx + rw - 2; x += 5) {
    ctx.fillRect(x, ry - 3, 2, 3);
    ctx.fillRect(x, ry + rh, 2, 3);
  }

  // warm pendant light pools, breathing very slightly
  const a = 0.13 + Math.sin(seconds * 1.3) * 0.02;
  for (const cx of [37.2 * T, 41.8 * T]) {
    const g = ctx.createRadialGradient(cx, 10 * T, 4, cx, 10 * T, 3 * T);
    g.addColorStop(0, `rgba(255,214,140,${a})`);
    g.addColorStop(1, "rgba(255,214,140,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 3 * T, 7 * T, 6 * T, 6 * T);
  }
  // soft window light along the top of the room
  const wg = ctx.createLinearGradient(0, ROOM.y, 0, ROOM.y + 2 * T);
  wg.addColorStop(0, "rgba(255,255,255,0.12)");
  wg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = wg;
  ctx.fillRect(ROOM.x, ROOM.y, ROOM.w, 2 * T);
}

/** Downscale a logo once, so it is drawn as chunky pixels that match the office art. */
const pixelCache = new Map<HTMLImageElement, HTMLCanvasElement>();
function pixelated(l: Logo, width: number): HTMLCanvasElement | null {
  if (!l.img.complete || !l.img.naturalWidth) return null;
  const hit = pixelCache.get(l.img);
  if (hit) return hit;
  const h = Math.max(4, Math.round((l.crop.h / l.crop.w) * width));
  const c = document.createElement("canvas");
  c.width = width;
  c.height = h;
  const x = c.getContext("2d")!;
  x.imageSmoothingEnabled = true;
  x.drawImage(l.img, l.crop.x, l.crop.y, l.crop.w, l.crop.h, 0, 0, width, h);
  // snap colours: near-white → transparent, everything else fully opaque
  const d = x.getImageData(0, 0, width, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const min = Math.min(d.data[i], d.data[i + 1], d.data[i + 2]);
    d.data[i + 3] = min > 200 ? 0 : 255;
  }
  x.putImageData(d, 0, 0);
  pixelCache.set(l.img, c);
  return c;
}

/** Wall layer: a pixel "career board" with both company badges, a timeline and sconces. */
export function drawMeetingWall(ctx: CanvasRenderingContext2D, seconds: number) {
  const list = loadLogos();
  const jobs = EXPERIENCE.filter((e) => e.logo);
  const fx = 40.55 * T;
  const fy = 1 * T + 2;
  const fw = 4.25 * T;
  const fh = 2 * T + 10;
  const px = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };

  // shadow + stepped walnut frame with pixel corners
  px(fx + 3, fy + 4, fw, fh, "rgba(0,0,0,0.25)");
  px(fx - 1, fy - 1, fw + 2, fh + 2, "#2a2350");
  px(fx, fy, fw, fh, "#6b4226");
  px(fx, fy, fw, 2, "#9a6a40");
  px(fx, fy + fh - 2, fw, 2, "#4a2c18");
  for (const [cx, cy] of [[fx, fy], [fx + fw - 4, fy], [fx, fy + fh - 4], [fx + fw - 4, fy + fh - 4]]) px(cx, cy, 4, 4, "#c9a24b");
  // navy felt board
  const bx = fx + 4;
  const by = fy + 4;
  const bw = fw - 8;
  const bh = fh - 8;
  px(bx, by, bw, bh, "#22305c");
  for (let y = by + 2; y < by + bh; y += 3) for (let x = bx + ((y / 3) % 2) * 2; x < bx + bw; x += 4) px(x, y, 1, 1, "#2a3a6c");

  // header: gold pixel banner with ribbon tails
  px(bx + 14, by + 2, bw - 28, 9, "#c9a24b");
  px(bx + 14, by + 2, bw - 28, 1, "#f2d27a");
  px(bx + 10, by + 4, 4, 7, "#a8822f");
  px(bx + bw - 14, by + 4, 4, 7, "#a8822f");
  ctx.fillStyle = "#2a2350";
  ctx.font = "bold 6px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillText("CAREER JOURNEY", bx + bw / 2, by + 9);

  // timeline rail between the badges
  const cardW = (bw - 18) / 2;
  const cardH = 30;
  const cy = by + 18;
  const railY = cy + cardH + 7;
  for (let x = bx + 8; x < bx + bw - 8; x += 4) px(x, railY, 2, 1, "#8fa3d6");

  // badges: oldest left, newest right (reads like a timeline)
  const ordered = jobs.map((j, i) => ({ j, l: list[i] })).reverse();
  ordered.forEach(({ j, l }, i) => {
    const cx = bx + 6 + i * (cardW + 6);
    // card with pixel drop shadow
    px(cx + 2, cy + 2, cardW, cardH, "#141d3d");
    px(cx, cy, cardW, cardH, "#f6f1e6");
    px(cx, cy, cardW, 1, "#ffffff");
    px(cx, cy + cardH - 2, cardW, 2, "#d9cfb8");
    // pushpin
    px(cx + cardW / 2 - 2, cy - 3, 4, 4, j.current ? "#22c55e" : "#ef4444");
    px(cx + cardW / 2 - 1, cy - 2, 1, 1, "#ffffff");
    // pixel logo
    const art = l ? pixelated(l, Math.round(cardW - 6)) : null;
    if (art) {
      const scale = Math.min((cardW - 8) / art.width, (cardH - 14) / art.height);
      const w = art.width * scale;
      const h = art.height * scale;
      const prev = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(art, cx + (cardW - w) / 2, cy + 4 + (cardH - 14 - h) / 2, w, h);
      ctx.imageSmoothingEnabled = prev;
    }
    // brass tag with dates
    px(cx + 3, cy + cardH - 9, cardW - 6, 6, "#c9a24b");
    ctx.fillStyle = "#3f2f1a";
    ctx.font = "bold 4px ui-sans-serif, system-ui";
    ctx.fillText(j.current ? "JUL 2026 · NOW" : "JAN–MAY 2026", cx + cardW / 2, cy + cardH - 4.6);
    // timeline node; the current role pulses
    const nx = cx + cardW / 2;
    px(nx - 3, railY - 2, 6, 5, "#2a2350");
    const glow = j.current ? (Math.sin(seconds * 4) > 0 ? "#4ade80" : "#16a34a") : "#94a3b8";
    px(nx - 2, railY - 1, 4, 3, glow);
  });
  // arrow on the rail: Coditas → Ethosh
  const ax = bx + bw / 2;
  px(ax - 2, railY - 2, 1, 5, "#ffc531");
  px(ax - 1, railY - 1, 1, 3, "#ffc531");
  px(ax, railY, 1, 1, "#ffc531");
  // twinkling pixel stars on the felt
  for (const [sx, sy, ph] of [[bx + 4, by + 4, 0], [bx + bw - 6, by + 5, 1.7], [bx + bw - 8, by + bh - 4, 3.1]]) {
    if (Math.sin(seconds * 2 + ph) > 0.2) {
      px(sx, sy - 1, 1, 3, "#fde68a");
      px(sx - 1, sy, 3, 1, "#fde68a");
    }
  }
  ctx.textAlign = "left";

  // brass sconces either side, with a flickerless warm glow
  for (const sx of [fx - 7, fx + fw + 3]) {
    const g = ctx.createRadialGradient(sx + 2, fy + 22, 1, sx + 2, fy + 22, 18);
    g.addColorStop(0, `rgba(255,220,150,${0.5 + Math.sin(seconds * 2) * 0.05})`);
    g.addColorStop(1, "rgba(255,220,150,0)");
    ctx.fillStyle = g;
    ctx.fillRect(sx - 16, fy + 4, 36, 36);
    ctx.fillStyle = "#2a2350";
    ctx.fillRect(sx - 1, fy + 17, 6, 11);
    ctx.fillStyle = "#c9a24b";
    ctx.fillRect(sx, fy + 18, 4, 4);
    ctx.fillStyle = "#fff3c4";
    ctx.fillRect(sx, fy + 22, 4, 5);
  }
}
