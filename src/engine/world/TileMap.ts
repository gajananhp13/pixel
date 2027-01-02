import { COLS, DOORS, FURNITURE, MAIN_ENTRANCE, ROOMS, ROWS, T, WALLS, workstationFurniture, type FurnitureDef } from "./officeLayout";
import { inBuilding } from "./footprint";
import { outdoorWalkable } from "./outdoorMap";
import { TILE_PAINT } from "./mapEdits";

/** Walkability grid derived from rooms, walls and furniture footprints. */
export class TileMap {
  readonly cols = COLS;
  readonly rows = ROWS;
  private walkable = new Uint8Array(COLS * ROWS);
  /** Wall tiles only (furniture excluded): used for line-of-sight checks. */
  private wall = new Uint8Array(COLS * ROWS);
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
    this.wall.fill(0);
    for (let i = 0; i < this.wall.length; i++) this.wall[i] = this.walkable[i] ? 0 : 1;
    this.furniture = [...FURNITURE, ...workstationFurniture()];
    for (const item of this.furniture) {
      for (const b of item.blocks ?? []) this.fill(b.x, b.y, b.w, b.h, 0);
    }
  }

  isWalkable(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
    return this.walkable[ty * COLS + tx] === 1;
  }

  /** Walkability for the player: the whole world, including the main entrance and the neighbourhood outside. */
  isWalkableWorld(tx: number, ty: number, fx = 0.5, fy = 0.5): boolean {
    if (inBuilding(tx, ty)) {
      const e = MAIN_ENTRANCE;
      if (ty === e.ty && tx >= e.tx && tx < e.tx + e.w) return true;
      return this.isWalkable(tx, ty);
    }
    return outdoorWalkable(tx, ty, fx, fy);
  }

  /** Is (tx, ty) a wall or outside the office (furniture does not count)? */
  isWall(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
    return this.wall[ty * COLS + tx] === 1;
  }

  /** True when no wall sits on the straight line between two px points. */
  clearLine(x0: number, y0: number, x1: number, y1: number): boolean {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (this.isWall(Math.floor((x0 + (x1 - x0) * t) / 32), Math.floor((y0 + (y1 - y0) * t) / 32))) return false;
    }
    return true;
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
