/**
 * Map customisation: the player's edits on top of the built-in office layout.
 *
 * The layout arrays in officeLayout are the live map. This module keeps a
 * copy of the defaults, applies the saved edits onto those arrays in place,
 * and saves them to localStorage. Engine and UI call the edit functions, then
 * ask the engine to rebuild its layout.
 */
import type { PoiId, RoomId } from "@/animation/types";
import { FURNITURE, POIS, ROOMS, T, type FurnitureDef, type TileRect } from "./officeLayout";

// Storage key kept from the earlier build so saved map edits survive the migration.
const STORAGE_KEY = "lala-office-map-v1";
const UNDO_LIMIT = 60;

export interface TilePaint {
  /** Floor texture key; makes the tile walkable floor. */
  floor?: string;
  /** Turns the tile into a wall. */
  wall?: boolean;
}

export interface MapEdits {
  version: 1;
  /** The full editable furniture list, or null for the built-in one. */
  furniture: FurnitureDef[] | null;
  rooms: Partial<Record<RoomId, { name?: string; floor?: string }>>;
  /** Per-tile paint, keyed "x,y". */
  tiles: Record<string, TilePaint>;
  /** Interaction spots that moved with their furniture (in tiles). */
  pois: Partial<Record<PoiId, { dx: number; dy: number }>>;
}

const clone = <V>(v: V): V => JSON.parse(JSON.stringify(v)) as V;

const DEFAULT_FURNITURE: FurnitureDef[] = clone(FURNITURE);
const DEFAULT_ROOMS = ROOMS.map((r) => ({ id: r.id, name: r.name, floor: r.floor }));
const DEFAULT_POIS = POIS.map((p) => ({ id: p.id, slots: clone(p.slots), anchor: { ...p.anchor } }));

const empty = (): MapEdits => ({ version: 1, furniture: null, rooms: {}, tiles: {}, pois: {} });

let edits: MapEdits = empty();
let undoStack: string[] = [];
let redoStack: string[] = [];
const listeners = new Set<() => void>();

/** Live tile paint (read by TileMap and StaticLayer). */
export const TILE_PAINT = new Map<string, TilePaint>();

export const tileKey = (x: number, y: number) => `${x},${y}`;

// ---------------------------------------------------------------------------
// apply / persist
// ---------------------------------------------------------------------------

function apply() {
  // saved layouts predate the east wing: add its pieces so the new rooms are never empty
  const saved = edits.furniture?.filter((f) => !/^(cf|sc|gl|au|lg|cb)-/.test(f.id)) ?? null;
  const merged = saved ? [...saved, ...DEFAULT_FURNITURE.filter((f) => /^(au|lg|cb)-/.test(f.id) && !saved.some((s) => s.id === f.id))] : DEFAULT_FURNITURE;
  FURNITURE.splice(0, FURNITURE.length, ...clone(merged));
  for (const room of ROOMS) {
    const d = DEFAULT_ROOMS.find((r) => r.id === room.id)!;
    const o = edits.rooms[room.id];
    room.name = o?.name || d.name;
    room.floor = o?.floor || d.floor;
  }
  for (const poi of POIS) {
    const d = DEFAULT_POIS.find((p) => p.id === poi.id)!;
    const off = edits.pois[poi.id] ?? { dx: 0, dy: 0 };
    poi.slots = d.slots.map((s) => ({ ...s, tx: s.tx + off.dx, ty: s.ty + off.dy }));
    poi.anchor = { x: d.anchor.x + off.dx * T, y: d.anchor.y + off.dy * T };
  }
  TILE_PAINT.clear();
  for (const [k, v] of Object.entries(edits.tiles)) TILE_PAINT.set(k, v);
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(edits));
  } catch {
    /* storage full or blocked: edits stay for this session */
  }
}

function changed() {
  apply();
  save();
  for (const fn of listeners) fn();
}

/** Load the saved map once, before the engine is built. */
export function loadMapEdits() {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MapEdits;
      if (parsed?.version === 1) edits = { ...empty(), ...parsed };
    }
  } catch {
    edits = empty();
  }
  apply();
}

export function subscribeMapEdits(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getMapEdits(): MapEdits {
  return edits;
}

export function hasMapEdits() {
  return !!edits.furniture || Object.keys(edits.rooms).length > 0 || Object.keys(edits.tiles).length > 0;
}

/** Record the current state so the next change can be undone. */
function checkpoint() {
  undoStack.push(JSON.stringify(edits));
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  redoStack = [];
}

export function canUndo() {
  return undoStack.length > 0;
}
export function canRedo() {
  return redoStack.length > 0;
}

export function undo() {
  const prev = undoStack.pop();
  if (!prev) return false;
  redoStack.push(JSON.stringify(edits));
  edits = JSON.parse(prev) as MapEdits;
  changed();
  return true;
}

export function redo() {
  const next = redoStack.pop();
  if (!next) return false;
  undoStack.push(JSON.stringify(edits));
  edits = JSON.parse(next) as MapEdits;
  changed();
  return true;
}

export function resetMap() {
  checkpoint();
  edits = empty();
  changed();
}

export function exportMap(): string {
  return JSON.stringify(edits, null, 2);
}

export function importMap(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as MapEdits;
    if (parsed?.version !== 1) return false;
    checkpoint();
    edits = { ...empty(), ...parsed };
    changed();
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// furniture
// ---------------------------------------------------------------------------

function editableList(): FurnitureDef[] {
  if (!edits.furniture) edits.furniture = clone(DEFAULT_FURNITURE);
  return edits.furniture;
}

export function furnitureById(id: string): FurnitureDef | undefined {
  return FURNITURE.find((f) => f.id === id);
}

/** Start a change that will be applied by a later call (e.g. a drag). */
export function beginChange() {
  checkpoint();
}

const shiftRects = (rects: TileRect[] | undefined, dx: number, dy: number) => rects?.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy }));

/** Move a piece of furniture by whole tiles. Interaction spots follow when it is their only piece. */
export function moveFurniture(id: string, dx: number, dy: number, record = true) {
  if (!dx && !dy) return;
  if (record) checkpoint();
  const list = editableList();
  const f = list.find((i) => i.id === id);
  if (!f) return;
  f.fx += dx * T;
  f.fy += dy * T;
  if (f.sortY !== undefined) f.sortY += dy * T;
  f.blocks = shiftRects(f.blocks, dx, dy);
  if (f.interact?.kind === "poi") {
    const poiId = f.interact.id;
    const owners = list.filter((i) => i.interact?.kind === "poi" && i.interact.id === poiId);
    if (owners.length === 1) {
      const off = edits.pois[poiId] ?? { dx: 0, dy: 0 };
      edits.pois[poiId] = { dx: off.dx + dx, dy: off.dy + dy };
    }
  }
  changed();
}

export function removeFurniture(id: string) {
  checkpoint();
  edits.furniture = editableList().filter((f) => f.id !== id);
  changed();
}

export function updateFurniture(id: string, patch: Partial<Pick<FurnitureDef, "flipX" | "scale">>) {
  checkpoint();
  const f = editableList().find((i) => i.id === id);
  if (!f) return;
  Object.assign(f, patch);
  changed();
}

/** Turn a piece of furniture 90° clockwise; its walking footprint turns with it. */
export function rotateFurniture(id: string) {
  const f = editableList().find((i) => i.id === id);
  if (!f) return;
  checkpoint();
  f.rotation = (((f.rotation ?? 0) + 90) % 360) as FurnitureDef["rotation"];
  const blocks = f.blocks ?? [];
  if (blocks.length) {
    const x0 = Math.min(...blocks.map((b) => b.x));
    const y0 = Math.min(...blocks.map((b) => b.y));
    const x1 = Math.max(...blocks.map((b) => b.x + b.w));
    const y1 = Math.max(...blocks.map((b) => b.y + b.h));
    const w = y1 - y0;
    const h = x1 - x0;
    const cx = (x0 + x1) / 2;
    f.blocks = [{ x: Math.round(cx - w / 2), y: y1 - h, w, h }];
  }
  delete f.sortY;
  changed();
}

export function duplicateFurniture(id: string): string | null {
  const src = editableList().find((f) => f.id === id);
  if (!src) return null;
  checkpoint();
  const copy: FurnitureDef = { ...clone(src), id: newId(src.sprite) };
  delete copy.interact;
  delete copy.tag;
  copy.fx += T;
  copy.blocks = shiftRects(copy.blocks, 1, 0);
  editableList().push(copy);
  changed();
  return copy.id;
}

/** Footprint (in tiles) that blocks walking, from the sprite's visible size. */
export function footprintFor(sprite: string, contentW: number, contentH: number): { w: number; h: number } {
  if (sprite.startsWith("plant.")) return { w: 1, h: 1 };
  const w = Math.max(1, Math.round(contentW / T));
  const h = Math.max(1, Math.min(2, Math.round(contentH / T / 1.6)));
  return { w, h };
}

/** Place a new piece of furniture with its foot on tile (tx, ty). */
export function addFurniture(sprite: string, tx: number, ty: number, size: { w: number; h: number }): string {
  checkpoint();
  const id = newId(sprite);
  const x0 = tx - Math.floor((size.w - 1) / 2);
  const def: FurnitureDef = {
    id,
    sprite,
    fx: (x0 + size.w / 2) * T,
    fy: (ty + 1) * T - 2,
    blocks: [{ x: x0, y: ty - size.h + 1, w: size.w, h: size.h }],
  };
  editableList().push(def);
  changed();
  return id;
}

function newId(sprite: string) {
  return `ed-${sprite.replace(/\W+/g, "-")}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
}

/** Built-in desks and chairs come from workstations and are not editable. */
export function isEditableFurniture(def: FurnitureDef) {
  return !def.tag?.startsWith("desk:") && !def.tag?.startsWith("chair:");
}

// ---------------------------------------------------------------------------
// tiles and rooms
// ---------------------------------------------------------------------------

export type PaintMode = { kind: "floor"; floor: string } | { kind: "wall" } | { kind: "erase" };

/** Paint one tile; returns true if anything changed. Call beginChange() once per stroke. */
export function paintTile(x: number, y: number, mode: PaintMode): boolean {
  const k = tileKey(x, y);
  const cur = edits.tiles[k];
  if (mode.kind === "erase") {
    if (!cur) return false;
    delete edits.tiles[k];
  } else if (mode.kind === "wall") {
    if (cur?.wall) return false;
    edits.tiles[k] = { wall: true };
  } else {
    if (cur?.floor === mode.floor) return false;
    edits.tiles[k] = { floor: mode.floor };
  }
  changed();
  return true;
}

export function updateRoom(id: RoomId, patch: { name?: string; floor?: string }) {
  checkpoint();
  edits.rooms[id] = { ...edits.rooms[id], ...patch };
  changed();
}
