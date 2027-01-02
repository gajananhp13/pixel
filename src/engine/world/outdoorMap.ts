import { COLS, ROWS } from "./officeLayout";
import { OUT_MX, OUT_MY, riverCourse, ROAD_ROWS } from "../render/Outdoor";
import { getOutObjects } from "./outdoorEdits";

const SOLID: { x: number; y: number; w: number; h: number }[] = [
  { x: COLS + 4.5, y: 0.5, w: 11, h: 24.5 }, // IT park
  { x: COLS + 4, y: 27, w: 12, h: 14 }, // car park
  { x: 8, y: ROAD_ROWS.y1 + 1, w: 22, h: 10 }, // wada gate
  { x: 37, y: ROAD_ROWS.y1 + 1, w: 10, h: 7 }, // chai tapri
];

/** Can the player stand on this tile outside the building? (grass, paths and road; not water, trees or buildings) */
export function outdoorWalkable(tx: number, ty: number, fx = 0.5, fy = 0.5): boolean {
  if (tx < -OUT_MX + 3 || tx > COLS + OUT_MX - 3 || ty < -8 || ty > ROWS + OUT_MY - 3) return false;
  const x = tx + fx;
  const y = ty + fy;
  for (const r of SOLID) if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return false;
  // river (the bridge keeps the road crossing open)
  if (!(y >= ROAD_ROWS.y0 - 1 && y <= ROAD_ROWS.y1 + 1)) {
    const { cx, half } = riverCourse(y * 32);
    if (Math.abs(x * 32 - cx) < half - 6) return false;
  }
  // tree trunks
  for (const o of getOutObjects()) {
    if (o.type !== "tree") continue;
    if (Math.abs(x - o.x) < 0.42 && y > o.y - 0.5 && y < o.y + 0.25) return false;
  }
  return true;
}
