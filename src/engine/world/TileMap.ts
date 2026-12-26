import { COLS, DOORS, FURNITURE, ROOMS, ROWS, T, WALLS, workstationFurniture, type FurnitureDef } from "./officeLayout";
import { TILE_PAINT } from "./mapEdits";

/** Walkability grid derived from rooms, walls and furniture footprints. */
export class TileMap {
  readonly cols = COLS;
  readonly rows = ROWS;
  private walkable = new Uint8Array(COLS * ROWS);
  furniture: FurnitureDef[] = [];

  constructor() {
    this.rebuild();
  }

  /** Recompute walkability from the (possibly edited) layout. */
  rebuild() {
    this.walkable.fill(0);
    for (const room of ROOMS) this.fill(room.rect.x, room.rect.y, room.rect.w, room.rect.h, 1);
    for (const d of DOORS) this.set(d.tx, d.ty, 1);
    for (const w of WALLS) this.fill(w.rect.x, w.rect.y, w.rect.w, w.rect.h, 0);
    for (const d of DOORS) this.set(d.tx, d.ty, 1);
    for (const [k, paint] of TILE_PAINT) {
      const [x, y] = k.split(",").map(Number);
      this.set(x, y, paint.wall ? 0 : 1);
    }
    this.furniture = [...FURNITURE, ...workstationFurniture()];
    for (const item of this.furniture) {
      for (const b of item.blocks ?? []) this.fill(b.x, b.y, b.w, b.h, 0);
    }
  }

  isWalkable(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
    return this.walkable[ty * COLS + tx] === 1;
  }

  /** Nearest walkable tile to (tx, ty) using a ring search. */
  nearestWalkable(tx: number, ty: number): { tx: number; ty: number } {
    if (this.isWalkable(tx, ty)) return { tx, ty };
    for (let r = 1; r < 12; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (this.isWalkable(tx + dx, ty + dy)) return { tx: tx + dx, ty: ty + dy };
        }
      }
    }
    return { tx, ty };
  }

  tileOf(px: number, py: number) {
    return { tx: Math.floor(px / T), ty: Math.floor(py / T) };
  }

  private set(tx: number, ty: number, v: number) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return;
    this.walkable[ty * COLS + tx] = v;
  }

  private fill(x: number, y: number, w: number, h: number, v: number) {
    for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) this.set(tx, ty, v);
  }
}
