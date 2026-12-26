/**
 * Pre-renders everything that never moves (floors, walls, windows, rugs,
 * wall decor) into one world-sized canvas, drawn each frame with one call.
 */
import type { Assets } from "../assets/AssetLoader";
import { DOORS, ROOMS, T, WALLS, WINDOWS, WORLD_H, WORLD_W, ROOM_BY_ID } from "../world/officeLayout";

const CAP = "#2a2532";
const CAP_LIGHT = "#3b3445";
const CAP_DARK = "#1b1720";

export function buildStaticLayer(assets: Assets): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  // void
  ctx.fillStyle = "#15121b";
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // floors
  for (const room of ROOMS) {
    const img = assets.get(room.floor);
    const r = room.rect;
    if (img) {
      const pattern = ctx.createPattern(img, "repeat")!;
      ctx.fillStyle = pattern;
    } else {
      ctx.fillStyle = "#3a3340";
    }
    ctx.fillRect(r.x * T, r.y * T, r.w * T, r.h * T);
  }
  // door openings use the dev floor
  const devFloor = assets.get(ROOM_BY_ID.devfloor.floor);
  for (const d of DOORS) {
    if (devFloor) ctx.fillStyle = ctx.createPattern(devFloor, "repeat")!;
    ctx.fillRect(d.tx * T, d.ty * T, T, T);
  }

  // rugs
  drawRug(ctx, 14.4 * T, 16.6 * T, 6.2 * T, 5.6 * T, "#3b4f7a", "#4d649a", "#c9d6f5");
  drawRug(ctx, 35.2 * T, 7.0 * T, 8.6 * T, 6.6 * T, "#6b3f3a", "#84514a", "#e8c9a8");
  drawRug(ctx, 3.3 * T, 20.3 * T, 6.4 * T, 4.4 * T, "#3f6b5c", "#4e8371", "#cfeadf");
  // server room cable tray stripes
  ctx.fillStyle = "rgba(120, 220, 255, 0.07)";
  for (let y = 20; y <= 20; y++) ctx.fillRect(35 * T, y * T + 8, 7 * T, 16);

  // walls: faces
  for (const w of WALLS) {
    if (w.kind !== "face") continue;
    const img = w.texture ? assets.get(w.texture) : undefined;
    const x0 = w.rect.x * T;
    const y0 = w.rect.y * T;
    const width = w.rect.w * T;
    const faceH = w.rect.h * T;
    if (img) {
      for (let x = x0; x < x0 + width; x += 128) {
        const cw = Math.min(128, x0 + width - x);
        ctx.drawImage(img, 0, 32, cw, faceH - 10, x, y0, cw, faceH - 10);
        ctx.drawImage(img, 0, 214, cw, 10, x, y0 + faceH - 10, cw, 10);
      }
    } else {
      ctx.fillStyle = "#cdbfae";
      ctx.fillRect(x0, y0, width, faceH);
    }
    // soft shadow on the floor under the wall
    const g = ctx.createLinearGradient(0, y0 + faceH, 0, y0 + faceH + 14);
    g.addColorStop(0, "rgba(0,0,0,0.28)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0 + faceH, width, 14);
  }

  // windows on the north faces
  for (const win of WINDOWS) {
    const img = assets.get(win.sprite);
    if (!img) continue;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, win.x, win.y, win.w, win.h);
    ctx.restore();
  }

  // wall caps
  for (const w of WALLS) {
    if (w.kind !== "cap") continue;
    const x = w.rect.x * T;
    const y = w.rect.y * T;
    const width = w.rect.w * T;
    const height = w.rect.h * T;
    ctx.fillStyle = CAP;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = CAP_LIGHT;
    ctx.fillRect(x, y, width, 2);
    ctx.fillRect(x, y, 2, height);
    ctx.fillStyle = CAP_DARK;
    ctx.fillRect(x, y + height - 2, width, 2);
    ctx.fillRect(x + width - 2, y, 2, height);
  }
  // re-open the doors through the caps and draw door frames
  for (const d of DOORS) {
    if (devFloor) ctx.fillStyle = ctx.createPattern(devFloor, "repeat")!;
    ctx.fillRect(d.tx * T, d.ty * T, T, T);
  }
  const doorPairs = [
    { tx: 12, ty: 11 },
    { tx: 12, ty: 23 },
    { tx: 33, ty: 11 },
    { tx: 33, ty: 23 },
  ];
  for (const d of doorPairs) {
    const x = d.tx * T;
    const y = d.ty * T;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(x + 2, y, T - 4, 2 * T);
    ctx.fillStyle = "#4a3f55";
    ctx.fillRect(x, y - 4, T, 4);
    ctx.fillRect(x, y + 2 * T, T, 4);
  }

  // dev floor wall decor: clock frame placeholder is dynamic; add frames
  const frameDark = assets.get("obj.frame-dark");
  const frameLight = assets.get("obj.frame-light");
  const frameWide = assets.get("obj.frame-wide");
  if (frameLight) ctx.drawImage(frameLight, 34 * T + 2, 1 * T + 20);
  if (frameDark) ctx.drawImage(frameDark, 2 * T + 6, 15 * T + 14);
  if (frameWide) ctx.drawImage(frameWide, 9 * T, 15 * T + 2);
  if (frameDark) ctx.drawImage(frameDark, 38 * T, 15 * T + 14);

  // review room checklist whiteboard (static)
  drawChecklist(ctx, 8 * T + 8, 1 * T + 12, 3 * T, 66);

  return canvas;
}

function drawRug(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, inner: string, line: string) {
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(x + 3, y + 4, w, h);
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = inner;
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  ctx.strokeStyle = line;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  ctx.globalAlpha = 1;
  // tassels
  ctx.fillStyle = line;
  for (let tx = x + 4; tx < x + w - 2; tx += 6) {
    ctx.fillRect(tx, y - 3, 2, 3);
    ctx.fillRect(tx, y + h, 2, 3);
  }
}

function drawChecklist(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = "#8c8f99";
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = "#f4f6fa";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#3b82f6";
  ctx.font = "bold 8px ui-monospace, Consolas, monospace";
  ctx.fillText("REVIEW", x + 6, y + 11);
  const items = ["tests pass", "docs", "no secrets", "small diff"];
  ctx.font = "7px ui-monospace, Consolas, monospace";
  items.forEach((t, i) => {
    const ly = y + 22 + i * 11;
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(x + 6, ly - 5, 5, 5);
    ctx.fillStyle = "#334155";
    ctx.fillText(t, x + 15, ly);
  });
  ctx.fillStyle = "#9ca3af";
  ctx.fillRect(x + w - 18, y + h - 4, 14, 3);
}
