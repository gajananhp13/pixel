import { visitorSnapshot } from "@/portfolio/visitorStats";
import { ensureGithub, getGithub, timeAgo } from "@/portfolio/github";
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
  void ensureGithub();
  const gh = getGithub();
  const live = gh.status === "ready" && gh.commits.length > 0;
  ctx.fillText(live ? "LATEST COMMITS" : BOARD_TEXT.activityTitle, x + 6, y + 10);
  ctx.fillStyle = Math.floor(now * 2) % 2 ? (live ? "#22c55e" : "#ef4444") : live ? "#14532d" : "#7f1d1d";
  ctx.beginPath();
  ctx.arc(x + w - 24, y + 7, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `6px ${MONO}`;
  ctx.fillStyle = "#fca5a5";
  ctx.fillText(BOARD_TEXT.activityLive, x + w - 20, y + 9);
  ctx.fillStyle = "rgba(147,197,253,0.25)";
  ctx.fillRect(x + 4, y + 13, w - 8, 1);

  if (live) {
    ctx.font = `6.5px ${MONO}`;
    gh.commits.slice(0, 5).forEach((c, i) => {
      const ry = y + 23 + i * 11;
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(x + 6, ry - 4, 3, 3);
      ctx.fillStyle = "#a78bfa";
      ctx.fillRect(x + 11, ry - 4, 2, 3);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(trimText(ctx, `${c.repo}: ${c.message}`, w - 46), x + 16, ry);
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "right";
      ctx.fillText(timeAgo(c.at), x + w - 5, ry);
      ctx.textAlign = "left";
    });
    return;
  }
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

type Ctx = CanvasRenderingContext2D;
const R = (c: Ctx, col: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// Snake: a pixel snake chases food around a loop
function screenSnake(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#0b2012", x, y, w, h);
  R(c, "#14532d", x, y, w, 1);
  const cols = Math.floor(w / 2) - 2, rows = Math.floor(h / 2) - 2;
  const step = Math.floor(now * 6);
  const perim = 2 * (cols + rows) - 4;
  for (let i = 0; i < 7; i++) {
    const p = (((step - i) % perim) + perim) % perim;
    let gx: number, gy: number;
    if (p < cols) { gx = p; gy = 0; }
    else if (p < cols + rows - 1) { gx = cols - 1; gy = p - cols + 1; }
    else if (p < 2 * cols + rows - 2) { gx = cols - 1 - (p - (cols + rows - 1)) - 1; gy = rows - 1; }
    else { gx = 0; gy = rows - 1 - (p - (2 * cols + rows - 2)) - 1; }
    R(c, i === 0 ? "#bef264" : "#4ade80", x + 2 + gx * 2, y + 3 + gy * 2, 2, 2);
  }
  const blink = Math.floor(now * 3) % 2;
  R(c, blink ? "#ef4444" : "#fca5a5", x + 17, y + 8, 2, 2); // apple
  R(c, "#fde047", x + w - 8, y + 1, 1, 1); // score
  R(c, "#fde047", x + w - 6, y + 1, 3, 1);
}

// Pong
function screenPong(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#050505", x, y, w, h);
  for (let i = 0; i < h; i += 3) R(c, "#52525b", x + w / 2, y + i, 1, 1);
  const t = now * 1.7;
  const bx = x + 3 + (Math.abs(((t % 2) + 2) % 2 - 1)) * (w - 7);
  const by = y + 2 + Math.abs(((t * 1.37 % 2) + 2) % 2 - 1) * (h - 5);
  R(c, "#f4f4f5", bx, by, 2, 2);
  R(c, "#f4f4f5", x + 1, Math.max(y + 1, Math.min(y + h - 6, by - 2)), 1, 5);
  R(c, "#f4f4f5", x + w - 2, Math.max(y + 1, Math.min(y + h - 6, by - 1 + Math.sin(now) * 2)), 1, 5);
  R(c, "#a1a1aa", x + w / 2 - 6, y + 1, 3, 1);
  R(c, "#a1a1aa", x + w / 2 + 4, y + 1, 3, 1);
}

// Chrome dino runner — jump over cacti
function screenDino(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#f7f7f7", x, y, w, h);
  const gy = y + h - 4;
  R(c, "#535353", x, gy + 2, w, 1);
  const sp = now * 14;
  for (let i = 0; i < 4; i++) R(c, "#a3a3a3", x + ((i * 11 - sp * 0.4) % w + w) % w, gy + 3, 2, 1);
  const cx = x + w - (((sp * 0.9) % (w + 8)) + 0);
  R(c, "#535353", cx, gy - 3, 2, 5); R(c, "#535353", cx - 1, gy - 2, 1, 1); R(c, "#535353", cx + 2, gy - 1, 1, 1);
  const near = Math.abs(cx - (x + 7));
  const jump = near < 7 ? Math.sin((1 - near / 7) * Math.PI) * 7 : 0;
  const dy = gy - 4 - jump;
  R(c, "#535353", x + 5, dy, 4, 4); R(c, "#535353", x + 8, dy - 1, 3, 3);
  R(c, "#f7f7f7", x + 9, dy, 1, 1);
  const leg = Math.floor(now * 8) % 2;
  R(c, "#535353", x + 5 + leg * 2, gy, 1, 2);
  // cloud
  R(c, "#d4d4d8", x + ((w - sp * 0.15 % (w + 8)) + w) % w, y + 2, 5, 1);
  R(c, "#535353", x + w - 9, y + 1, 7, 1); // HI score
}

// Terminal with typing, `sudo make coffee`, htop bars
function screenTerminal(c: Ctx, x: number, y: number, w: number, h: number, seed: number, now: number) {
  R(c, "#020a06", x, y, w, h);
  const prompts = [
    [2, 6, 9, 5], // $ sudo make coffee
    [2, 4, 11],  // $ git push -f (oh no)
    [2, 7, 3, 8], // $ rm -rf /
  ];
  const cycle = Math.floor(now / 6 + seed) % 3;
  const prog = (now % 6) / 6;
  for (let i = 0; i < 3; i++) {
    const y2 = y + 2 + i * 4;
    R(c, "#22c55e", x + 2, y2, 1, 1);
    R(c, "#16a34a", x + 4, y2, 1, 1);
    let lx = x + 6;
    const ln = prompts[(cycle + i) % 3];
    for (const seg of ln) { R(c, i === 2 ? "#4ade80" : "#15803d", lx, y2, Math.min(seg, 8), 1); lx += Math.min(seg, 8) + 1; }
  }
  // progress / htop bar
  R(c, "#14532d", x + 2, y + h - 4, w - 4, 2);
  R(c, prog > 0.8 ? "#facc15" : "#4ade80", x + 2, y + h - 4, (w - 4) * prog, 2);
  if (Math.floor(now * 2) % 2 === 0) R(c, "#bbf7d0", x + 30, y + 10, 2, 1);
}

// Analytics dashboard
function screenDashboard(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#f1f5f9", x, y, w, h);
  R(c, "#1e293b", x, y, 5, h);
  for (let i = 0; i < 4; i++) R(c, i === 1 ? "#38bdf8" : "#64748b", x + 1, y + 2 + i * 3, 3, 1);
  for (let i = 0; i < 7; i++) {
    const bh = 2 + Math.floor((Math.sin(now * 1.2 + i * 1.1) + 1) * 3.2);
    R(c, i === 6 ? "#f59e0b" : "#3b82f6", x + 8 + i * 4, y + h - 2 - bh, 3, bh);
  }
  R(c, "#16a34a", x + 8, y + 2, 6, 2); // KPI
  R(c, "#94a3b8", x + 16, y + 2, 4, 1);
  // line chart
  for (let i = 0; i < 8; i++) R(c, "#ef4444", x + 24 + i, y + 3 + Math.round(Math.sin(now + i * 0.7) * 1.5 + 2) , 1, 1);
}

// Team chat
function screenChat(c: Ctx, x: number, y: number, w: number, h: number, seed: number, now: number) {
  R(c, "#1a1d29", x, y, w, h);
  R(c, "#4a154b", x, y, 6, h);
  for (let i = 0; i < 4; i++) R(c, i === 0 ? "#fff" : "#a78bfa", x + 1, y + 2 + i * 3, 4, 1);
  const n = Math.floor(now / 1.6);
  for (let i = 0; i < 3; i++) {
    const m = n - 2 + i;
    const mine = Math.floor(hash(m + seed) * 2) === 1;
    const len = 8 + Math.floor(hash(m * 3 + seed) * 16);
    const by = y + 2 + i * 4;
    R(c, mine ? "#2563eb" : "#374151", mine ? x + w - 2 - len : x + 8, by, len, 3);
    R(c, mine ? "#93c5fd" : "#9ca3af", mine ? x + w - 1 - len : x + 9, by + 1, len - 3, 1);
  }
  // typing dots
  const d = Math.floor(now * 3) % 3;
  for (let i = 0; i < 3; i++) R(c, i === d ? "#e5e7eb" : "#4b5563", x + 8 + i * 2, y + h - 2, 1, 1);
  if (Math.floor(now / 1.6) % 7 === 0) R(c, "#f43f5e", x + w - 3, y + 1, 2, 2); // notification
}

// Design canvas (Figma-ish)
function screenDesign(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#2c2c2c", x, y, w, h);
  R(c, "#3d3d3d", x, y, w, 2);
  R(c, "#3d3d3d", x + w - 7, y + 2, 7, h - 2);
  R(c, "#e5e5e5", x + 5, y + 4, 18, 11);
  R(c, "#a855f7", x + 7, y + 6, 6, 4);
  R(c, "#fb7185", x + 15, y + 6, 6, 2);
  R(c, "#38bdf8", x + 15, y + 9, 6, 1);
  R(c, "#22c55e", x + 7, y + 12, 8, 2);
  const px = x + 5 + ((now * 3) % 18);
  R(c, "#0ea5e9", px, y + 4, 1, 11); // selection scan
  R(c, "#0ea5e9", x + 4, y + 3, 1, 1); R(c, "#0ea5e9", x + 23, y + 14, 1, 1);
  // palette
  const pal = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7"];
  pal.forEach((p, i) => R(c, p, x + w - 6, y + 4 + i * 2, 2, 1));
  // cursor
  const cx = x + 10 + Math.sin(now * 0.8) * 8, cy = y + 8 + Math.cos(now * 0.6) * 4;
  R(c, "#fff", cx, cy, 1, 2); R(c, "#fff", cx + 1, cy + 1, 1, 1);
}

// Video call / sheet / email are variants of the "boring work" screens
function screenSpreadsheet(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#f8fafc", x, y, w, h);
  R(c, "#16a34a", x, y, w, 2);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    R(c, "#cbd5e1", x + 1 + k * 9, y + 3 + r * 3, 8, 1);
    if ((r + k) % 2 === 0) R(c, "#64748b", x + 2 + k * 9, y + 4 + r * 3 - 1 + 1, 4, 1);
  }
  const sel = Math.floor(now * 1.5) % 16;
  R(c, "#22c55e", x + 1 + (sel % 4) * 9, y + 3 + Math.floor(sel / 4) * 3, 8, 1);
}

// Nyan-style rainbow cat — easter egg
function screenNyan(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#0a1a44", x, y, w, h);
  for (let i = 0; i < 8; i++) R(c, "#fff", x + ((hash(i) * w - now * 10 * (0.4 + hash(i + 9))) % w + w) % w, y + 1 + Math.floor(hash(i + 3) * (h - 2)), 1, 1);
  const cy = y + 6 + Math.round(Math.sin(now * 5));
  const rb = ["#ef4444", "#f59e0b", "#fde047", "#22c55e", "#3b82f6", "#8b5cf6"];
  rb.forEach((col, i) => R(c, col, x + 2, cy + i * 1 - 1 + (Math.floor(now * 8) % 2), 13, 1));
  R(c, "#fbbf77", x + 14, cy - 1, 9, 7);
  R(c, "#f472b6", x + 15, cy, 7, 5);
  R(c, "#6b7280", x + 22, cy + 1, 5, 4);
  R(c, "#6b7280", x + 22, cy, 1, 1); R(c, "#6b7280", x + 26, cy, 1, 1);
  R(c, "#000", x + 23, cy + 2, 1, 1); R(c, "#000", x + 25, cy + 2, 1, 1);
}

// Blue screen of death — rare
function screenBsod(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#1d4ed8", x, y, w, h);
  R(c, "#fff", x + 3, y + 3, 3, 3);
  R(c, "#dbeafe", x + 3, y + 8, w - 10, 1);
  R(c, "#dbeafe", x + 3, y + 10, w - 16, 1);
  R(c, "#93c5fd", x + 3, y + 13, ((now * 4) % (w - 8)), 1);
}

// Idle: DVD logo bouncing (hits the corner = flash)
function screenDvd(c: Ctx, x: number, y: number, w: number, h: number, seed: number, now: number) {
  R(c, "#000", x, y, w, h);
  const lw = 9, lh = 5, t = now * 7 + seed * 5;
  const tri = (v: number, m: number) => { const p = ((v % (2 * m)) + 2 * m) % (2 * m); return p < m ? p : 2 * m - p; };
  const px = tri(t, w - lw), py = tri(t * 0.62, h - lh);
  const hue = ["#f43f5e", "#22d3ee", "#a3e635", "#facc15", "#c084fc"];
  const bounces = Math.floor(t / (w - lw)) + Math.floor(t * 0.62 / (h - lh));
  R(c, hue[bounces % hue.length], x + px, y + py, lw, lh);
  R(c, "#000", x + px + 2, y + py + 1, 5, 3);
  R(c, "#fff", x + px + 3, y + py + 2, 3, 1);
}

// Idle: starfield
function screenStars(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#020617", x, y, w, h);
  for (let i = 0; i < 16; i++) {
    const p = (now * 0.4 * (0.5 + hash(i)) + hash(i + 40)) % 1;
    const ang = hash(i + 7) * Math.PI * 2;
    R(c, p > 0.6 ? "#fff" : "#64748b", x + w / 2 + Math.cos(ang) * p * w * 0.6, y + h / 2 + Math.sin(ang) * p * h * 0.8, 1, 1);
  }
}

// Idle: lock screen with clock + wallpaper
function screenLock(c: Ctx, x: number, y: number, w: number, h: number, now: number) {
  R(c, "#312e81", x, y, w, h);
  R(c, "#7c3aed", x, y + h - 6, w, 6);
  R(c, "#f59e0b", x + w - 9, y + h - 9, 4, 4); // sun
  R(c, "#1e1b4b", x, y + h - 3, w, 3);
  const blink = Math.floor(now) % 2 === 0;
  R(c, "#e0e7ff", x + 11, y + 3, 4, 5); R(c, "#e0e7ff", x + 17, y + 3, 1, 1);
  if (blink) R(c, "#e0e7ff", x + 16, y + 4, 1, 1);
  R(c, "#e0e7ff", x + 19, y + 3, 4, 5); R(c, "#312e81", x + 20, y + 4, 2, 3);
  R(c, "#a5b4fc", x + 12, y + 10, 14, 1);
}

// Retro IDE tabs overlay for coding screens
function codeTabs(c: Ctx, x: number, y: number, w: number, seed: number) {
  R(c, "#161b22", x, y, w, 2);
  R(c, "#38bdf8", x + 1, y, 6, 1);
  R(c, "#30363d", x + 8, y, 6, 1);
  R(c, seed % 5 === 0 ? "#ef4444" : "#22c55e", x + w - 3, y + 1, 1, 1); // build status
}

export function drawCodeScreen(ctx: CanvasRenderingContext2D, sx: number, sy: number, sw: number, sh: number, seed: number, now: number) {
  const v = Math.abs(Math.floor(seed)) % 11;
  // rare easter egg: every ~97s a random desk blue-screens for 2.5s
  if (Math.floor(now / 2.5) % 39 === v + 3 && v % 4 === 1) return screenBsod(ctx, sx, sy, sw, sh, now);
  switch (v) {
    case 1: return screenSnake(ctx, sx, sy, sw, sh, now);
    case 2: return screenTerminal(ctx, sx, sy, sw, sh, seed, now);
    case 3: return screenPong(ctx, sx, sy, sw, sh, now);
    case 4: return screenDashboard(ctx, sx, sy, sw, sh, now);
    case 5: return screenChat(ctx, sx, sy, sw, sh, seed, now);
    case 6: return screenDesign(ctx, sx, sy, sw, sh, now);
    case 7: return screenDino(ctx, sx, sy, sw, sh, now);
    case 8: return screenSpreadsheet(ctx, sx, sy, sw, sh, now);
    case 9: return screenNyan(ctx, sx, sy, sw, sh, now);
    default: return screenCode(ctx, sx, sy, sw, sh, seed, now);
  }
}

function screenCode(ctx: CanvasRenderingContext2D, sx: number, sy: number, sw: number, sh: number, seed: number, now: number) {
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
  codeTabs(ctx, sx, sy, sw, seed);
  if (Math.floor(now * 2) % 2 === 0) {
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(sx + sw - 5, sy + sh - 4, 1, 3);
  }
}

export function drawIdleScreen(ctx: CanvasRenderingContext2D, sx: number, sy: number, sw: number, sh: number, seed: number, now: number) {
  const v = Math.abs(Math.floor(seed)) % 4;
  if (v === 0) return screenDvd(ctx, sx, sy, sw, sh, seed, now);
  if (v === 1) return screenStars(ctx, sx, sy, sw, sh, now);
  if (v === 2) return screenLock(ctx, sx, sy, sw, sh, now);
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

const PUNE_FMT = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

/** Current time in Pune (IST), whatever the visitor's own time zone. */
export function puneTime() {
  const parts = PUNE_FMT.formatToParts(new Date());
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0) % 24;
  return { h: get("hour"), m: get("minute"), s: get("second") };
}

/** Digital wall clock showing real Pune time; (cx, cy) is its centre. */
export function drawClock(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  const { h, m, s } = puneTime();
  const w = 38 * scale;
  const hh = 16 * scale;
  const x = Math.round(cx - w / 2);
  const y = Math.round(cy - hh / 2);
  ctx.fillStyle = "#1d1622";
  ctx.fillRect(x - 2, y - 2, w + 4, hh + 4);
  ctx.fillStyle = "#6b7280";
  ctx.fillRect(x - 1, y - 1, w + 2, 1);
  ctx.fillStyle = "#06120c";
  ctx.fillRect(x, y, w, hh);
  const pad = (n: number) => String(n).padStart(2, "0");
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${Math.round(11 * scale)}px ui-monospace, Consolas, monospace`;
  const colon = s % 2 === 0 ? ":" : " ";
  ctx.fillStyle = "rgba(34,197,94,0.18)";
  ctx.fillText("88:88", cx, cy + 0.5);
  ctx.shadowColor = "#22c55e";
  ctx.shadowBlur = 4;
  ctx.fillStyle = "#4ade80";
  ctx.fillText(`${pad(h)}${colon}${pad(m)}`, cx, cy + 0.5);
  ctx.shadowBlur = 0;
  ctx.font = `bold ${Math.round(4 * scale)}px ui-monospace, Consolas, monospace`;
  ctx.fillStyle = "#86efac";
  ctx.fillText("IST", x + w - 6 * scale, y + hh - 2.5 * scale);
  ctx.restore();
}

const PUNE_DATE = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "2-digit", month: "short", year: "numeric" });

/** Big digital clock for the reception wall: location, exact time with seconds, and the date in Pune. */
export function drawReceptionClock(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const { h: hr, m, s } = puneTime();
  const pad = (n: number) => String(n).padStart(2, "0");
  ctx.fillStyle = "#1d1622";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#4b5563";
  ctx.fillRect(x - 2, y - 2, w + 4, 1);
  ctx.fillStyle = "#050d09";
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = x + w / 2;
  ctx.font = "bold 7px ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#fbbf24";
  ctx.fillText("◉ PUNE, INDIA", cx, y + 8);
  ctx.font = "bold 20px ui-monospace, Consolas, monospace";
  const colon = s % 2 === 0 ? ":" : " ";
  ctx.fillStyle = "rgba(34,197,94,0.15)";
  ctx.fillText("88:88:88", cx, y + 23);
  ctx.shadowColor = "#22c55e";
  ctx.shadowBlur = 5;
  ctx.fillStyle = "#4ade80";
  ctx.fillText(`${pad(hr)}${colon}${pad(m)}${colon}${pad(s)}`, cx, y + 23);
  ctx.shadowBlur = 0;
  ctx.font = "bold 6px ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#86efac";
  ctx.fillText(`${PUNE_DATE.format(new Date()).toUpperCase()} · IST`, cx, y + h - 6);
  ctx.restore();
}

/** Visitor statistics board for the reception wall (mock analytics). */
export function drawVisitorBoard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, now: number) {
  const v = visitorSnapshot();
  ctx.fillStyle = "#1d1622";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#4b5563";
  ctx.fillRect(x - 2, y - 2, w + 4, 1);
  ctx.fillStyle = "#07101c";
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = "bold 7px ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#7dd3fc";
  ctx.fillText("VISITORS", x + 5, y + 7);
  const pulse = 0.5 + 0.5 * Math.sin(now * 4);
  ctx.fillStyle = `rgba(34,197,94,${0.5 + pulse * 0.5})`;
  ctx.beginPath();
  ctx.arc(x + w - 38, y + 7, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "right";
  ctx.fillStyle = "#4ade80";
  ctx.fillText(`${v.live} LIVE`, x + w - 5, y + 7);
  ctx.textAlign = "left";
  ctx.font = "bold 14px ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(String(v.hits), x + 5, y + 21);
  ctx.fillText(v.total.toLocaleString("en-US"), x + w * 0.36, y + 21);
  ctx.font = "5px ui-monospace, Consolas, monospace";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("HITS TODAY", x + 5, y + 31);
  ctx.fillText("ALL TIME", x + w * 0.36, y + 31);
  const bx = x + w * 0.66;
  const bw = w * 0.3;
  const max = Math.max(...v.week);
  v.week.forEach((n, i) => {
    const bh = Math.max(2, (n / max) * 22);
    ctx.fillStyle = i === 6 ? "#22c55e" : "#8b7fd6";
    ctx.fillRect(Math.round(bx + i * (bw / 7)), Math.round(y + 34 - bh), Math.max(1, Math.round(bw / 7) - 1), Math.round(bh));
  });
  ctx.restore();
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
