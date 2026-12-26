/**
 * The office map: rooms, walls, furniture, workstations and points of interest.
 * Pure data, measured in tiles (T = 32px) unless a field says px.
 */
import type { Dir, PoiId, RoomId } from "@/animation/types";

export const T = 32;
export const COLS = 46;
export const ROWS = 29;
export const WORLD_W = COLS * T;
export const WORLD_H = ROWS * T;

export interface TileRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoomDef {
  id: RoomId;
  name: string;
  description: string;
  rect: TileRect;
  floor: string;
  accent: string;
  /** Floor label position (px). */
  label: { x: number; y: number };
}

export interface WallDef {
  rect: TileRect;
  kind: "cap" | "face";
  texture?: string;
}

export interface FurnitureDef {
  id: string;
  sprite: string;
  /** Foot point (px): bottom-center of the sprite's visible content. */
  fx: number;
  fy: number;
  flipX?: boolean;
  /** Draw scale (default 1). */
  scale?: number;
  blocks?: TileRect[];
  /** Custom depth (px). Defaults to the foot y. */
  sortY?: number;
  /** Drawn into the static floor layer instead of the depth-sorted pass. */
  flat?: boolean;
  /** Clicking it opens this point of interest or room. */
  interact?: { kind: "poi"; id: PoiId } | { kind: "room"; id: RoomId };
  tag?: string;
}

export interface Workstation {
  id: string;
  /** Desk top-left tile. Desks are 2x2 tiles. */
  tx: number;
  ty: number;
  /** Direction the seated developer faces. */
  facing: "up" | "down";
  /** Walkable tile the developer walks to before sitting down. */
  approach: { tx: number; ty: number };
  /** Seated anchor point (px). */
  seat: { x: number; y: number };
}

export interface PoiSlot {
  tx: number;
  ty: number;
  face: Dir;
}

export interface PoiDef {
  id: PoiId;
  name: string;
  room: RoomId;
  slots: PoiSlot[];
  /** px point used for effects, highlight and camera focus. */
  anchor: { x: number; y: number };
  description: string;
}

export interface WallBoardDef {
  id: "branchBoard" | "activityBoard" | "issueBoard" | "pipelineScreen" | "reviewChecklist";
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WindowDef {
  sprite: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------

export const ROOMS: RoomDef[] = [
  {
    id: "review",
    name: "Code Review Room",
    description: "Pull requests are presented on the big screen and discussed around the table.",
    rect: { x: 1, y: 4, w: 11, h: 10 },
    floor: "floor.tile-gray",
    accent: "#a78bfa",
    label: { x: 6.5 * T, y: 13.4 * T },
  },
  {
    id: "devfloor",
    name: "Dev Floor",
    description: "Open-plan engineering floor with workstations, the main branch board and the activity board.",
    rect: { x: 13, y: 4, w: 20, h: 24 },
    floor: "floor.wood-light",
    accent: "#60a5fa",
    label: { x: 23 * T, y: 15.2 * T },
  },
  {
    id: "meeting",
    name: "Meeting Room",
    description: "Stand-ups, planning and the issue board.",
    rect: { x: 34, y: 4, w: 11, h: 10 },
    floor: "floor.wood-warm",
    accent: "#fbbf24",
    label: { x: 39.5 * T, y: 13.4 * T },
  },
  {
    id: "lounge",
    name: "Lounge",
    description: "Coffee, snacks and a foosball table.",
    rect: { x: 1, y: 17, w: 11, h: 11 },
    floor: "floor.tile-cream",
    accent: "#f472b6",
    label: { x: 6.5 * T, y: 27.4 * T },
  },
  {
    id: "server",
    name: "Server Room",
    description: "Build runners and deployment servers. CI/CD status shows here.",
    rect: { x: 34, y: 17, w: 11, h: 11 },
    floor: "floor.server-grid",
    accent: "#34d399",
    label: { x: 39.5 * T, y: 27.4 * T },
  },
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r])) as Record<RoomId, RoomDef>;

/** Door openings in the vertical walls (floor tiles using the dev floor texture). */
export const DOORS: { tx: number; ty: number }[] = [
  { tx: 12, ty: 11 },
  { tx: 12, ty: 12 },
  { tx: 12, ty: 23 },
  { tx: 12, ty: 24 },
  { tx: 33, ty: 11 },
  { tx: 33, ty: 12 },
  { tx: 33, ty: 23 },
  { tx: 33, ty: 24 },
];

// ---------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------

export const WALLS: WallDef[] = [
  // north exterior wall: cap + 3-tile faces
  { rect: { x: 0, y: 0, w: COLS, h: 1 }, kind: "cap" },
  { rect: { x: 1, y: 1, w: 11, h: 3 }, kind: "face", texture: "wall.gray" },
  { rect: { x: 13, y: 1, w: 20, h: 3 }, kind: "face", texture: "wall.cream" },
  { rect: { x: 34, y: 1, w: 11, h: 3 }, kind: "face", texture: "wall.taupe" },
  // exterior sides and bottom
  { rect: { x: 0, y: 0, w: 1, h: ROWS }, kind: "cap" },
  { rect: { x: COLS - 1, y: 0, w: 1, h: ROWS }, kind: "cap" },
  { rect: { x: 0, y: ROWS - 1, w: COLS, h: 1 }, kind: "cap" },
  // west partition (col 12) with two doors
  { rect: { x: 12, y: 0, w: 1, h: 11 }, kind: "cap" },
  { rect: { x: 12, y: 13, w: 1, h: 10 }, kind: "cap" },
  { rect: { x: 12, y: 25, w: 1, h: 3 }, kind: "cap" },
  // east partition (col 33) with two doors
  { rect: { x: 33, y: 0, w: 1, h: 11 }, kind: "cap" },
  { rect: { x: 33, y: 13, w: 1, h: 10 }, kind: "cap" },
  { rect: { x: 33, y: 25, w: 1, h: 3 }, kind: "cap" },
  // horizontal walls between upper and lower side rooms
  { rect: { x: 1, y: 14, w: 11, h: 1 }, kind: "cap" },
  { rect: { x: 1, y: 15, w: 11, h: 2 }, kind: "face", texture: "wall.mint" },
  { rect: { x: 34, y: 14, w: 11, h: 1 }, kind: "cap" },
  { rect: { x: 34, y: 15, w: 11, h: 2 }, kind: "face", texture: "wall.navy-brick" },
];

export const WINDOWS: WindowDef[] = [
  { sprite: "win.city-1", x: 13 * T + 6, y: 1 * T + 6, w: 84, h: 70 },
  { sprite: "win.city-tall", x: 31 * T + 8, y: 1 * T + 2, w: 48, h: 80 },
  { sprite: "win.park", x: 1 * T + 120, y: 1 * T + 2, w: 64, h: 80 },
  { sprite: "win.city-3", x: 40 * T + 20, y: 1 * T + 6, w: 84, h: 70 },
];

export const WALL_BOARDS: WallBoardDef[] = [
  { id: "branchBoard", x: 16 * T + 4, y: 1 * T + 6, w: 7 * T - 8, h: 78 },
  { id: "activityBoard", x: 24 * T + 4, y: 1 * T + 6, w: 7 * T - 8, h: 78 },
  { id: "issueBoard", x: 35 * T, y: 1 * T + 8, w: 5 * T + 8, h: 74 },
  { id: "pipelineScreen", x: 41 * T + 8, y: 15 * T + 6, w: 3 * T + 16, h: 50 },
  { id: "reviewChecklist", x: 8 * T + 8, y: 1 * T + 12, w: 3 * T, h: 66 },
];

// ---------------------------------------------------------------------------
// Workstations
// ---------------------------------------------------------------------------

const DESK_COLS = [15, 17, 19, 24, 26, 28];

export const WORKSTATIONS: Workstation[] = [
  // Row A: developers face the wall (we see their screens)
  ...DESK_COLS.map((tx, i) => ({
    id: `desk-a${i + 1}`,
    tx,
    ty: 6,
    facing: "up" as const,
    approach: { tx: tx + 1, ty: 9 },
    seat: { x: tx * T + 40, y: 6 * T + 76 },
  })),
  // Row B: developers face the room (we see their faces)
  ...DESK_COLS.map((tx, i) => ({
    id: `desk-b${i + 1}`,
    tx,
    ty: 12,
    facing: "down" as const,
    approach: { tx: tx + 1, ty: 10 },
    seat: { x: tx * T + 40, y: 12 * T + 20 },
  })),
];

export const WORKSTATION_BY_ID = Object.fromEntries(WORKSTATIONS.map((w) => [w.id, w]));

// ---------------------------------------------------------------------------
// Points of interest
// ---------------------------------------------------------------------------

export const POIS: PoiDef[] = [
  {
    id: "branchBoard",
    name: "Main Branch Board",
    room: "devfloor",
    slots: [
      { tx: 19, ty: 4, face: "up" },
      { tx: 18, ty: 4, face: "up" },
      { tx: 20, ty: 4, face: "up" },
      { tx: 17, ty: 5, face: "up" },
      { tx: 21, ty: 5, face: "up" },
    ],
    anchor: { x: 19.5 * T, y: 2.5 * T },
    description: "Live graph of commits on main and merging feature branches.",
  },
  {
    id: "activityBoard",
    name: "GitHub Activity Board",
    room: "devfloor",
    slots: [
      { tx: 27, ty: 4, face: "up" },
      { tx: 26, ty: 4, face: "up" },
      { tx: 28, ty: 4, face: "up" },
    ],
    anchor: { x: 27.5 * T, y: 2.5 * T },
    description: "Scrolling list of the most recent repository events.",
  },
  {
    id: "reviewScreen",
    name: "Review Screen",
    room: "review",
    slots: [
      { tx: 6, ty: 8, face: "up" },
      { tx: 5, ty: 8, face: "up" },
      { tx: 7, ty: 8, face: "up" },
      { tx: 4, ty: 8, face: "up" },
    ],
    anchor: { x: 6.5 * T, y: 5 * T },
    description: "Shows the pull request currently under review.",
  },
  {
    id: "reviewTable",
    name: "Review Table",
    room: "review",
    slots: [
      { tx: 4, ty: 11, face: "right" },
      { tx: 8, ty: 11, face: "left" },
      { tx: 6, ty: 12, face: "up" },
      { tx: 5, ty: 12, face: "up" },
    ],
    anchor: { x: 6.5 * T, y: 10.5 * T },
    description: "Where authors and reviewers discuss changes.",
  },
  {
    id: "issueBoard",
    name: "Issue Board",
    room: "meeting",
    slots: [
      { tx: 37, ty: 4, face: "up" },
      { tx: 38, ty: 4, face: "up" },
      { tx: 36, ty: 4, face: "up" },
      { tx: 39, ty: 4, face: "up" },
    ],
    anchor: { x: 37.6 * T, y: 2.4 * T },
    description: "Every open issue is pinned here as a sticky note.",
  },
  {
    id: "meetingSofa",
    name: "Meeting Sofa",
    room: "meeting",
    slots: [
      { tx: 37, ty: 12, face: "up" },
      { tx: 41, ty: 12, face: "up" },
      { tx: 39, ty: 13, face: "up" },
      { tx: 35, ty: 12, face: "right" },
      { tx: 43, ty: 12, face: "left" },
    ],
    anchor: { x: 39.5 * T, y: 9.5 * T },
    description: "Planning and stand-up spot.",
  },
  {
    id: "serverRacks",
    name: "Build Servers",
    room: "server",
    slots: [
      { tx: 38, ty: 20, face: "up" },
      { tx: 37, ty: 20, face: "down" },
      { tx: 40, ty: 20, face: "up" },
    ],
    anchor: { x: 38.5 * T, y: 19.5 * T },
    description: "CI runners. They flash red when a workflow fails.",
  },
  {
    id: "serverConsole",
    name: "Ops Console",
    room: "server",
    slots: [
      { tx: 43, ty: 26, face: "up" },
      { tx: 42, ty: 26, face: "up" },
    ],
    anchor: { x: 43 * T, y: 24.5 * T },
    description: "Deployment logs and pipeline controls.",
  },
  {
    id: "coffee",
    name: "Water & Coffee",
    room: "lounge",
    slots: [
      { tx: 7, ty: 19, face: "up" },
      { tx: 6, ty: 19, face: "up" },
      { tx: 8, ty: 19, face: "up" },
      { tx: 5, ty: 19, face: "up" },
    ],
    anchor: { x: 7.5 * T, y: 18 * T },
    description: "Refill station.",
  },
  {
    id: "lounge",
    name: "Lounge Table",
    room: "lounge",
    slots: [
      { tx: 4, ty: 21, face: "right" },
      { tx: 9, ty: 21, face: "left" },
      { tx: 6, ty: 24, face: "up" },
      { tx: 7, ty: 24, face: "up" },
    ],
    anchor: { x: 6.5 * T, y: 22 * T },
    description: "Casual chats.",
  },
  {
    id: "huddle",
    name: "Huddle Table",
    room: "devfloor",
    slots: [
      { tx: 15, ty: 19, face: "right" },
      { tx: 19, ty: 19, face: "left" },
      { tx: 17, ty: 21, face: "up" },
      { tx: 16, ty: 17, face: "down" },
      { tx: 18, ty: 17, face: "down" },
    ],
    anchor: { x: 17.5 * T, y: 19 * T },
    description: "Quick design discussions and pairing.",
  },
  {
    id: "pairing",
    name: "Pairing Station",
    room: "devfloor",
    slots: [
      { tx: 24, ty: 18, face: "up" },
      { tx: 25, ty: 18, face: "up" },
      { tx: 28, ty: 18, face: "up" },
      { tx: 29, ty: 18, face: "up" },
    ],
    anchor: { x: 27 * T, y: 17 * T },
    description: "Two shared desks for pair programming.",
  },
  {
    id: "aiTerminal",
    name: "AI Assistant Terminal",
    room: "devfloor",
    slots: [{ tx: 31, ty: 19, face: "up" }],
    anchor: { x: 31.5 * T, y: 17 * T },
    description: "Placeholder for the Phase 3 AI developer assistant.",
  },
];

export const POI_BY_ID = Object.fromEntries(POIS.map((p) => [p.id, p])) as Record<PoiId, PoiDef>;

// ---------------------------------------------------------------------------
// Furniture (foot points in px)
// ---------------------------------------------------------------------------

const f = (tx: number, ty: number) => ({ fx: tx * T, fy: ty * T });

export const FURNITURE: FurnitureDef[] = [
  // ---- Code review room
  { id: "rv-bookcase", sprite: "fur.bookcase-tall", fx: 2.5 * T, fy: 5.9 * T, blocks: [{ x: 1, y: 4, w: 3, h: 2 }] },
  { id: "rv-tv", sprite: "fur.tv-stand", fx: 6.5 * T, fy: 7.7 * T, blocks: [{ x: 5, y: 6, w: 3, h: 2 }], interact: { kind: "poi", id: "reviewScreen" }, tag: "review-tv" },
  { id: "rv-table", sprite: "fur.glass-table", fx: 6.5 * T, fy: 11.55 * T, blocks: [{ x: 5, y: 10, w: 3, h: 2 }], interact: { kind: "poi", id: "reviewTable" } },
  { id: "rv-chair-l", sprite: "obj.chair-side", ...f(4.5, 11.3) },
  { id: "rv-chair-r", sprite: "obj.chair-side", ...f(8.5, 11.3), flipX: true },
  { id: "rv-plant-1", sprite: "obj.plant-snake", ...f(10.5, 5.6), blocks: [{ x: 10, y: 4, w: 1, h: 2 }] },
  { id: "rv-sideboard", sprite: "fur.sideboard", fx: 3 * T, fy: 13.9 * T, blocks: [{ x: 1, y: 12, w: 4, h: 2 }] },
  { id: "rv-plant-2", sprite: "plant.12", ...f(10.5, 13.9), blocks: [{ x: 10, y: 13, w: 1, h: 1 }] },

  // ---- Dev floor: decor
  { id: "df-plant-nw", sprite: "plant.03", ...f(13.5, 5.9), blocks: [{ x: 13, y: 5, w: 1, h: 1 }] },
  { id: "df-plant-ne", sprite: "plant.08", ...f(32.5, 5.9), blocks: [{ x: 32, y: 5, w: 1, h: 1 }] },
  { id: "df-cooler", sprite: "obj.water-cooler", ...f(22.5, 5.9), blocks: [{ x: 22, y: 5, w: 1, h: 1 }] },
  { id: "df-trash", sprite: "obj.trash", ...f(23.5, 5.9) },
  { id: "df-plant-mid-1", sprite: "plant.17", ...f(21.5, 13.95), blocks: [{ x: 21, y: 13, w: 1, h: 1 }] },
  { id: "df-plant-mid-2", sprite: "plant.21", ...f(22.5, 13.95), blocks: [{ x: 22, y: 13, w: 1, h: 1 }] },
  { id: "df-printer", sprite: "obj.printer", ...f(13.5, 13.9), blocks: [{ x: 13, y: 13, w: 1, h: 1 }] },
  { id: "df-extinguisher", sprite: "obj.extinguisher", ...f(32.5, 13.9) },
  // huddle area
  { id: "df-huddle-table", sprite: "fur.glass-table", fx: 17.5 * T, fy: 20.4 * T, blocks: [{ x: 16, y: 18, w: 3, h: 2 }], interact: { kind: "poi", id: "huddle" } },
  { id: "df-stool-1", sprite: "fur.stool-cyan", ...f(15.5, 20.1) },
  { id: "df-stool-2", sprite: "fur.stool-orange", ...f(19.5, 20.1) },
  { id: "df-stool-3", sprite: "fur.stool-cyan", ...f(17.5, 21.95) },
  // pairing station
  { id: "df-pair-desk-1", sprite: "fur.long-desk-oak", fx: 25 * T, fy: 17.95 * T, blocks: [{ x: 23, y: 16, w: 4, h: 2 }], interact: { kind: "poi", id: "pairing" }, tag: "pair-desk" },
  { id: "df-pair-desk-2", sprite: "fur.long-desk-oak", fx: 29 * T, fy: 17.95 * T, blocks: [{ x: 27, y: 16, w: 4, h: 2 }], interact: { kind: "poi", id: "pairing" }, tag: "pair-desk" },
  // lower floor decor
  { id: "df-bookcase-low", sprite: "fur.bookcase-low", fx: 15 * T, fy: 27.95 * T, blocks: [{ x: 13, y: 26, w: 3, h: 2 }] },
  { id: "df-display", sprite: "fur.display-shelf", fx: 17.5 * T, fy: 27.95 * T, blocks: [{ x: 16, y: 26, w: 3, h: 2 }] },
  { id: "df-lockers", sprite: "fur.lockers", fx: 21 * T, fy: 27.95 * T, blocks: [{ x: 19, y: 26, w: 4, h: 2 }] },
  { id: "df-plant-s1", sprite: "plant.26", ...f(23.5, 27.9), blocks: [{ x: 23, y: 27, w: 1, h: 1 }] },
  { id: "df-sofa", sprite: "obj.sofa-blue", fx: 28.7 * T, fy: 27.85 * T, blocks: [{ x: 27, y: 26, w: 4, h: 2 }] },
  { id: "df-plant-s2", sprite: "plant.31", ...f(32.5, 27.9), blocks: [{ x: 32, y: 27, w: 1, h: 1 }] },
  { id: "df-plant-s3", sprite: "plant.38", ...f(25.5, 27.9), blocks: [{ x: 25, y: 27, w: 1, h: 1 }] },
  { id: "df-bench", sprite: "obj.bench", ...f(28.5, 23.9) },
  { id: "df-plant-w", sprite: "plant.44", ...f(13.5, 21.9), blocks: [{ x: 13, y: 21, w: 1, h: 1 }] },

  // ---- Meeting room
  { id: "mt-sofa", sprite: "fur.round-sofa", fx: 39.5 * T, fy: 12.45 * T, sortY: 9 * T, blocks: [{ x: 36, y: 7, w: 7, h: 1 }, { x: 35, y: 8, w: 2, h: 3 }, { x: 42, y: 8, w: 2, h: 3 }, { x: 38, y: 9, w: 3, h: 2 }], interact: { kind: "poi", id: "meetingSofa" } },
  { id: "mt-plant-1", sprite: "plant.01", ...f(34.5, 5.9), blocks: [{ x: 34, y: 5, w: 1, h: 1 }] },
  { id: "mt-plant-2", sprite: "plant.05", ...f(44.5, 13.9), blocks: [{ x: 44, y: 13, w: 1, h: 1 }] },
  { id: "mt-shelf", sprite: "obj.shelf-books", ...f(43.5, 5.9), blocks: [{ x: 42, y: 4, w: 3, h: 2 }] },
  { id: "mt-trophy", sprite: "obj.trophy", ...f(34.5, 13.9), blocks: [{ x: 34, y: 13, w: 1, h: 1 }] },

  // ---- Lounge
  { id: "lg-snack", sprite: "obj.snack-machine", fx: 2.5 * T, fy: 18.9 * T, blocks: [{ x: 1, y: 17, w: 3, h: 2 }] },
  { id: "lg-drink", sprite: "obj.drink-machine", fx: 5.5 * T, fy: 18.9 * T, blocks: [{ x: 4, y: 17, w: 3, h: 2 }] },
  { id: "lg-cooler", sprite: "obj.water-cooler", ...f(7.5, 18.9), blocks: [{ x: 7, y: 17, w: 1, h: 2 }], interact: { kind: "poi", id: "coffee" } },
  { id: "lg-fridge", sprite: "obj.fridge", ...f(8.5, 18.9), blocks: [{ x: 8, y: 17, w: 1, h: 2 }] },
  { id: "lg-plant-1", sprite: "obj.plant-snake", ...f(10.5, 18.9), blocks: [{ x: 10, y: 17, w: 1, h: 2 }] },
  { id: "lg-table", sprite: "obj.table-wood", fx: 6.5 * T, fy: 23.3 * T, blocks: [{ x: 5, y: 21, w: 3, h: 2 }], interact: { kind: "poi", id: "lounge" } },
  { id: "lg-sofa", sprite: "obj.sofa-blue", fx: 2.7 * T, fy: 27.85 * T, blocks: [{ x: 1, y: 26, w: 4, h: 2 }] },
  { id: "lg-foosball", sprite: "obj.foosball", fx: 10 * T, fy: 26.9 * T, blocks: [{ x: 9, y: 25, w: 2, h: 2 }] },
  { id: "lg-plant-2", sprite: "plant.14", ...f(10.5, 21.9), blocks: [{ x: 10, y: 21, w: 1, h: 1 }] },

  // ---- Server room
  ...[35, 36, 37, 38, 39, 40, 41].map((tx) => ({ id: `sv-rack-a-${tx}`, sprite: "obj.server-rack", ...f(tx + 0.5, 19.25), blocks: [{ x: tx, y: 17, w: 1, h: 3 }], interact: { kind: "poi" as const, id: "serverRacks" as const }, tag: "rack" })),
  ...[35, 36, 37, 38, 39, 40, 41].map((tx) => ({ id: `sv-rack-b-${tx}`, sprite: "obj.server-rack", ...f(tx + 0.5, 23.25), blocks: [{ x: tx, y: 21, w: 1, h: 3 }], interact: { kind: "poi" as const, id: "serverRacks" as const }, tag: "rack" })),
  { id: "sv-ac-1", sprite: "obj.ac-unit", ...f(43.5, 18.9), blocks: [{ x: 43, y: 17, w: 1, h: 2 }] },
  { id: "sv-ac-2", sprite: "obj.ac-unit", ...f(44.5, 18.9), blocks: [{ x: 44, y: 17, w: 1, h: 2 }] },
  { id: "sv-purifier", sprite: "obj.air-purifier", ...f(34.5, 27.9), blocks: [{ x: 34, y: 27, w: 1, h: 1 }] },
  { id: "sv-copier", sprite: "obj.copier-large", fx: 36 * T, fy: 27.95 * T, blocks: [{ x: 35, y: 26, w: 2, h: 2 }] },
  { id: "sv-box-1", sprite: "obj.box", ...f(38.5, 27.9) },
  { id: "sv-box-2", sprite: "obj.box", ...f(39.3, 27.9) },
];

/** Desks/computers/chairs generated for every workstation. */
export function workstationFurniture(): FurnitureDef[] {
  const out: FurnitureDef[] = [];
  for (const ws of WORKSTATIONS) {
    const x = ws.tx * T;
    const y = ws.ty * T;
    out.push({
      id: `${ws.id}-desk`,
      sprite: "obj.desk",
      fx: x + 32,
      fy: y + 64,
      blocks: [{ x: ws.tx, y: ws.ty, w: 2, h: 2 }],
      tag: `desk:${ws.id}`,
    });
    if (ws.facing === "up") {
      out.push({ id: `${ws.id}-chair`, sprite: "obj.chair-back", fx: ws.seat.x, fy: ws.seat.y + 26, tag: `chair:${ws.id}` });
    } else {
      out.push({ id: `${ws.id}-chair`, sprite: "obj.chair-front", fx: ws.seat.x, fy: ws.seat.y + 10, sortY: ws.seat.y - 1, tag: `chair:${ws.id}` });
    }
  }
  return out;
}

export function roomAt(px: number, py: number): RoomDef | undefined {
  const tx = Math.floor(px / T);
  const ty = Math.floor(py / T);
  return ROOMS.find((r) => tx >= r.rect.x && tx < r.rect.x + r.rect.w && ty >= r.rect.y && ty < r.rect.y + r.rect.h);
}
