/**
 * Seminar Hall (east of the gallery): a bright conference hall where project
 * demos run like talks: pull-down projector screen, speaker's lectern, rows of
 * conference chairs with an attentive audience, and a foyer with a "Today's
 * Session" board, agenda cards and a registration + tea desk.
 * Drawn in code, layered like Showcase.ts so collisions stay in officeLayout.
 */
import { DEMOS } from "@/portfolio/content";
import { T } from "@/engine/world/officeLayout";
import { drawClock } from "./props";
import { currentDemoIndex, demoFrame, SLOT_SECONDS } from "./demoVideo";

const r = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const X0 = 60 * T;
const W = 13 * T;
const SEAT_ROWS = [7, 9, 13, 15, 17, 19, 21, 23];
const SEAT_BLOCKS = [61, 68];
const HAIR = ["#1c1917", "#3b2416", "#6b4423", "#0f172a", "#7c2d12", "#d6d3d1", "#92400e", "#171717"];
const SHIRT = ["#38bdf8", "#f472b6", "#a3e635", "#fb923c", "#a78bfa", "#facc15", "#f87171", "#2dd4bf"];
const NAVY = "#1e3a5f";
/** The hall is authored at cols 60-72; it now sits at cols 46-58. */
const DX = -14 * T;

// ---------------------------------------------------------------------------
// floor layer
// ---------------------------------------------------------------------------

export function drawAuditoriumFloor(ctx: CanvasRenderingContext2D, seconds: number) {
  ctx.save();
  ctx.translate(DX, 0);
  paintFloor(ctx, seconds);
  ctx.restore();
}

function paintFloor(ctx: CanvasRenderingContext2D, seconds: number) {
  const accent = DEMOS[currentDemoIndex(seconds)]?.color ?? "#38bdf8";

  // hall: grey-blue conference carpet tiles (rows 4-25)
  for (let ty = 4; ty < 26; ty++) for (let tx = 60; tx < 73; tx++) r(ctx, tx * T, ty * T, T, T, (tx + ty) % 2 ? "#a9b7c9" : "#9fafc3");
  for (let ty = 4; ty < 26; ty++) r(ctx, X0, ty * T, W, 1, "rgba(255,255,255,0.12)");

  // stage (rows 4-5): light oak with navy trim
  r(ctx, X0, 4 * T, W, 2 * T, "#c9a26b");
  for (let x = X0; x < X0 + W; x += 32) r(ctx, x, 4 * T, 1, 2 * T, "rgba(0,0,0,0.12)");
  for (let y = 4 * T; y < 6 * T; y += 16) r(ctx, X0, y, W, 1, "rgba(0,0,0,0.08)");
  r(ctx, X0, 6 * T - 6, W, 6, NAVY);
  r(ctx, X0, 6 * T - 7, W, 1, "#8fb4e8");
  // soft light from the screen
  const g = ctx.createRadialGradient(66.5 * T, 4.4 * T, 8, 66.5 * T, 6 * T, 200);
  g.addColorStop(0, hexA(accent, 0.22 + 0.03 * Math.sin(seconds * 2)));
  g.addColorStop(1, hexA(accent, 0));
  ctx.fillStyle = g;
  ctx.fillRect(X0, 4 * T, W, 12 * T);

  // gently raked rows: a shadow line under each chair row
  for (const ty of SEAT_ROWS) {
    r(ctx, X0, (ty + 1) * T, 5 * T, 5, "rgba(20,40,70,0.22)");
    r(ctx, 67 * T, (ty + 1) * T, 6 * T, 5, "rgba(20,40,70,0.22)");
  }
  // central aisle: blue carpet with white edge lines and row markers
  const ax = 65.15 * T;
  const aw = 2.7 * T;
  r(ctx, ax, 6 * T, aw, 20 * T, "#3f5f8f");
  r(ctx, ax, 6 * T, 2, 20 * T, "#e5edf8");
  r(ctx, ax + aw - 2, 6 * T, 2, 20 * T, "#e5edf8");
  for (let i = 0; i < SEAT_ROWS.length; i++) {
    const y = SEAT_ROWS[i] * T + 10;
    r(ctx, ax + 6, y, 10, 8, "#e5edf8");
    ctx.fillStyle = NAVY;
    ctx.font = "bold 6px ui-sans-serif, system-ui";
    ctx.fillText(String(i + 1), ax + 9, y + 7);
  }
  // cross aisle (rows 11-12) toward the showcase doors
  r(ctx, X0, 11 * T + 4, 5 * T, 2 * T - 8, "#8999b0");
  r(ctx, 67 * T, 11 * T + 4, 6 * T, 2 * T - 8, "#8999b0");

  // foyer: pale tile, navy runner from the doors
  for (let ty = 29; ty < 34; ty++) for (let tx = 60; tx < 73; tx++) r(ctx, tx * T, ty * T, T, T, (tx + ty) % 2 ? "#e8edf3" : "#dde4ec");
  r(ctx, 66 * T - 4, 29 * T, 2 * T + 8, 5 * T, "#2d4a7a");
  r(ctx, 66 * T - 4, 29 * T, 2, 5 * T, "#9bbbe8");
  r(ctx, 68 * T + 2, 29 * T, 2, 5 * T, "#9bbbe8");
  // welcome mat where the reception door opens
  r(ctx, 60 * T, 31 * T + 4, 2 * T, 2 * T - 8, "#2d4a7a");
}

// ---------------------------------------------------------------------------
// wall layer: projector screen, banner, session board, agenda cards
// ---------------------------------------------------------------------------

export function drawAuditoriumWall(ctx: CanvasRenderingContext2D, seconds: number) {
  ctx.save();
  ctx.translate(DX, 0);
  paintWall(ctx, seconds);
  ctx.restore();
}

function paintWall(ctx: CanvasRenderingContext2D, seconds: number) {
  const idx = currentDemoIndex(seconds);
  const demo = DEMOS[idx];

  // backdrop: navy panel wall behind the stage with a header band
  r(ctx, X0, 32, W, 96, "#274a78");
  for (let x = X0 + 16; x < X0 + W; x += 32) r(ctx, x, 32, 1, 96, "rgba(255,255,255,0.07)");
  r(ctx, X0, 32, W, 12, NAVY);
  r(ctx, X0, 42, W, 2, "#8fb4e8");
  ctx.textAlign = "center";
  ctx.fillStyle = "#e5edf8";
  ctx.font = "bold 8px ui-sans-serif, system-ui";
  ctx.fillText("SEMINAR HALL  ·  TECH TALKS", 66.5 * T, 41);

  // pull-down projector screen: roller housing + white screen + black border
  const sw = 5 * T;
  const sx = 66.5 * T - sw / 2;
  const sy = 50;
  const sh = 74;
  r(ctx, sx - 8, 44, sw + 16, 6, "#cbd5e1");
  r(ctx, sx - 8, 44, sw + 16, 1, "#fff");
  r(ctx, sx - 4, sy - 2, sw + 8, sh + 4, "#0f172a");
  r(ctx, sx, sy, sw, sh, "#f8fafc");
  const frame = demoFrame(seconds);
  if (frame) {
    ctx.imageSmoothingEnabled = true;
    const vw = frame.videoWidth || 16;
    const vh = frame.videoHeight || 9;
    const scale = Math.max(sw / vw, sh / vh);
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, sy, sw, sh);
    ctx.clip();
    ctx.drawImage(frame, sx + (sw - vw * scale) / 2, sy + (sh - vh * scale) / 2, vw * scale, vh * scale);
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
  } else if (demo) {
    titleSlide(ctx, sx, sy, sw, sh, seconds, demo.title, demo.tagline, demo.color, !!demo.mp4);
  }
  // projector shimmer
  ctx.globalAlpha = 0.03 + 0.02 * Math.sin(seconds * 25);
  r(ctx, sx, sy, sw, sh, "#9bbcff");
  ctx.globalAlpha = 1;
  // slide counter + timer bar
  r(ctx, sx + 4, sy + 4, 66, 10, "rgba(15,23,42,0.75)");
  ctx.textAlign = "left";
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 6px ui-monospace, Consolas, monospace";
  ctx.fillText(`TALK ${idx + 1} OF ${DEMOS.length}`, sx + 8, sy + 11);
  const slot = (seconds % SLOT_SECONDS) / SLOT_SECONDS;
  r(ctx, sx, sy + sh - 3, sw, 3, "rgba(15,23,42,0.18)");
  r(ctx, sx, sy + sh - 3, sw * slot, 3, demo?.color ?? "#38bdf8");

  // roll-up banner on the left, wall clock on the right
  const bx = 61 * T + 4;
  r(ctx, bx, 56, 40, 70, "#0f2a4a");
  r(ctx, bx, 56, 40, 6, "#38bdf8");
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 7px ui-sans-serif, system-ui";
  ctx.fillText("GAJANAN", bx + 20, 76);
  ctx.fillText("TECH", bx + 20, 86);
  ctx.fillText("TALKS", bx + 20, 96);
  ctx.fillStyle = "#8fb4e8";
  ctx.font = "5px ui-monospace, Consolas, monospace";
  ctx.fillText("PUNE · 2026", bx + 20, 112);
  const cx = 71 * T + 6;
  const cy = 86;
  drawClock(ctx, cx, cy, 1.3);

  // ---- foyer wall (south-facing divider, rows 27-28)
  const fy = 27 * T;
  r(ctx, 61 * T, 26 * T + 6, 104, 16, "#0f2a4a");
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "bold 6px ui-monospace, Consolas, monospace";
  ctx.textAlign = "left";
  ctx.fillText("PHONES ON SILENT, PLEASE", 61 * T + 5, 26 * T + 17);
  // EXIT above the door
  const glow = 0.7 + 0.3 * Math.sin(seconds * 2.2);
  r(ctx, 66.3 * T - 2, 26 * T + 4, 2 * T - 4, 14, "#052e16");
  ctx.globalAlpha = glow;
  r(ctx, 66.3 * T, 26 * T + 6, 2 * T - 8, 10, "#22c55e");
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#052e16";
  ctx.font = "bold 8px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillText("EXIT", 67.1 * T, 26 * T + 14.5);

  // today's session board (clean slate board with a brass frame)
  const mx = 60.4 * T;
  const my = fy + 6;
  const mw = 5.2 * T;
  const mh = 50;
  r(ctx, mx - 3, my - 3, mw + 6, mh + 6, "#9ca3af");
  r(ctx, mx, my, mw, mh, "#1e293b");
  r(ctx, mx, my, mw, 14, NAVY);
  ctx.fillStyle = "#e5edf8";
  ctx.font = "bold 8px ui-sans-serif, system-ui";
  ctx.fillText("TODAY'S SESSION", mx + mw / 2, my + 10.5);
  r(ctx, mx + 6, my + 17, 3, 24, demo?.color ?? "#38bdf8");
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 12px ui-sans-serif, system-ui";
  ctx.fillText(demo?.title ?? "", mx + 14, my + 30);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "6px ui-monospace, Consolas, monospace";
  ctx.fillText((demo?.tagline ?? "").slice(0, 36), mx + 14, my + 42);
  ctx.textAlign = "center";

  // agenda cards on the right: one per talk, current one highlighted
  const px0 = 68.5 * T;
  DEMOS.forEach((dm, i) => {
    const x = px0 + i * 44;
    const y = fy + 4;
    const live = i === idx;
    r(ctx, x - 2, y - 2, 40, 54, live ? "#f59e0b" : "#94a3b8");
    r(ctx, x, y, 36, 50, "#f8fafc");
    r(ctx, x, y, 36, 11, dm.color);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 5px ui-sans-serif, system-ui";
    ctx.fillText(`TALK ${i + 1}`, x + 18, y + 8);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 6px ui-sans-serif, system-ui";
    ctx.fillText(dm.title.slice(0, 9), x + 18, y + 24);
    r(ctx, x + 6, y + 29, 24, 1, "#cbd5e1");
    r(ctx, x + 6, y + 33, 18, 1, "#cbd5e1");
    r(ctx, x + 6, y + 37, 21, 1, "#cbd5e1");
    ctx.fillStyle = live ? "#b45309" : "#64748b";
    ctx.font = "bold 5px ui-monospace, Consolas, monospace";
    ctx.fillText(live ? "● NOW" : `${10 + i * 2}:00`, x + 18, y + 46);
  });
  ctx.textAlign = "left";
}

function titleSlide(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, secs: number, title: string, tag: string, color: string, loading: boolean) {
  r(ctx, x, y, w, h, "#f8fafc");
  r(ctx, x, y, 10, h, color);
  r(ctx, x + 10, y, w - 10, 3, hexA(color, 0.6));
  ctx.textAlign = "left";
  ctx.fillStyle = "#64748b";
  ctx.font = "bold 7px ui-monospace, Consolas, monospace";
  ctx.fillText("PROJECT DEMO", x + 22, y + 26);
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 20px ui-sans-serif, system-ui";
  ctx.fillText(title, x + 22, y + 48);
  ctx.fillStyle = "#475569";
  ctx.font = "7px ui-sans-serif, system-ui";
  ctx.fillText(tag.slice(0, 56), x + 22, y + 60);
  const dots = ".".repeat(1 + (Math.floor(secs * 2) % 3));
  ctx.fillStyle = color;
  ctx.font = "bold 7px ui-monospace, Consolas, monospace";
  ctx.fillText(loading ? `LOADING${dots}` : `DEMO VIDEO COMING SOON${dots}`, x + 22, y + h - 8);
  // little chart decoration on the right so it reads like a slide
  for (let i = 0; i < 5; i++) {
    const bh = 10 + Math.round((Math.sin(secs * 1.2 + i) + 1) * 8) + i * 3;
    r(ctx, x + w - 70 + i * 12, y + h - 12 - bh, 8, bh, hexA(color, 0.35 + i * 0.12));
  }
}

// ---------------------------------------------------------------------------
// props (y-sorted): lectern, audience rows, projector, registration desk
// ---------------------------------------------------------------------------

export function auditoriumProps(ctx: CanvasRenderingContext2D, seconds: number, hoverId: string | null): { y: number; draw: () => void }[] {
  const out: { y: number; draw: () => void }[] = [];
  const phase = seconds % SLOT_SECONDS;
  const reacting = phase > 9 && phase < 12; // applause near the end of each talk
  const hot = hoverId === "auditoriumScreen";

  // speaker's lectern with mic, laptop and a water glass (right side of the stage)
  out.push({
    y: 5.95 * T,
    draw: () => {
      const x = 70 * T + 2;
      const y = 5 * T - 14;
      r(ctx, x + 2, y + 44, 30, 5, "rgba(0,0,0,0.22)");
      r(ctx, x + 2, y + 14, 28, 32, "#7a5230");
      r(ctx, x + 2, y + 14, 28, 3, "#a97a47");
      r(ctx, x + 6, y + 22, 20, 18, "#8a6038");
      r(ctx, x + 11, y + 26, 10, 7, NAVY);
      r(ctx, x + 12, y + 28, 8, 1, "#8fb4e8");
      r(ctx, x + 14, y + 6, 14, 9, "#cbd5e1"); // laptop
      r(ctx, x + 15, y + 7, 12, 6, "#0f172a");
      r(ctx, x + 16, y + 9, 5, 1, "#38bdf8");
      r(ctx, x + 6, y + 6, 2, 10, "#334155"); // mic stand
      r(ctx, x + 4, y + 3, 6, 4, "#111827");
      r(ctx, x + 24, y + 10, 4, 5, "rgba(170,210,255,0.8)"); // glass
      if (hot) {
        ctx.strokeStyle = "#ffc531";
        ctx.lineWidth = 2;
        ctx.strokeRect(66.5 * T - 5 * T / 2 - 8, 44, 5 * T + 16, 84);
      }
    },
  });

  SEAT_ROWS.forEach((ty) => {
    out.push({
      y: (ty + 1) * T,
      draw: () => {
        for (const bx of SEAT_BLOCKS) {
          for (let s = 0; s < 4; s++) {
            const sx = (bx + s) * T;
            const sy = ty * T;
            const seed = ty * 31 + bx * 7 + s;
            // conference chair: navy cushion + back, chrome legs, small writing tablet
            r(ctx, sx + 3, sy + 15, 26, 13, "#2f5688");
            r(ctx, sx + 3, sy + 12, 26, 3, "#4a78b5");
            r(ctx, sx + 2, sy + 15, 3, 13, "#1d3a63");
            r(ctx, sx + 27, sy + 15, 3, 13, "#1d3a63");
            r(ctx, sx + 6, sy + 28, 2, 3, "#94a3b8");
            r(ctx, sx + 24, sy + 28, 2, 3, "#94a3b8");
            if (rnd(seed) < 0.74) {
              const hair = HAIR[Math.floor(rnd(seed + 5) * HAIR.length)];
              const shirt = SHIRT[Math.floor(rnd(seed + 9) * SHIRT.length)];
              const clap = reacting && rnd(seed + 2) < 0.7;
              const asks = !reacting && Math.floor((seconds + rnd(seed + 11) * 40) / 3) % 17 === 0 && rnd(seed + 12) < 0.35;
              const nod = Math.round(Math.sin(seconds * 1.1 + seed) * 0.8);
              const bob = clap ? Math.round(Math.sin(seconds * 14 + seed) * 1.5) : nod;
              const hx = sx + 9;
              const hy = sy + 1 + bob;
              r(ctx, sx + 7, sy + 11 + bob, 18, 8, shirt);
              r(ctx, hx, hy, 14, 13, hair);
              r(ctx, hx + 2, hy + 11, 10, 3, "#d9a07b");
              if (rnd(seed + 6) < 0.3) r(ctx, hx + 1, hy + 5, 12, 2, "rgba(255,255,255,0.25)"); // lanyard strap / glasses glint
              if (clap) {
                const up = Math.floor(seconds * 8 + seed) % 2;
                r(ctx, sx + 4, hy - 3 + up * 3, 4, 6, "#d9a07b");
                r(ctx, sx + 24, hy - 3 + (1 - up) * 3, 4, 6, "#d9a07b");
                if (rnd(seed + 3) < 0.2) {
                  ctx.font = "11px ui-sans-serif, system-ui";
                  ctx.fillText("👏", sx + 8, hy - 8 - ((seconds * 10) % 6));
                }
              } else if (asks) {
                r(ctx, sx + 22, hy - 9, 4, 11, "#d9a07b"); // raised hand
                r(ctx, sx + 21, hy - 12, 6, 4, "#d9a07b");
                ctx.font = "9px ui-sans-serif, system-ui";
                ctx.fillText("❓", sx + 2, hy - 6);
              }
            }
          }
        }
      },
    });
  });

  // ceiling projector, with a faint beam over the audience
  out.push({
    y: 25.9 * T,
    draw: () => {
      const px = 66.5 * T;
      const py = 25.1 * T;
      const idx = currentDemoIndex(seconds);
      const a = 0.05 + 0.01 * Math.sin(seconds * 9);
      const g = ctx.createLinearGradient(px, py, px, 4 * T);
      g.addColorStop(0, hexA("#e0f2fe", a + 0.05));
      g.addColorStop(1, hexA(DEMOS[idx]?.color ?? "#fff", a * 0.4));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(px - 6, py);
      ctx.lineTo(px + 6, py);
      ctx.lineTo(66.5 * T - 70, 4 * T + 10);
      ctx.lineTo(66.5 * T + 70, 4 * T + 10);
      ctx.closePath();
      ctx.fill();
      r(ctx, px - 14, py, 28, 10, "#e2e8f0");
      r(ctx, px - 14, py + 8, 28, 2, "#94a3b8");
      r(ctx, px - 4, py + 4, 8, 5, "#1e293b");
      r(ctx, px - 2, py + 5, 4, 3, "#bae6fd");
      r(ctx, px + 9, py + 2, 3, 2, Math.floor(seconds * 2) % 2 ? "#22c55e" : "#14532d");
    },
  });

  // registration + tea desk in the foyer
  out.push({
    y: 31 * T,
    draw: () => {
      const x = 61 * T + 2;
      const y = 29 * T + 4;
      if (hoverId === "auditoriumPosters") {
        ctx.strokeStyle = "#ffc531";
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 3, y - 8, 2 * T - 2, 2 * T + 4);
      }
      r(ctx, x + 2, y + 52, 56, 5, "rgba(0,0,0,0.22)");
      // desk with a white tablecloth
      r(ctx, x, y + 22, 58, 32, "#f8fafc");
      r(ctx, x, y + 22, 58, 4, "#e2e8f0");
      r(ctx, x, y + 50, 58, 4, "#cbd5e1");
      r(ctx, x + 18, y + 22, 22, 32, NAVY);
      ctx.textAlign = "center";
      ctx.fillStyle = "#e5edf8";
      ctx.font = "bold 5px ui-sans-serif, system-ui";
      ctx.fillText("REGISTER", x + 29, y + 40);
      // sign on a stand
      r(ctx, x + 12, y - 4, 34, 14, NAVY);
      r(ctx, x + 12, y - 4, 34, 2, "#38bdf8");
      ctx.fillStyle = "#fff";
      ctx.font = "bold 6px ui-sans-serif, system-ui";
      ctx.fillText("WELCOME", x + 29, y + 7);
      r(ctx, x + 28, y + 10, 2, 12, "#64748b");
      // name badges on the table
      ["#38bdf8", "#f472b6", "#a3e635", "#fbbf24"].forEach((c, i) => {
        r(ctx, x + 2 + i * 4, y + 16, 3, 6, "#fff");
        r(ctx, x + 2 + i * 4, y + 16, 3, 2, c);
      });
      // tea / coffee urn with a bit of steam, plus cups
      r(ctx, x + 44, y + 8, 12, 16, "#9ca3af");
      r(ctx, x + 44, y + 8, 12, 3, "#d1d5db");
      r(ctx, x + 46, y + 18, 3, 3, "#ef4444");
      for (let i = 0; i < 3; i++) r(ctx, x + 36 + i * 3, y + 19, 2, 3, "#fff");
      const s = (seconds * 0.7) % 1;
      ctx.globalAlpha = 0.5 * (1 - s);
      r(ctx, x + 49 + Math.sin(seconds * 3) * 2, y + 3 - s * 10, 4, 3, "#fff");
      ctx.globalAlpha = 1;
      ctx.textAlign = "left";
    },
  });

  return out.map((e) => ({
    y: e.y,
    draw: () => {
      ctx.save();
      ctx.translate(DX, 0);
      e.draw();
      ctx.restore();
    },
  }));
}
