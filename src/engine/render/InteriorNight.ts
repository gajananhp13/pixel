/** Evening light inside the office: a light map laid over the floor plan after dark. */
import { AMBER, buildLightMap, COOL, WARM, type Light } from "./lighting";
import { FOOT_BLOCKS } from "../world/footprint";
import { ROOMS, T, WALL_BOARDS, WINDOWS, WORLD_H, WORLD_W } from "../world/officeLayout";

/** Rooms lit by their equipment rather than by ceiling lamps. */
const DIM_ROOMS = new Set(["server"]);

function lights(): Light[] {
  const list: Light[] = [];
  for (const room of ROOMS) {
    const r = room.rect;
    // ceiling lamps about every six tiles
    const cols = Math.max(1, Math.round(r.w / 6));
    const rows = Math.max(1, Math.round(r.h / 6));
    const dim = DIM_ROOMS.has(room.id);
    for (let i = 0; i < cols; i++)
      for (let k = 0; k < rows; k++)
        list.push({ x: (r.x + ((i + 0.5) * r.w) / cols) * T, y: (r.y + ((k + 0.5) * r.h) / rows) * T, r: 190, c: dim ? COOL : WARM, a: dim ? 0.3 : 0.62, sy: 0.9 });
  }
  // wall screens light the floor in front of them
  for (const b of WALL_BOARDS) for (const f of [0.25, 0.75]) list.push({ x: b.x + b.w * f, y: b.y + b.h * 0.6, r: 130, c: COOL, a: 0.6 });
  // the entrance glows
  list.push({ x: 33.5 * T, y: 39 * T, r: 170, c: AMBER, a: 0.5 });
  return list;
}

let map: HTMLCanvasElement | null = null;

/** Tint the building's interior by `amount` (0 = day, 1 = night). */
export function drawInteriorNight(ctx: CanvasRenderingContext2D, amount: number) {
  if (amount < 0.01) return;
  map ??= buildLightMap({ x: 0, y: 0, w: WORLD_W, h: WORLD_H }, "#7480c0", lights());
  const k = map.width / WORLD_W;
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = amount;
  ctx.imageSmoothingEnabled = true;
  for (const b of FOOT_BLOCKS) ctx.drawImage(map, b.x * T * k, b.y * T * k, b.w * T * k, b.h * T * k, b.x * T, b.y * T, b.w * T, b.h * T);
  // it is dark behind the windows
  ctx.fillStyle = "#3c4a94";
  for (const w of WINDOWS) ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, w.h - 8);
  ctx.restore();
}
