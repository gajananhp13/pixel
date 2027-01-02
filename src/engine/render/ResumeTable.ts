/** Reception: a table with a stack of resumes. Click it to read the PDF. */
import { T } from "../world/officeLayout";

const r = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

export function resumeTableProps(ctx: CanvasRenderingContext2D, seconds: number, hoverId: string | null): { y: number; draw: () => void }[] {
  return [
    {
      y: 36.5 * T,
      draw: () => {
        const x = 24 * T;
        const y = 34 * T;
        const lit = hoverId === "resumeTable";
        if (lit) {
          ctx.strokeStyle = "#ffc531";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, 3 * T - 4, 2 * T - 6);
        }
        // loose sheets fanned out
        const sheets: [number, number, string][] = [[8, 12, "#f1f5f9"], [26, 8, "#e2e8f0"], [60, 14, "#f8fafc"]];
        sheets.forEach(([dx, dy, c], i) => {
          r(ctx, x + dx + 2, y + dy + 2, 22, 28, "rgba(0,0,0,0.22)");
          r(ctx, x + dx, y + dy, 22, 28, c);
          for (let l = 0; l < 5; l++) r(ctx, x + dx + 3, y + dy + 5 + l * 4, i === 1 ? 10 + (l % 2) * 6 : 16, 1, "#94a3b8");
        });
        // the main stack with a resume on top
        const sx = x + 32;
        const sy = y + 20;
        for (let i = 0; i < 4; i++) r(ctx, sx + 1, sy + 26 - i, 26, 3, i % 2 ? "#e2e8f0" : "#cbd5e1");
        r(ctx, sx, sy - 6, 26, 30, "#ffffff");
        r(ctx, sx, sy - 6, 26, 1, "#d1d5db");
        r(ctx, sx + 5, sy - 3, 16, 2, "#1f2937"); // name
        r(ctx, sx + 4, sy + 1, 18, 1, "#9ca3af");
        for (let l = 0; l < 6; l++) {
          r(ctx, sx + 3, sy + 5 + l * 3, 20, 1, "#cbd5e1");
          if (l % 3 === 0) r(ctx, sx + 3, sy + 4 + l * 3, 8, 1, "#475569");
        }
        // pen
        r(ctx, x + 82, y + 34, 12, 2, "#2563eb");
        r(ctx, x + 94, y + 34, 2, 2, "#1e293b");
        // "take one" sticky note
        r(ctx, x + 2, y + 2, 16, 14, "#fde047");
        r(ctx, x + 4, y + 5, 12, 1, "#a16207");
        r(ctx, x + 4, y + 8, 9, 1, "#a16207");
        r(ctx, x + 4, y + 11, 11, 1, "#a16207");
        // bobbing arrow so it reads as clickable
        const b = Math.round(Math.sin(seconds * 3) * 2);
        ctx.fillStyle = "#ffc531";
        ctx.fillRect(x + 42, y - 12 + b, 6, 2);
        ctx.fillRect(x + 43, y - 10 + b, 4, 2);
        ctx.fillRect(x + 44, y - 8 + b, 2, 2);
      },
    },
  ];
}
