/**
 * Technology logos drawn in code (no image files): a brand-coloured badge with a simplified mark.
 * Keys are the skill names from portfolio/content.ts.
 */
type Ctx = CanvasRenderingContext2D;

const MONO = "ui-monospace, Consolas, 'Courier New', monospace";

function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx: Ctx, s: string, cx: number, cy: number, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px ${MONO}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, cx, cy + 0.5);
}

function sparkle(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.fill();
}

function hexagon(ctx: Ctx, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

type Logo = { bg: string; mark: (ctx: Ctx, x: number, y: number, s: number) => void };

const LOGOS: Record<string, Logo> = {
  "React.js": {
    bg: "#20232a",
    mark: (ctx, x, y, s) => {
      ctx.strokeStyle = "#61dafb";
      ctx.lineWidth = Math.max(1, s * 0.07);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(x + s / 2, y + s / 2, s * 0.38, s * 0.15, (i * Math.PI) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#61dafb";
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s / 2, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  "Next.js": {
    bg: "#000000",
    mark: (ctx, x, y, s) => {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(1, s * 0.07);
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s / 2, s * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, "N", x + s / 2 - s * 0.02, y + s / 2, s * 0.42, "#fff");
      ctx.strokeStyle = "#000";
      ctx.lineWidth = s * 0.1;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.55, y + s * 0.66);
      ctx.lineTo(x + s * 0.78, y + s * 0.86);
      ctx.stroke();
    },
  },
  JavaScript: { bg: "#f7df1e", mark: (ctx, x, y, s) => text(ctx, "JS", x + s / 2 + s * 0.12, y + s * 0.68, s * 0.46, "#1a1a1a") },
  TypeScript: { bg: "#3178c6", mark: (ctx, x, y, s) => text(ctx, "TS", x + s / 2 + s * 0.12, y + s * 0.68, s * 0.46, "#fff") },
  "Tailwind CSS": {
    bg: "#0f172a",
    mark: (ctx, x, y, s) => {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = s * 0.13;
      ctx.lineCap = "round";
      for (const dy of [0.36, 0.6]) {
        ctx.beginPath();
        ctx.moveTo(x + s * 0.16, y + s * (dy + 0.08));
        ctx.bezierCurveTo(x + s * 0.3, y + s * (dy - 0.14), x + s * 0.42, y + s * (dy - 0.12), x + s * 0.5, y + s * dy);
        ctx.bezierCurveTo(x + s * 0.6, y + s * (dy + 0.14), x + s * 0.72, y + s * (dy + 0.14), x + s * 0.84, y + s * (dy - 0.08));
        ctx.stroke();
      }
      ctx.lineCap = "butt";
    },
  },
  Python: {
    bg: "#1e3a5f",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#3776ab";
      rrect(ctx, x + s * 0.2, y + s * 0.14, s * 0.4, s * 0.44, s * 0.14);
      ctx.fill();
      ctx.fillStyle = "#ffd43b";
      rrect(ctx, x + s * 0.4, y + s * 0.42, s * 0.4, s * 0.44, s * 0.14);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(x + s * 0.34, y + s * 0.27, s * 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e3a5f";
      ctx.beginPath();
      ctx.arc(x + s * 0.66, y + s * 0.73, s * 0.04, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  FastAPI: {
    bg: "#059669",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(x + s * 0.56, y + s * 0.12);
      ctx.lineTo(x + s * 0.26, y + s * 0.54);
      ctx.lineTo(x + s * 0.46, y + s * 0.54);
      ctx.lineTo(x + s * 0.4, y + s * 0.88);
      ctx.lineTo(x + s * 0.74, y + s * 0.42);
      ctx.lineTo(x + s * 0.53, y + s * 0.42);
      ctx.closePath();
      ctx.fill();
    },
  },
  "Node.js": {
    bg: "#1b2a1b",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#5fa04e";
      hexagon(ctx, x + s / 2, y + s / 2, s * 0.4);
      ctx.fill();
      text(ctx, "JS", x + s / 2, y + s / 2, s * 0.3, "#fff");
    },
  },
  "REST APIs": { bg: "#c2410c", mark: (ctx, x, y, s) => text(ctx, "{ }", x + s / 2, y + s / 2, s * 0.5, "#fff") },
  LLMs: {
    bg: "#6d28d9",
    mark: (ctx, x, y, s) => {
      sparkle(ctx, x + s * 0.44, y + s * 0.55, s * 0.34, "#fff");
      sparkle(ctx, x + s * 0.76, y + s * 0.24, s * 0.14, "#fde68a");
    },
  },
  RAG: {
    bg: "#0284c7",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(x + s * 0.2, y + s * 0.16, s * 0.4, s * 0.52);
      ctx.fillStyle = "#0284c7";
      for (let i = 0; i < 3; i++) ctx.fillRect(x + s * 0.27, y + s * (0.26 + i * 0.13), s * 0.26, s * 0.05);
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = s * 0.08;
      ctx.beginPath();
      ctx.arc(x + s * 0.6, y + s * 0.6, s * 0.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + s * 0.7, y + s * 0.7);
      ctx.lineTo(x + s * 0.84, y + s * 0.84);
      ctx.stroke();
    },
  },
  LangChain: {
    bg: "#14532d",
    mark: (ctx, x, y, s) => {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = s * 0.09;
      rrect(ctx, x + s * 0.14, y + s * 0.38, s * 0.42, s * 0.24, s * 0.12);
      ctx.stroke();
      rrect(ctx, x + s * 0.44, y + s * 0.38, s * 0.42, s * 0.24, s * 0.12);
      ctx.stroke();
    },
  },
  "AI agents": {
    bg: "#4c1d95",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#e9d5ff";
      rrect(ctx, x + s * 0.2, y + s * 0.32, s * 0.6, s * 0.46, s * 0.1);
      ctx.fill();
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(x + s * 0.32, y + s * 0.46, s * 0.1, s * 0.12);
      ctx.fillRect(x + s * 0.58, y + s * 0.46, s * 0.1, s * 0.12);
      ctx.fillStyle = "#e9d5ff";
      ctx.fillRect(x + s * 0.47, y + s * 0.18, s * 0.06, s * 0.15);
      ctx.beginPath();
      ctx.arc(x + s * 0.5, y + s * 0.17, s * 0.06, 0, Math.PI * 2);
      ctx.fillStyle = "#fb7185";
      ctx.fill();
    },
  },
  "Generative AI": {
    bg: "#be185d",
    mark: (ctx, x, y, s) => {
      sparkle(ctx, x + s * 0.42, y + s * 0.56, s * 0.3, "#fff");
      sparkle(ctx, x + s * 0.74, y + s * 0.26, s * 0.16, "#fde68a");
      sparkle(ctx, x + s * 0.76, y + s * 0.72, s * 0.1, "#fde68a");
    },
  },
  "AWS S3": {
    bg: "#3f8624",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(x + s * 0.2, y + s * 0.3);
      ctx.lineTo(x + s * 0.8, y + s * 0.3);
      ctx.lineTo(x + s * 0.7, y + s * 0.82);
      ctx.lineTo(x + s * 0.3, y + s * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.3, s * 0.3, s * 0.08, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#d1fae5";
      ctx.fill();
      text(ctx, "S3", x + s / 2, y + s * 0.6, s * 0.26, "#3f8624");
    },
  },
  "AWS EC2": {
    bg: "#c2410c",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(x + s * 0.26, y + s * 0.26, s * 0.48, s * 0.48);
      ctx.fillStyle = "#fff";
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(x + s * (0.32 + i * 0.14), y + s * 0.16, s * 0.05, s * 0.1);
        ctx.fillRect(x + s * (0.32 + i * 0.14), y + s * 0.74, s * 0.05, s * 0.1);
        ctx.fillRect(x + s * 0.16, y + s * (0.32 + i * 0.14), s * 0.1, s * 0.05);
        ctx.fillRect(x + s * 0.74, y + s * (0.32 + i * 0.14), s * 0.1, s * 0.05);
      }
      text(ctx, "EC2", x + s / 2, y + s / 2, s * 0.2, "#c2410c");
    },
  },
  "AWS Bedrock": {
    bg: "#0f766e",
    mark: (ctx, x, y, s) => {
      ctx.strokeStyle = "#ccfbf1";
      ctx.lineWidth = s * 0.07;
      hexagon(ctx, x + s / 2, y + s / 2, s * 0.34);
      ctx.stroke();
      ctx.fillStyle = "#99f6e4";
      hexagon(ctx, x + s / 2, y + s / 2, s * 0.17);
      ctx.fill();
    },
  },
  Git: {
    bg: "#f05032",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#fff";
      ctx.save();
      ctx.translate(x + s / 2, y + s / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-s * 0.26, -s * 0.26, s * 0.52, s * 0.52);
      ctx.restore();
      ctx.fillStyle = "#f05032";
      for (const [dx, dy] of [
        [0.5, 0.36],
        [0.5, 0.6],
        [0.68, 0.5],
      ]) {
        ctx.beginPath();
        ctx.arc(x + s * dx, y + s * dy, s * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#f05032";
      ctx.lineWidth = s * 0.04;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.5, y + s * 0.36);
      ctx.lineTo(x + s * 0.5, y + s * 0.6);
      ctx.moveTo(x + s * 0.5, y + s * 0.42);
      ctx.lineTo(x + s * 0.68, y + s * 0.5);
      ctx.stroke();
    },
  },
  GitHub: {
    bg: "#161b22",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#f0f6fc";
      ctx.beginPath();
      ctx.arc(x + s / 2, y + s * 0.54, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + s * 0.24, y + s * 0.4);
      ctx.lineTo(x + s * 0.24, y + s * 0.16);
      ctx.lineTo(x + s * 0.42, y + s * 0.3);
      ctx.closePath();
      ctx.moveTo(x + s * 0.76, y + s * 0.4);
      ctx.lineTo(x + s * 0.76, y + s * 0.16);
      ctx.lineTo(x + s * 0.58, y + s * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#161b22";
      ctx.fillRect(x + s * 0.38, y + s * 0.5, s * 0.07, s * 0.09);
      ctx.fillRect(x + s * 0.55, y + s * 0.5, s * 0.07, s * 0.09);
    },
  },
  PostgreSQL: {
    bg: "#336791",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(x + s * 0.24, y + s * 0.26, s * 0.52, s * 0.5);
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.76, s * 0.26, s * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + s / 2, y + s * 0.26, s * 0.26, s * 0.09, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#bfdbfe";
      ctx.fill();
      ctx.strokeStyle = "#336791";
      ctx.lineWidth = s * 0.04;
      for (const dy of [0.42, 0.58]) {
        ctx.beginPath();
        ctx.ellipse(x + s / 2, y + s * dy, s * 0.26, s * 0.08, 0, 0, Math.PI);
        ctx.stroke();
      }
    },
  },
  Supabase: {
    bg: "#1c1c1c",
    mark: (ctx, x, y, s) => {
      ctx.fillStyle = "#3ecf8e";
      ctx.beginPath();
      ctx.moveTo(x + s * 0.58, y + s * 0.1);
      ctx.lineTo(x + s * 0.2, y + s * 0.58);
      ctx.lineTo(x + s * 0.48, y + s * 0.58);
      ctx.lineTo(x + s * 0.42, y + s * 0.9);
      ctx.lineTo(x + s * 0.8, y + s * 0.42);
      ctx.lineTo(x + s * 0.52, y + s * 0.42);
      ctx.closePath();
      ctx.fill();
    },
  },
};

/** Short label for the workshop tags. */
export const TECH_LABEL: Record<string, string> = {
  "React.js": "React",
  "Next.js": "Next.js",
  JavaScript: "JS",
  TypeScript: "TS",
  "Tailwind CSS": "TW CSS",
  Python: "Python",
  FastAPI: "FastAPI",
  "Node.js": "Node.js",
  "REST APIs": "REST",
  LLMs: "LLMs",
  RAG: "RAG",
  LangChain: "LChain",
  "AI agents": "Agents",
  "Generative AI": "GenAI",
  "AWS S3": "S3",
  "AWS EC2": "EC2",
  "AWS Bedrock": "Bedrock",
  Git: "Git",
  GitHub: "GitHub",
  PostgreSQL: "PgSQL",
  Supabase: "Supa",
};

/** Draw one logo in the square (x, y, size). */
export function drawTechLogo(ctx: Ctx, name: string, x: number, y: number, size: number) {
  const logo = LOGOS[name];
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  rrect(ctx, x + 1.5, y + 2, size, size, size * 0.22);
  ctx.fill();
  ctx.fillStyle = logo?.bg ?? "#334155";
  rrect(ctx, x, y, size, size, size * 0.22);
  ctx.fill();
  ctx.save();
  rrect(ctx, x, y, size, size, size * 0.22);
  ctx.clip();
  if (logo) logo.mark(ctx, x, y, size);
  else text(ctx, name.slice(0, 2).toUpperCase(), x + size / 2, y + size / 2, size * 0.42, "#fff");
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  rrect(ctx, x + 0.5, y + 0.5, size - 1, size - 1, size * 0.22);
  ctx.stroke();
  ctx.restore();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}
