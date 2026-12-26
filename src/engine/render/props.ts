/** Procedural drawing for the animated props: boards, screens, racks, laptops. */
import type { WorldProps } from "../world/WorldProps";
import { TONE_COLORS } from "./Effects";
import { BOARD_TEXT } from "@/game/copy";

const MONO = "ui-monospace, SFMono-Regular, Consolas, monospace";

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function trimText(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

function ago(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  return `${Math.round(m / 60)}h`;
}

function screenFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string) {
  ctx.fillStyle = "#1f2430";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#3b4252";
  ctx.fillRect(x - 3, y - 3, w + 6, 2);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  // drop shadow under the board on the wall
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(x - 1, y + h + 3, w + 6, 3);
}

// ---------------------------------------------------------------------------
// Main branch board
// ---------------------------------------------------------------------------

export function drawBranchBoard(ctx: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, props: WorldProps, now: number) {
  const { x, y, w, h } = b;
  screenFrame(ctx, x, y, w, h, "#0f1d1a");
  // chalk grid
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let gx = x + 8; gx < x + w; gx += 12) ctx.fillRect(gx, y + 15, 1, h - 18);

  ctx.font = `bold 8px ${MONO}`;
  ctx.fillStyle = "#6ee7b7";
  ctx.fillText(BOARD_TEXT.branchTitle, x + 6, y + 10);
  ctx.font = `6px ${MONO}`;
  ctx.fillStyle = "#7c9a90";
  ctx.textAlign = "right";
  ctx.fillText(trimText(ctx, props.boardRepoLabel, 120), x + w - 6, y + 10);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(110,231,183,0.25)";
  ctx.fillRect(x + 4, y + 13, w - 8, 1);

  const mainY = y + h - 18;
  const left = x + 12;
  const right = x + w - 14;
  ctx.fillStyle = "#34d399";
  ctx.fillRect(left, mainY - 1, right - left, 2);

  const spacing = 15;
  const maxDots = Math.floor((right - left) / spacing);
  const commits = props.main.slice(-maxDots);
  commits.forEach((c, i) => {
    const cx = right - (commits.length - 1 - i) * spacing;
    const age = now - c.at;
    if (age < 2.5) {
      ctx.fillStyle = `rgba(110,231,183,${0.45 * (1 - age / 2.5)})`;
      ctx.beginPath();
      ctx.arc(cx, mainY, 6 + age * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (c.merge) {
      ctx.fillStyle = "#0f1d1a";
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, mainY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(cx, mainY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, mainY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(cx, mainY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const newest = props.main[props.main.length - 1];
  if (newest) {
    ctx.font = `6px ${MONO}`;
    ctx.fillStyle = "#a7f3d0";
    ctx.textAlign = "right";
    ctx.fillText(newest.merge ? `${BOARD_TEXT.mergeShort} #${newest.prNumber ?? ""}` : newest.sha.slice(0, 7), right + 4, mainY + 12);
    ctx.textAlign = "left";
  }

  // feature branch lanes (newest two)
  const lanes = props.lanes.slice(-2);
  lanes.forEach((lane, i) => {
    const laneY = mainY - 14 - i * 13;
    const startX = left + 18 + i * 22;
    const endX = right - 34 - i * 10;
    const conflict = lane.status === "conflict";
    const color = conflict ? "#f87171" : lane.commits[0]?.color ?? "#a78bfa";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    if (conflict) ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(startX - 8, mainY);
    ctx.lineTo(startX, laneY);
    ctx.lineTo(endX, laneY);
    ctx.stroke();
    ctx.setLineDash([]);
    // commits on lane
    const n = lane.commits.length;
    lane.commits.forEach((c, j) => {
      const cx = endX - (n - 1 - j) * 12;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, laneY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = conflict ? "#f87171" : c.color;
      ctx.beginPath();
      ctx.arc(cx, laneY, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.font = `6px ${MONO}`;
    ctx.fillStyle = conflict ? "#fca5a5" : "#c4b5fd";
    ctx.fillText(trimText(ctx, conflict ? `✕ ${BOARD_TEXT.conflictShort} #${lane.prNumber ?? ""}` : lane.name, 90), startX + 3, laneY - 4);

    if (lane.status === "merging") {
      const t = Math.min(1, (now - lane.since) / 1.4);
      const fromX = endX;
      const toX = right;
      const px = fromX + (toX - fromX) * t;
      const py = laneY + (mainY - laneY) * t;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fromX, laneY);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, 3 + Math.sin(now * 20) * 1, 0, Math.PI * 2);
      ctx.fill();
    }
    if (conflict && Math.floor(now * 3) % 2 === 0) {
      ctx.fillStyle = "#ef4444";
      ctx.font = `bold 9px ${MONO}`;
      ctx.fillText("!", endX + 6, laneY + 3);
    }
  });
}

// ---------------------------------------------------------------------------
// Activity board
// ---------------------------------------------------------------------------

export function drawActivityBoard(ctx: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, props: WorldProps, now: number) {
  const { x, y, w, h } = b;
  screenFrame(ctx, x, y, w, h, "#0b1220");
  ctx.font = `bold 8px ${MONO}`;
  ctx.fillStyle = "#93c5fd";
  ctx.fillText(BOARD_TEXT.activityTitle, x + 6, y + 10);
  ctx.fillStyle = Math.floor(now * 2) % 2 ? "#ef4444" : "#7f1d1d";
  ctx.beginPath();
  ctx.arc(x + w - 24, y + 7, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `6px ${MONO}`;
  ctx.fillStyle = "#fca5a5";
  ctx.fillText(BOARD_TEXT.activityLive, x + w - 20, y + 9);
  ctx.fillStyle = "rgba(147,197,253,0.25)";
  ctx.fillRect(x + 4, y + 13, w - 8, 1);

  const rows = props.activity.slice(0, 5);
  if (!rows.length) {
    ctx.fillStyle = "#475569";
    ctx.fillText(BOARD_TEXT.activityEmpty, x + 8, y + 30);
  }
  ctx.font = `6.5px ${MONO}`;
  rows.forEach((r, i) => {
    const age = now - r.at;
    const slide = i === 0 && age < 0.4 ? (1 - age / 0.4) * 8 : 0;
    const ry = y + 23 + i * 11 - slide;
    if (i === 0 && age < 2) {
      ctx.fillStyle = `rgba(147,197,253,${0.18 * (1 - age / 2)})`;
      ctx.fillRect(x + 3, ry - 7, w - 6, 10);
    }
    ctx.fillStyle = TONE_COLORS[r.tone];
    ctx.fillRect(x + 6, ry - 4, 3, 3);
    ctx.fillStyle = r.color;
    ctx.fillRect(x + 11, ry - 4, 2, 3);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(trimText(ctx, r.text, w - 46), x + 16, ry);
    ctx.fillStyle = "#64748b";
    ctx.textAlign = "right";
    ctx.fillText(ago(Date.now() - r.wallClock), x + w - 5, ry);
    ctx.textAlign = "left";
  });
}

// ---------------------------------------------------------------------------
// Issue board (cork board with sticky notes)
// ---------------------------------------------------------------------------

export function drawIssueBoard(ctx: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, props: WorldProps, now: number) {
  const { x, y, w, h } = b;
  ctx.fillStyle = "#5b3b22";
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = "#7a5233";
  ctx.fillRect(x - 4, y - 4, w + 8, 2);
  ctx.fillStyle = "#c08d5d";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "rgba(90,55,25,0.35)";
  for (let i = 0; i < 90; i++) {
    const px = x + ((i * 37) % w);
    const py = y + ((i * 53) % h);
    ctx.fillRect(px, py, 1, 1);
  }
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(x - 2, y + h + 4, w + 8, 3);

  ctx.fillStyle = "#3f2a17";
  ctx.font = `bold 8px ${MONO}`;
  const open = props.notes.filter((n) => !n.removingAt).length;
  ctx.fillText(BOARD_TEXT.noticesTitle(open), x + 5, y + 10);

  const cols = 7;
  props.notes.slice(-14).forEach((n, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const nx = x + 6 + col * 23;
    const ny = y + 16 + row * 28;
    const appear = Math.min(1, (now - n.addedAt) / 0.35);
    const removing = n.removingAt ? Math.min(1, (now - n.removingAt) / 1.2) : 0;
    ctx.save();
    ctx.globalAlpha = 1 - removing;
    const s = appear < 1 ? 0.4 + appear * 0.6 : 1;
    ctx.translate(nx + 10, ny + 10);
    ctx.rotate(((n.number % 5) - 2) * 0.03);
    ctx.scale(s, s);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(-9, -8, 20, 20);
    ctx.fillStyle = n.color;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(-10, 6, 20, 4);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-1, -11, 3, 3);
    ctx.fillStyle = "#3f2a17";
    ctx.font = `bold 6px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(`#${n.number}`, 0, 0);
    ctx.fillStyle = "rgba(63,42,23,0.45)";
    ctx.fillRect(-7, 3, 14, 1);
    ctx.fillRect(-7, 6, 10, 1);
    ctx.textAlign = "left";
    if (n.removingAt) {
      ctx.fillStyle = "#16a34a";
      ctx.font = `bold 14px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillText("✓", 0, 5);
      ctx.textAlign = "left";
    }
    ctx.restore();
  });
}

// ---------------------------------------------------------------------------
// CI/CD pipeline screen in the server room
// ---------------------------------------------------------------------------

export function drawPipelineScreen(ctx: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, props: WorldProps, now: number) {
  const { x, y, w, h } = b;
  screenFrame(ctx, x, y, w, h, "#0a0f14");
  const st = props.server.status;
  const fresh = now - props.server.since < 8;
  const blink = Math.floor(now * 4) % 2 === 0;
  ctx.font = `bold 7px ${MONO}`;
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(BOARD_TEXT.pipelineTitle, x + 5, y + 9);

  const stages = ["power", "wifi", "servers"];
  const colors =
    st === "failure"
      ? ["#22c55e", fresh && blink ? "#ef4444" : "#b91c1c", "#334155"]
      : st === "success"
        ? ["#22c55e", "#22c55e", "#22c55e"]
        : ["#334155", "#334155", "#334155"];
  stages.forEach((s, i) => {
    const bx = x + 5 + i * 37;
    ctx.fillStyle = colors[i];
    ctx.fillRect(bx, y + 14, 31, 12);
    ctx.fillStyle = "#0a0f14";
    ctx.font = `bold 6px ${MONO}`;
    ctx.fillText(s, bx + 4, y + 22);
    if (i < 2) {
      ctx.fillStyle = "#475569";
      ctx.fillRect(bx + 31, y + 19, 6, 2);
    }
  });
  ctx.font = `6.5px ${MONO}`;
  ctx.fillStyle = st === "failure" ? "#fca5a5" : st === "success" ? "#86efac" : "#64748b";
  const label = st === "failure" ? `${BOARD_TEXT.pipelineDown} · ${props.server.label}` : st === "success" ? `${BOARD_TEXT.pipelineUp} · ${props.server.label}` : BOARD_TEXT.pipelineIdle;
  ctx.fillText(trimText(ctx, label, w - 10), x + 5, y + 38);
  if (st === "success" && fresh) {
    ctx.fillStyle = `rgba(34,197,94,${0.25 * (1 - (now - props.server.since) / 8)})`;
    ctx.fillRect(x, y, w, h);
  }
  if (st === "failure" && fresh && blink) {
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
}

// ---------------------------------------------------------------------------
// Review room TV
// ---------------------------------------------------------------------------

const REVIEW_COLORS = { open: "#2563eb", approved: "#16a34a", merged: "#7c3aed", conflict: "#dc2626" } as const;

export function drawReviewScreen(ctx: CanvasRenderingContext2D, sx: number, sy: number, sw: number, sh: number, props: WorldProps, now: number) {
  ctx.fillStyle = "#0d1117";
  ctx.fillRect(sx, sy, sw, sh);
  const r = props.review;
  if (!r) {
    ctx.fillStyle = "#334155";
    ctx.font = `bold 8px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(BOARD_TEXT.reviewTitle, sx + sw / 2, sy + sh / 2 - 2);
    ctx.font = `6px ${MONO}`;
    ctx.fillStyle = "#475569";
    ctx.fillText(BOARD_TEXT.reviewEmpty, sx + sw / 2, sy + sh / 2 + 9);
    ctx.textAlign = "left";
    return;
  }
  const color = REVIEW_COLORS[r.state];
  ctx.fillStyle = color;
  ctx.fillRect(sx, sy, sw, 11);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 7px ${MONO}`;
  ctx.fillText(`${BOARD_TEXT.reviewPrefix} #${r.prNumber}`, sx + 3, sy + 8);
  ctx.textAlign = "right";
  ctx.fillText(r.state.toUpperCase(), sx + sw - 3, sy + 8);
  ctx.textAlign = "left";
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `6px ${MONO}`;
  ctx.fillText(trimText(ctx, r.title, sw - 8), sx + 3, sy + 19);
  // diff lines
  for (let i = 0; i < 5; i++) {
    const ly = sy + 24 + i * 6;
    const add = (i + r.prNumber) % 3 !== 0;
    ctx.fillStyle = add ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)";
    ctx.fillRect(sx + 2, ly, sw - 4, 5);
    ctx.fillStyle = add ? "#4ade80" : "#f87171";
    ctx.fillRect(sx + 3, ly + 2, 2, 1);
    if (add) ctx.fillRect(sx + 3.5, ly + 1, 1, 3);
    const len = 20 + (((i + 1) * 37 + r.prNumber * 13) % (sw - 34));
    ctx.fillStyle = add ? "#86efac" : "#fca5a5";
    ctx.fillRect(sx + 8, ly + 2, len, 1);
  }
  ctx.fillStyle = r.authorColor;
  ctx.fillRect(sx + 3, sy + sh - 6, 4, 4);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `5.5px ${MONO}`;
  ctx.fillText(r.repoId, sx + 10, sy + sh - 2);
  if (r.state === "conflict" && Math.floor(now * 3) % 2 === 0) {
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2);
  }
  if (now - r.at < 0.5) {
    ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - (now - r.at) / 0.5)})`;
    ctx.fillRect(sx, sy, sw, sh);
  }
}

// ---------------------------------------------------------------------------
// Workstation screens
// ---------------------------------------------------------------------------

const SYNTAX = ["#c084fc", "#60a5fa", "#4ade80", "#fbbf24", "#94a3b8", "#f472b6"];

export function drawCodeScreen(ctx: CanvasRenderingContext2D, sx: number, sy: number, sw: number, sh: number, seed: number, now: number) {
  ctx.fillStyle = "#0d1117";
  ctx.fillRect(sx, sy, sw, sh);
  const scroll = Math.floor(now * 2.2 + seed);
  for (let i = 0; i < 5; i++) {
    const line = scroll + i;
    const indent = (line * 7 + seed) % 3;
    let lx = sx + 2 + indent * 3;
    const ly = sy + 2 + i * 3;
    const parts = 2 + ((line * 13 + seed) % 3);
    for (let p = 0; p < parts; p++) {
      const len = 3 + ((line * 31 + p * 17 + seed) % 8);
      if (lx + len > sx + sw - 2) break;
      ctx.fillStyle = SYNTAX[(line + p + seed) % SYNTAX.length];
      // the last line is being typed
      const w = i === 4 && p === parts - 1 ? Math.max(1, Math.floor(len * ((now * 2.2 + seed) % 1))) : len;
      ctx.fillRect(lx, ly, w, 1);
      lx += len + 2;
    }
  }
  if (Math.floor(now * 2) % 2 === 0) {
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(sx + sw - 5, sy + sh - 4, 1, 3);
  }
}

export function drawIdleScreen(ctx: CanvasRenderingContext2D, sx: number, sy: number, sw: number, sh: number, seed: number, now: number) {
  ctx.fillStyle = "#101828";
  ctx.fillRect(sx, sy, sw, sh);
  const t = now * 0.6 + seed;
  const bx = sx + 2 + ((Math.sin(t) + 1) / 2) * (sw - 8);
  const by = sy + 2 + ((Math.cos(t * 1.3) + 1) / 2) * (sh - 7);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(Math.round(bx), Math.round(by), 4, 3);
}

export function drawLaptop(ctx: CanvasRenderingContext2D, x: number, y: number, state: "on" | "away" | "error", now: number) {
  if (state === "away") {
    ctx.fillStyle = "#1d1622";
    ctx.fillRect(x - 1, y + 9, 22, 5);
    ctx.fillStyle = "#b8bec9";
    ctx.fillRect(x, y + 10, 20, 3);
    return;
  }
  // lid seen from behind
  ctx.fillStyle = "#1d1622";
  ctx.fillRect(x - 1, y - 1, 22, 15);
  ctx.fillStyle = "#c9ced8";
  ctx.fillRect(x, y, 20, 13);
  ctx.fillStyle = "#e5e9f0";
  ctx.fillRect(x, y, 20, 2);
  const err = state === "error";
  ctx.fillStyle = err ? (Math.floor(now * 4) % 2 ? "#ef4444" : "#7f1d1d") : "#ffffff";
  ctx.fillRect(x + 9, y + 5, 3, 3);
  ctx.fillStyle = "#1d1622";
  ctx.fillRect(x - 2, y + 13, 24, 2);
  if (err) {
    ctx.fillStyle = "rgba(239,68,68,0.18)";
    ctx.fillRect(x - 4, y - 18, 28, 18);
  }
}

// ---------------------------------------------------------------------------
// Server racks
// ---------------------------------------------------------------------------

export function drawRackLeds(ctx: CanvasRenderingContext2D, x: number, y: number, index: number, status: "idle" | "failure" | "success", since: number, now: number) {
  const age = now - since;
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 3; col++) {
      const lx = x + 7 + col * 7;
      const ly = y + 22 + row * 8;
      const h = Math.sin(index * 12.9898 + row * 78.233 + col * 3.1 + Math.floor(now * 3 + row)) * 43758.5453;
      const on = h - Math.floor(h) > 0.45;
      let color = on ? (col === 2 ? "#fbbf24" : "#22d3ee") : "#0f3b47";
      if (status === "failure") {
        const blink = Math.floor(now * 4 + index) % 2 === 0;
        color = blink ? "#ef4444" : "#4c0d0d";
      } else if (status === "success" && age < 4) {
        const wave = Math.floor((now - since) * 10) % 12;
        color = (index + row) % 12 === wave || on ? "#4ade80" : "#14532d";
      }
      ctx.fillStyle = color;
      ctx.fillRect(lx, ly, 3, 1);
    }
  }
}

export function drawAlarmBeacon(ctx: CanvasRenderingContext2D, x: number, y: number, active: boolean, now: number) {
  ctx.fillStyle = "#1d1622";
  ctx.fillRect(x - 6, y + 4, 12, 4);
  ctx.fillStyle = active ? (Math.floor(now * 5) % 2 ? "#ef4444" : "#991b1b") : "#64748b";
  ctx.beginPath();
  ctx.arc(x, y + 4, 5, Math.PI, 0);
  ctx.fill();
  if (active) {
    const a = now * 6;
    const g = ctx.createRadialGradient(x, y + 2, 1, x, y + 2, 46);
    g.addColorStop(0, "rgba(239,68,68,0.45)");
    g.addColorStop(1, "rgba(239,68,68,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.arc(x, y + 2, 46, a, a + 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.arc(x, y + 2, 46, a + Math.PI, a + Math.PI + 0.9);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// Wall clock (real time)
// ---------------------------------------------------------------------------

export function drawClock(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const d = new Date();
  ctx.fillStyle = "#1d1622";
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#94a3b8";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(a) * 7) - 0.5, Math.round(cy + Math.sin(a) * 7) - 0.5, 1, 1);
  }
  const hand = (a: number, len: number, color: string, wdt: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = wdt;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len);
    ctx.stroke();
  };
  const h = (d.getHours() % 12) + d.getMinutes() / 60;
  hand((h / 12) * Math.PI * 2, 4.5, "#1e293b", 1.6);
  hand((d.getMinutes() / 60) * Math.PI * 2, 6.5, "#334155", 1.1);
  hand((d.getSeconds() / 60) * Math.PI * 2, 7, "#ef4444", 0.6);
}

// ---------------------------------------------------------------------------
// AI assistant terminal (Phase 3 placeholder)
// ---------------------------------------------------------------------------

export function drawAiTerminal(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, hovered: boolean) {
  // footprint: 32 x 64, foot at (x+16, y+64)
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(x + 16, y + 62, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1d1622";
  rr(ctx, x + 2, y + 6, 28, 56, 5);
  ctx.fill();
  ctx.fillStyle = hovered ? "#64748b" : "#475569";
  rr(ctx, x + 3, y + 7, 26, 54, 4);
  ctx.fill();
  ctx.fillStyle = "#334155";
  ctx.fillRect(x + 5, y + 40, 22, 18);
  // screen
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(x + 6, y + 11, 20, 24);
  const blink = (now % 3.5) < 0.12;
  ctx.fillStyle = "#22d3ee";
  if (blink) {
    ctx.fillRect(x + 10, y + 19, 4, 1);
    ctx.fillRect(x + 18, y + 19, 4, 1);
  } else {
    ctx.fillRect(x + 10, y + 17, 4, 4);
    ctx.fillRect(x + 18, y + 17, 4, 4);
  }
  ctx.fillRect(x + 12, y + 26, 8, 1);
  // antenna
  ctx.fillStyle = "#1d1622";
  ctx.fillRect(x + 15, y, 2, 7);
  ctx.fillStyle = Math.floor(now * 2) % 2 ? "#a78bfa" : "#7c3aed";
  ctx.fillRect(x + 14, y - 2, 4, 3);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = `bold 6px ${MONO}`;
  ctx.textAlign = "center";
  ctx.fillText("AI", x + 16, y + 51);
  ctx.textAlign = "left";
}
