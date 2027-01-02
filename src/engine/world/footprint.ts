import { COLS, ROWS } from "./officeLayout";

/** The building's footprint as three blocks (tiles): west wing, main block, east wing. */
export const FOOT_BLOCKS = [
  { x: 0, y: 0, w: 21, h: 29 },
  { x: 21, y: 0, w: 25, h: ROWS },
  { x: 46, y: 0, w: COLS - 46, h: 35 },
];

export function inBuilding(tx: number, ty: number): boolean {
  return FOOT_BLOCKS.some((b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h);
}
