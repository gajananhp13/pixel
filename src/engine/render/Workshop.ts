/**
 * Tech Skill Workshop (the old chai pantry): a maker's workshop where every
 * technology in the stack sits on a labelled bench, grouped by discipline.
 * Drawn in code; collisions and the click target live in officeLayout.
 */
import { SKILLS } from "@/portfolio/content";
import { T } from "@/engine/world/officeLayout";
import { drawTechLogo, TECH_LABEL } from "./techLogos";

type Ctx = CanvasRenderingContext2D;
const MONO = "ui-monospace, Consolas, 'Courier New', monospace";

const r = (ctx: Ctx, x: number, y: number, w: number, h: number, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

function label(ctx: Ctx, s: string, cx: number, y: number, size: number, color: string, shadow?: string) {
  ctx.font = `bold ${size}px ${MONO}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(s, Math.round(cx) + 1, Math.round(y) + 1);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, Math.round(cx), Math.round(y));
  ctx.textAlign = "left";
}

const ROOM_X = 1 * T;
const ROOM_W = 11 * T;
const WALL_TOP = 17 * T;
const FLOOR_TOP = 19.75 * T;
const ROOM_BOTTOM = 28 * T;

interface BenchSpec {
  groupId: string;
  x: number;
  y: number;
  w: number;
}

const BENCHES: BenchSpec[] = [
  { groupId: "frontend", x: 40, y: 662, w: 144 },
  { groupId: "ai", x: 200, y: 662, w: 144 },
  { groupId: "backend", x: 42, y: 800, w: 118 },
  { groupId: "cloud", x: 170, y: 800, w: 194 },
];
const BENCH_H = 66;

const TITLE: Record<string, string> = { frontend: "FRONTEND", backend: "BACKEND", ai: "AI LAB", cloud: "CLOUD & TOOLS" };
/** Build order: the conveyor carries a product through these four stations, left to right. */
const STEP: Record<string, string> = { frontend: "01", backend: "02", ai: "03", cloud: "04" };
const BELT_Y = 746;
const BELT_H = 26;

/** Floor, back wall and the neon sign: drawn first so everything else stands on them. */
function drawShell(ctx: Ctx, seconds: number) {
  // floor: dark slate tiles with a cyan grid and hazard-striped walking lane
  r(ctx, ROOM_X, FLOOR_TOP, ROOM_W, ROOM_BOTTOM - FLOOR_TOP, "#1b2233");
  for (let y = FLOOR_TOP; y < ROOM_BOTTOM; y += 32) {
    for (let x = ROOM_X; x < ROOM_X + ROOM_W; x += 32) {
      const alt = ((x / 32 + y / 32) & 1) === 0;
      r(ctx, x, y, 32, 32, alt ? "#1d2538" : "#192030");
      r(ctx, x, y, 32, 1, "rgba(120,180,255,0.08)");
      r(ctx, x, y, 1, 32, "rgba(120,180,255,0.08)");
    }
  }
  // circuit traces running under the benches
  ctx.strokeStyle = "rgba(56,189,248,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ROOM_X, 23.5 * T);
  ctx.lineTo(ROOM_X + ROOM_W, 23.5 * T);
  ctx.moveTo(ROOM_X + 2 * T, FLOOR_TOP);
  ctx.lineTo(ROOM_X + 2 * T, 23.5 * T);
  ctx.moveTo(ROOM_X + 9 * T, FLOOR_TOP);
  ctx.lineTo(ROOM_X + 9 * T, 23.5 * T);
  ctx.stroke();
  // pulse racing along the main trace
  const px = ROOM_X + ((seconds * 90) % (ROOM_W + 40)) - 20;
  const g = ctx.createLinearGradient(px - 24, 0, px + 8, 0);
  g.addColorStop(0, "rgba(56,189,248,0)");
  g.addColorStop(1, "rgba(125,230,255,0.85)");
  ctx.fillStyle = g;
  ctx.fillRect(px - 24, 23.5 * T - 1, 32, 3);
  // coloured pools of light under each station (kept inside the room)
  ctx.save();
  ctx.beginPath();
  ctx.rect(ROOM_X, FLOOR_TOP, ROOM_W, ROOM_BOTTOM - FLOOR_TOP);
  ctx.clip();
  for (const b of BENCHES) {
    const grp = SKILLS.find((g) => g.id === b.groupId);
    if (!grp) continue;
    const cx = b.x + b.w / 2;
    const cy = b.y + BENCH_H;
    const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, b.w * 0.75);
    glow.addColorStop(0, `${grp.color}38`);
    glow.addColorStop(1, `${grp.color}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(cx - b.w, cy - 70, b.w * 2, 150);
  }
  ctx.restore();
  drawConveyor(ctx, seconds);

  // back wall: dark panel with a soft top light
  r(ctx, ROOM_X, WALL_TOP + 16, ROOM_W, FLOOR_TOP - WALL_TOP - 16, "#121a2b");
  for (let x = ROOM_X; x < ROOM_X + ROOM_W; x += 24) r(ctx, x, WALL_TOP + 16, 1, FLOOR_TOP - WALL_TOP - 16, "rgba(120,180,255,0.07)");
  r(ctx, ROOM_X, FLOOR_TOP - 6, ROOM_W, 6, "#0b1020");
  r(ctx, ROOM_X, FLOOR_TOP - 7, ROOM_W, 1, "#38bdf8");

  // neon sign: TECH SKILL WORKSHOP
  const sx = 46;
  const sy = WALL_TOP + 26;
  const sw = 176;
  r(ctx, sx - 3, sy - 3, sw + 6, 44, "#0a0f1c");
  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 2;
  ctx.strokeRect(sx, sy, sw, 38);
  ctx.shadowColor = "#22d3ee";
  ctx.shadowBlur = 8;
  ctx.strokeRect(sx, sy, sw, 38);
  ctx.shadowBlur = 0;
  const flick = Math.sin(seconds * 17) > 0.96 ? 0.5 : 1;
  ctx.globalAlpha = flick;
  ctx.shadowColor = "#f472b6";
  ctx.shadowBlur = 8;
  label(ctx, "TECH SKILL", sx + sw / 2, sy + 17, 14, "#ffd1e8");
  ctx.shadowColor = "#facc15";
  label(ctx, "WORKSHOP", sx + sw / 2, sy + 33, 14, "#fff3b0");
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  // little gears either side
  for (const gx of [sx - 16, sx + sw + 16]) gear(ctx, gx, sy + 19, 9, seconds * (gx < sx ? 1 : -1));

  label(ctx, "EVERY TOOL HERE HAS SHIPPED REAL WORK", sx + sw / 2, sy + 52, 6, "#7dd3fc");
  drawPipelineBoard(ctx, 276, WALL_TOP + 22, seconds);
}

/** Wall board: the four stations as a pipeline with a packet travelling through, plus the legend for the pips. */
function drawPipelineBoard(ctx: Ctx, bx: number, by: number, seconds: number) {
  const w = 100;
  const h = 52;
  r(ctx, bx - 2, by - 2, w + 4, h + 4, "#0a0f1c");
  r(ctx, bx, by, w, h, "#10192b");
  ctx.strokeStyle = "#1e3a5f";
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, h - 1);
  label(ctx, "HOW I BUILD", bx + w / 2, by + 9, 7, "#e2e8f0");
  const groups = ["frontend", "backend", "ai", "cloud"].map((id) => SKILLS.find((g) => g.id === id)!);
  const ny = by + 24;
  const gap = 25;
  const x0 = bx + 13;
  // links
  r(ctx, x0, ny - 1, gap * 3, 2, "#27405f");
  const t = (seconds * 0.35) % 1;
  const pxp = x0 + t * gap * 3;
  ctx.fillStyle = "#e0f2fe";
  ctx.shadowColor = "#7dd3fc";
  ctx.shadowBlur = 6;
  ctx.fillRect(Math.round(pxp) - 2, ny - 2, 5, 4);
  ctx.shadowBlur = 0;
  groups.forEach((g, i) => {
    const nx = x0 + i * gap;
    const active = Math.min(3, Math.floor(t * 3 + 0.5)) === i;
    r(ctx, nx - 8, ny - 8, 16, 16, "#0a0f1c");
    r(ctx, nx - 7, ny - 7, 14, 14, active ? g.color : `${g.color}99`);
    r(ctx, nx - 7, ny - 7, 14, 3, "rgba(255,255,255,0.3)");
    label(ctx, STEP[g.id], nx, ny + 3, 7, "#0b1020");
    label(ctx, ["UI", "API", "AI", "CLOUD"][i], nx, ny + 17, 5, "#94a3b8");
  });
  label(ctx, "● = SHIPPED IN A REAL PROJECT", bx + w / 2, by + h - 3, 5, "#fbbf24");
}

/** The lane is a conveyor belt: a product is assembled as it rides past each station and ships out of the door. */
function drawConveyor(ctx: Ctx, seconds: number) {
  const x0 = ROOM_X;
  const w = ROOM_W;
  r(ctx, x0, BELT_Y - 3, w, BELT_H + 6, "#0a0f1c");
  r(ctx, x0, BELT_Y - 2, w, 2, "#64748b");
  r(ctx, x0, BELT_Y + BELT_H, w, 2, "#64748b");
  r(ctx, x0, BELT_Y, w, BELT_H, "#172033");
  const off = (seconds * 26) % 12;
  for (let x = x0 - 12 + off; x < x0 + w; x += 12) r(ctx, Math.max(x0, x), BELT_Y, x < x0 ? 12 + (x - x0) : 1, BELT_H, "#0f1726");
  // chevrons showing the direction of travel
  ctx.fillStyle = "rgba(56,189,248,0.3)";
  const co = (seconds * 26) % 56;
  for (let x = x0 - 56 + co; x < x0 + w; x += 56) {
    for (let k = 0; k < 4; k++) {
      ctx.fillRect(Math.round(x) + k * 2, BELT_Y + 8 + k * 2, 2, 2);
      ctx.fillRect(Math.round(x) + k * 2, BELT_Y + 18 - k * 2, 2, 2);
    }
  }
  // crates: blank at the start, gaining a coat of each station's colour as they pass it
  const colors = ["#94a3b8", "#38bdf8", "#4ade80", "#a78bfa", "#fbbf24"];
  const spacing = 118;
  const total = w + spacing;
  for (let i = 0; i < 4; i++) {
    const cx = x0 + ((seconds * 26 + i * spacing) % total) - 14;
    const stage = Math.max(0, Math.min(4, Math.floor(((cx - x0) / w) * 4 + 0.6)));
    const bx = Math.round(cx);
    const by = BELT_Y + 6;
    if (bx < x0 - 2 || bx > x0 + w - 12) continue;
    r(ctx, bx + 1, by + 15, 16, 3, "rgba(0,0,0,0.35)");
    r(ctx, bx, by, 16, 14, "#7a5a3a");
    r(ctx, bx, by, 16, 3, "#a47c52");
    // one stripe per finished station
    for (let k = 0; k < stage; k++) r(ctx, bx + 1 + k * 4, by + 5, 3, 7, colors[k + 1]);
    r(ctx, bx + 6, by, 4, 14, "rgba(255,255,255,0.12)");
    if (stage >= 4) {
      // shipped: a tiny launch flag
      r(ctx, bx + 7, by - 8, 1, 8, "#e2e8f0");
      r(ctx, bx + 8, by - 8, 6, 4, "#f43f5e");
    }
  }
  label(ctx, "IDEA", x0 + 18, BELT_Y + BELT_H + 9, 6, "#64748b");
  label(ctx, "SHIPPED ▶", x0 + w - 28, BELT_Y + BELT_H + 9, 6, "#4ade80");
}

function gear(ctx: Ctx, cx: number, cy: number, rad: number, ang: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang * 0.6);
  ctx.fillStyle = "#64748b";
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2, -rad - 2, 4, 5);
  }
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#121a2b";
  ctx.beginPath();
  ctx.arc(0, 0, rad * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One bench: wooden top, recessed tray holding the group's logo tiles, and a hanging title plate. */
function drawBench(ctx: Ctx, b: BenchSpec, seconds: number, lit: boolean) {
  const group = SKILLS.find((g) => g.id === b.groupId);
  if (!group) return;
  const { x, y, w } = b;
  const top = BENCH_H - 14;
  // shadow, legs, front
  r(ctx, x + 3, y + BENCH_H, w, 5, "rgba(0,0,0,0.35)");
  r(ctx, x + 6, y + top, 5, 14, "#2b2118");
  r(ctx, x + w - 11, y + top, 5, 14, "#2b2118");
  r(ctx, x, y + top - 4, w, 18, "#5a4230");
  r(ctx, x, y + top - 4, w, 2, "#7a5a40");
  // drawers
  for (let i = 0; i < 3; i++) {
    const dx = x + 8 + i * ((w - 16) / 3);
    r(ctx, dx, y + top, (w - 16) / 3 - 4, 9, "#473425");
    r(ctx, dx + ((w - 16) / 3 - 4) / 2 - 4, y + top + 3, 8, 2, group.color);
  }
  // top surface
  r(ctx, x - 2, y, w + 4, top - 2, "#8b6a47");
  r(ctx, x - 2, y, w + 4, 2, "#b08a5d");
  r(ctx, x - 2, y + top - 4, w + 4, 2, "#6b4f35");
  for (let gx = x + 10; gx < x + w - 6; gx += 22) r(ctx, gx, y + 3, 10, 1, "rgba(60,40,20,0.3)");
  // tray
  const tx = x + 5;
  const ty = y + 5;
  const tw = w - 10;
  const th = top - 12;
  r(ctx, tx - 1, ty - 1, tw + 2, th + 2, "#0b1020");
  r(ctx, tx, ty, tw, th, "#18202f");
  r(ctx, tx, ty, tw, 1, group.color);
  // logos with captions, bobbing gently
  const n = group.skills.length;
  const cell = Math.min(27, (tw - 2) / n);
  const start = tx + (tw - cell * n) / 2;
  group.skills.forEach((sk, i) => {
    const cx = start + i * cell + cell / 2;
    const bob = Math.round(Math.sin(seconds * 2 + i * 0.9 + x * 0.05) * 1);
    const halo = ctx.createRadialGradient(cx, ty + 14, 2, cx, ty + 14, 16);
    halo.addColorStop(0, `${group.color}55`);
    halo.addColorStop(1, `${group.color}00`);
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 16, ty - 2, 32, 32);
    drawTechLogo(ctx, sk.name, cx - 11, ty + 3 + bob, 22);
    // pips: one per real project or job where the skill shipped
    const used = Math.min(3, sk.usedIn?.length ?? 0);
    for (let k = 0; k < used; k++) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(Math.round(cx - (used * 4 - 1) / 2 + k * 4), ty + 27, 3, 3);
    }
    if (!used) {
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(Math.round(cx - 3), ty + 28, 6, 1);
    }
    label(ctx, TECH_LABEL[sk.name] ?? sk.name, cx, ty + th - 2, 6, "#e2e8f0");
  });
  // hanging title plate
  const plate = `${STEP[b.groupId]} · ${TITLE[b.groupId] ?? group.title.toUpperCase()}`;
  ctx.font = `bold 8px ${MONO}`;
  const pw = Math.ceil(ctx.measureText(plate).width) + 18;
  const px = x + (w - pw) / 2;
  const py = y - 17;
  r(ctx, px + 6, py - 6, 1, 6, "#94a3b8");
  r(ctx, px + pw - 7, py - 6, 1, 6, "#94a3b8");
  r(ctx, px, py, pw, 13, "#0b1020");
  r(ctx, px + 1, py + 1, pw - 2, 11, group.color);
  r(ctx, px + 1, py + 1, pw - 2, 3, "rgba(255,255,255,0.25)");
  label(ctx, plate, px + pw / 2, py + 10, 8, "#0b1020");
  if (lit) {
    ctx.strokeStyle = "#ffc531";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 3, y - 1, w + 6, BENCH_H + 1);
  }
}

/** Free-standing workshop dressing: a toolbox and a soldering-iron stand by the door lane. */
function drawFloorDecor(ctx: Ctx, seconds: number) {
  // toolbox and a status lamp tucked beside the AI Lab's end
  const x = 346;
  const y = 636;
  r(ctx, x + 2, y + 18, 32, 3, "rgba(0,0,0,0.3)");
  r(ctx, x, y + 4, 32, 15, "#dc2626");
  r(ctx, x, y + 4, 32, 3, "#ef4444");
  r(ctx, x, y + 11, 32, 1, "#7f1d1d");
  r(ctx, x + 12, y, 8, 5, "#475569");
  r(ctx, x + 13, y + 1, 6, 3, "#0f172a");
  r(ctx, x + 13, y + 10, 6, 4, "#facc15");
  const on = Math.floor(seconds * 1.5) % 2 === 0;
  r(ctx, x + 28, y - 4, 4, 4, on ? "#4ade80" : "#166534");
}

export function workshopProps(ctx: Ctx, seconds: number, hoverId: string | null): { y: number; draw: () => void }[] {
  const lit = hoverId === "lounge";
  const out: { y: number; draw: () => void }[] = [{ y: 0, draw: () => drawShell(ctx, seconds) }];
  for (const b of BENCHES) out.push({ y: b.y + BENCH_H + 1, draw: () => drawBench(ctx, b, seconds, lit) });
  out.push({ y: 20.6 * T, draw: () => drawFloorDecor(ctx, seconds) });
  return out;
}
