/**
 * Gajanan's Cabin dressing: a "Find me online" social board on the left and a
 * "Hall of Fame" trophy cabinet on the right. Drawn in code; collisions and
 * click targets are the cb-* objects in officeLayout.
 */
import { ACHIEVEMENTS, EMAIL, LINKS } from "@/portfolio/content";
import { T } from "@/engine/world/officeLayout";
import { drawTechLogo } from "./techLogos";

type Ctx = CanvasRenderingContext2D;
const MONO = "ui-monospace, Consolas, 'Courier New', monospace";

const r = (ctx: Ctx, x: number, y: number, w: number, h: number, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

function label(ctx: Ctx, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center") {
  ctx.font = `bold ${size}px ${MONO}`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(s, Math.round(x), Math.round(y));
  ctx.textAlign = "left";
}

function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, rad: number) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** A social-network badge (brand colours, simplified marks). */
function socialLogo(ctx: Ctx, kind: string, x: number, y: number, s: number) {
  if (kind === "github") return drawTechLogo(ctx, "GitHub", x, y, s);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  rrect(ctx, x + 1, y + 1.5, s, s, s * 0.22);
  ctx.fill();
  rrect(ctx, x, y, s, s, s * 0.22);
  ctx.clip();
  if (kind === "linkedin") {
    r(ctx, x, y, s, s, "#0a66c2");
    label(ctx, "in", x + s / 2, y + s * 0.74, s * 0.66, "#ffffff");
  } else if (kind === "portfolio") {
    const g = ctx.createLinearGradient(x, y, x + s, y + s);
    g.addColorStop(0, "#7c3aed");
    g.addColorStop(1, "#ec4899");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.beginPath();
    ctx.arc(x + s / 2, y + s / 2, s * 0.32, 0, Math.PI * 2);
    ctx.ellipse(x + s / 2, y + s / 2, s * 0.13, s * 0.32, 0, 0, Math.PI * 2);
    ctx.moveTo(x + s * 0.18, y + s / 2);
    ctx.lineTo(x + s * 0.82, y + s / 2);
    ctx.stroke();
  } else {
    r(ctx, x, y, s, s, "#ea4335");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + s * 0.18, y + s * 0.28, s * 0.64, s * 0.46);
    ctx.strokeStyle = "#ea4335";
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.18, y + s * 0.3);
    ctx.lineTo(x + s / 2, y + s * 0.54);
    ctx.lineTo(x + s * 0.82, y + s * 0.3);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  rrect(ctx, x + 0.5, y + 0.5, s - 1, s - 1, s * 0.22);
  ctx.stroke();
}

const HANDLE: Record<string, string> = {
  github: "gajananhp13",
  linkedin: "in/gajanan-patange",
  portfolio: "gpatange.vercel.app",
  email: EMAIL.split("@")[0],
};
const SOCIAL_NAME: Record<string, string> = { github: "GITHUB", linkedin: "LINKEDIN", portfolio: "PORTFOLIO", email: "EMAIL" };
const BRAND: Record<string, string> = { github: "#e6edf3", linkedin: "#4c9be8", portfolio: "#c084fc", email: "#f87171" };

// ---- "Find me online" board (tiles 1..3, rows 6.6..9.9)
const SB = { x: 33, y: 212, w: 96, h: 100 };

function drawSocialBoard(ctx: Ctx, seconds: number, lit: boolean) {
  const { x, y, w, h } = SB;
  // base, legs, shadow
  r(ctx, x + 4, y + h + 6, w, 5, "rgba(0,0,0,0.3)");
  r(ctx, x + 10, y + h - 2, 5, 8, "#1e293b");
  r(ctx, x + w - 15, y + h - 2, 5, 8, "#1e293b");
  // frame + panel
  r(ctx, x - 2, y - 2, w + 4, h + 4, "#0b1020");
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, "#16213a");
  bg.addColorStop(1, "#0d1424");
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  const hue = (seconds * 25) % 360;
  ctx.strokeStyle = `hsl(${hue},85%,62%)`;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  // header
  r(ctx, x + 1, y + 1, w - 2, 13, "#1d2b4a");
  label(ctx, "FIND ME ONLINE", x + w / 2, y + 10, 7, "#e2e8f0");
  // live dot
  r(ctx, x + w - 8, y + 5, 3, 3, Math.floor(seconds * 2) % 2 ? "#4ade80" : "#166534");
  // rows
  const items = LINKS.map((l) => l.kind).filter((k) => HANDLE[k]);
  const rowH = 21;
  const active = Math.floor(seconds * 0.6) % items.length;
  items.forEach((kind, i) => {
    const ry = y + 17 + i * rowH;
    if (i === active) {
      ctx.fillStyle = "rgba(125,211,252,0.14)";
      ctx.fillRect(x + 2, ry - 1, w - 4, rowH - 2);
    }
    socialLogo(ctx, kind, x + 5, ry + 1, 16);
    label(ctx, SOCIAL_NAME[kind], x + 25, ry + 8, 6, BRAND[kind], "left");
    label(ctx, HANDLE[kind].slice(0, 19), x + 25, ry + 16, 5, "#94a3b8", "left");
  });
  if (lit) {
    ctx.strokeStyle = "#ffc531";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
  }
}

// ---- "Hall of fame" cabinet (tiles 9..11)
const TC = { x: 290, y: 206, w: 92, h: 108 };

type Tier = "gold" | "silver" | "bronze" | "star" | "medal";
const SHELVES: { id: string; tier: Tier; a: string; b: string }[][] = [
  [
    { id: "win-hawkhacks", tier: "gold", a: "WINNER", b: "HawkHacks" },
    { id: "win-social-good", tier: "gold", a: "WINNER", b: "Social Good" },
  ],
  [
    { id: "mvp-hackathon", tier: "silver", a: "RUNNER-UP", b: "MVP Hack" },
    { id: "mst-newwro", tier: "bronze", a: "2ND RUNNER", b: "MST x Newwro" },
  ],
  [
    { id: "dipex", tier: "star", a: "FINALIST", b: "DIPEX 2025" },
    { id: "interviewbit", tier: "medal", a: "#1 RANK", b: "InterviewBit" },
  ],
];
const TIER: Record<Tier, [string, string]> = {
  gold: ["#fde047", "#ca8a04"],
  silver: ["#e2e8f0", "#94a3b8"],
  bronze: ["#fdba74", "#c2410c"],
  star: ["#a5f3fc", "#0891b2"],
  medal: ["#86efac", "#15803d"],
};

function trophy(ctx: Ctx, tier: Tier, cx: number, by: number, seconds: number, phase: number) {
  const [hi, lo] = TIER[tier];
  if (tier === "gold" || tier === "silver" || tier === "bronze") {
    // cup on a stepped base
    r(ctx, cx - 7, by - 3, 14, 3, "#3b2a1a");
    r(ctx, cx - 5, by - 6, 10, 3, lo);
    r(ctx, cx - 1, by - 10, 2, 4, lo);
    r(ctx, cx - 6, by - 20, 12, 10, hi);
    r(ctx, cx - 6, by - 20, 3, 10, "rgba(255,255,255,0.35)");
    r(ctx, cx + 3, by - 20, 3, 10, lo);
    r(ctx, cx - 8, by - 18, 2, 5, lo);
    r(ctx, cx + 6, by - 18, 2, 5, lo);
    r(ctx, cx - 5, by - 21, 10, 1, "#fff8");
  } else if (tier === "star") {
    r(ctx, cx - 7, by - 3, 14, 3, "#3b2a1a");
    r(ctx, cx - 1, by - 9, 2, 6, lo);
    ctx.fillStyle = hi;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rad = i % 2 ? 4.5 : 10;
      const px = cx + Math.cos(a) * rad;
      const py = by - 17 + Math.sin(a) * rad;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    r(ctx, cx - 7, by - 3, 14, 3, "#3b2a1a");
    // ribbon + medal
    r(ctx, cx - 4, by - 22, 3, 8, "#dc2626");
    r(ctx, cx + 1, by - 22, 3, 8, "#2563eb");
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(cx, by - 11, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lo;
    ctx.beginPath();
    ctx.arc(cx, by - 11, 3.5, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, "1", cx, by - 9, 6, "#fff");
  }
  // twinkle
  const tw = (Math.sin(seconds * 2.4 + phase) + 1) / 2;
  if (tw > 0.8) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(Math.round(cx + 4), Math.round(by - 19), 1, 3);
    ctx.fillRect(Math.round(cx + 3), Math.round(by - 18), 3, 1);
  }
}

function drawTrophyCase(ctx: Ctx, seconds: number, lit: boolean) {
  const { x, y, w, h } = TC;
  r(ctx, x + 3, y + h + 4, w, 5, "rgba(0,0,0,0.3)");
  // wooden carcass
  r(ctx, x - 2, y - 2, w + 4, h + 4, "#4a3322");
  r(ctx, x - 2, y - 2, w + 4, 2, "#7a5a3c");
  // marquee
  r(ctx, x, y, w, 13, "#0b1020");
  const flick = Math.sin(seconds * 13) > 0.97 ? 0.55 : 1;
  ctx.globalAlpha = flick;
  ctx.shadowColor = "#fbbf24";
  ctx.shadowBlur = 5;
  label(ctx, "HALL OF FAME", x + w / 2, y + 10, 7, "#fde68a");
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  // glass interior with shelves
  const bodyY = y + 13;
  const bodyH = h - 13 - 6;
  const bg = ctx.createLinearGradient(0, bodyY, 0, bodyY + bodyH);
  bg.addColorStop(0, "#1c2740");
  bg.addColorStop(1, "#0f1626");
  ctx.fillStyle = bg;
  ctx.fillRect(x + 2, bodyY, w - 4, bodyH);
  const shelfH = bodyH / SHELVES.length;
  SHELVES.forEach((shelf, si) => {
    const sy = bodyY + si * shelfH;
    const by = sy + shelfH - 13;
    // spotlight cone
    const sp = ctx.createLinearGradient(0, sy, 0, by);
    sp.addColorStop(0, "rgba(255,240,180,0.2)");
    sp.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = sp;
    ctx.fillRect(x + 3, sy, w - 6, shelfH - 12);
    shelf.forEach((it, ii) => {
      const cx = x + w * (ii === 0 ? 0.27 : 0.73);
      trophy(ctx, it.tier, cx, by, seconds, si * 2 + ii);
      label(ctx, it.a, cx, by + 5, 4.5, TIER[it.tier][0]);
      label(ctx, it.b, cx, by + 10, 4.5, "#cbd5e1");
    });
    r(ctx, x + 2, sy + shelfH - 2, w - 4, 2, "#6b4f35");
  });
  // glass glare
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  ctx.beginPath();
  ctx.moveTo(x + 6, bodyY);
  ctx.lineTo(x + 24, bodyY);
  ctx.lineTo(x + 8, bodyY + bodyH);
  ctx.lineTo(x + 2, bodyY + bodyH);
  ctx.closePath();
  ctx.fill();
  // plinth with the running total
  r(ctx, x, y + h - 6, w, 6, "#2b1f14");
  label(ctx, `${ACHIEVEMENTS.length} MILESTONES & COUNTING`, x + w / 2, y + h - 1, 4.5, "#fbbf24");
  if (lit) {
    ctx.strokeStyle = "#ffc531";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
  }
}

export function cabinProps(ctx: Ctx, seconds: number, hoverId: string | null): { y: number; draw: () => void }[] {
  return [
    { y: SB.y + SB.h + 7, draw: () => drawSocialBoard(ctx, seconds, hoverId === "socialWall") },
    { y: TC.y + TC.h + 5, draw: () => drawTrophyCase(ctx, seconds, hoverId === "trophyCase") },
  ];
}

void T;
