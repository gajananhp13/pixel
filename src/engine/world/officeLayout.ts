/**
 * The office map: rooms, walls, furniture, workstations and points of interest.
 * Pure data, measured in tiles (T = 32px) unless a field says px.
 */
import type { Dir, PoiId, RoomId } from "@/animation/types";
import { PLAYER_DESK } from "@/game/copy";

export const T = 32;
/** 46 original columns + the east wing (the Seminar Hall, cols 46-58). */
export const COLS = 60;
export const ROWS = 41;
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
  /** Clockwise rotation in degrees (map editor). */
  rotation?: 0 | 90 | 180 | 270;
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
    name: "Mentor's Cabin",
    description: "Guru Bot's cabin, with your founder dashboard on the big TV.",
    rect: { x: 1, y: 4, w: 11, h: 10 },
    floor: "floor.tile-gray",
    accent: "#a78bfa",
    label: { x: 6.5 * T, y: 13.4 * T },
  },
  {
    id: "devfloor",
    name: "Work Floor",
    description: "Your laptop, the AI bots' desks, the strategy whiteboard and the metrics board. Most desks are empty: that's the solo life.",
    rect: { x: 13, y: 4, w: 20, h: 24 },
    floor: "floor.wood-light",
    accent: "#60a5fa",
    label: { x: 23 * T, y: 15.2 * T },
  },
  {
    id: "meeting",
    name: "Meeting Room",
    description: "Customer calls, investor pitches and the feedback wall.",
    rect: { x: 34, y: 4, w: 11, h: 10 },
    floor: "floor.wood-warm",
    accent: "#fbbf24",
    label: { x: 39.5 * T, y: 13.4 * T },
  },
  {
    id: "lounge",
    name: "Tech Skill Workshop",
    description: "Every language, framework and tool in my stack, laid out on the bench.",
    rect: { x: 1, y: 17, w: 11, h: 11 },
    floor: "floor.tile-cream",
    accent: "#f472b6",
    label: { x: 6.5 * T, y: 27.4 * T },
  },
  {
    id: "server",
    name: "Server Room",
    description: "Hosting, deploys and the ops console. Every new user costs a little here.",
    rect: { x: 34, y: 17, w: 11, h: 11 },
    floor: "floor.server-grid",
    accent: "#34d399",
    label: { x: 39.5 * T, y: 27.4 * T },
  },
  {
    id: "reception",
    name: "Reception",
    description: "Bhumika the Front Desk Bot greets customers, partners and the occasional investor.",
    rect: { x: 22, y: 31, w: 23, h: 9 },
    floor: "floor.tile-gray",
    accent: "#38bdf8",
    label: { x: 28 * T, y: 39.6 * T },
  },
];

ROOMS.push(
  {
    id: "auditorium",
    name: "Seminar Hall",
    description: "Project demos presented like tech talks.",
    rect: { x: 46, y: 4, w: 13, h: 30 },
    floor: "floor.carpet-gray",
    accent: "#ef4444",
    label: { x: 52.5 * T, y: 33.6 * T },
  },
);

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r])) as Record<RoomId, RoomDef>;

/** Door openings (floor tiles; `floor` overrides the dev floor texture). */
export const DOORS: { tx: number; ty: number; floor?: string }[] = [
  { tx: 12, ty: 11 },
  { tx: 12, ty: 12 },
  { tx: 12, ty: 23 },
  { tx: 12, ty: 24 },
  { tx: 33, ty: 11 },
  { tx: 33, ty: 12 },
  { tx: 33, ty: 23 },
  { tx: 33, ty: 24 },
  // pantry -> cafeteria and work floor -> reception (through the row-28 wall and its face)
  ...[28, 29, 30].flatMap((ty) => [
    { tx: 24, ty },
    { tx: 25, ty },
  ]),
  // east wing: meeting -> hall, server -> hall, reception -> foyer
  { tx: 45, ty: 11, floor: "floor.carpet-gray" },
  { tx: 45, ty: 12, floor: "floor.carpet-gray" },
  { tx: 45, ty: 24, floor: "floor.carpet-gray" },
  { tx: 45, ty: 25, floor: "floor.carpet-gray" },
  { tx: 45, ty: 31, floor: "floor.carpet-gray" },
  { tx: 45, ty: 32, floor: "floor.carpet-gray" },
  // hall <-> foyer
  ...[26, 27, 28].flatMap((ty) => [
    { tx: 52, ty, floor: "floor.carpet-gray" },
    { tx: 53, ty, floor: "floor.carpet-gray" },
  ]),
];

/** Vertical door frames (top tile of a 2-tile opening). */
export const DOOR_FRAMES_V: { tx: number; ty: number }[] = [
  { tx: 12, ty: 11 },
  { tx: 12, ty: 23 },
  { tx: 33, ty: 11 },
  { tx: 33, ty: 23 },
  { tx: 45, ty: 11 },
  { tx: 45, ty: 24 },
  { tx: 45, ty: 31 },
];

/** Horizontal door openings: left tile, 2 tiles wide, from the wall cap down through its face. */
export const DOOR_FRAMES_H: { tx: number; ty: number; h: number }[] = [
  { tx: 24, ty: 28, h: 3 },
  { tx: 52, ty: 26, h: 3 },
];

/** The building's main entrance, in the south exterior wall (tiles; not walkable). */
export const MAIN_ENTRANCE = { tx: 32, ty: 40, w: 3 };

// ---------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------

export const WALLS: WallDef[] = [
  // north exterior wall: cap + 3-tile faces
  { rect: { x: 0, y: 0, w: COLS, h: 1 }, kind: "cap" },
  { rect: { x: 1, y: 1, w: 11, h: 3 }, kind: "face", texture: "wall.gray" },
  { rect: { x: 13, y: 1, w: 20, h: 3 }, kind: "face", texture: "wall.cream" },
  { rect: { x: 34, y: 1, w: 11, h: 3 }, kind: "face", texture: "wall.taupe" },
  { rect: { x: 46, y: 1, w: 13, h: 3 }, kind: "face", texture: "wall.navy-brick" },
  // exterior sides and bottom
  { rect: { x: 0, y: 0, w: 1, h: 29 }, kind: "cap" },
  { rect: { x: COLS - 1, y: 0, w: 1, h: 35 }, kind: "cap" },
  { rect: { x: 21, y: ROWS - 1, w: 25, h: 1 }, kind: "cap" },
  // old south wall (row 28), now the partition to the cafeteria and reception
  { rect: { x: 0, y: 28, w: 46, h: 1 }, kind: "cap" },
  { rect: { x: 22, y: 29, w: 23, h: 2 }, kind: "face", texture: "wall.white" },
  // cafeteria / reception partition (col 21) with a door at rows 35-36
  { rect: { x: 21, y: 28, w: 1, h: 13 }, kind: "cap" },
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
  // east wing: partition (col 45) with doors at rows 11-12, 24-25 and 31-32
  { rect: { x: 45, y: 0, w: 1, h: 11 }, kind: "cap" },
  { rect: { x: 45, y: 13, w: 1, h: 11 }, kind: "cap" },
  { rect: { x: 45, y: 26, w: 1, h: 5 }, kind: "cap" },
  { rect: { x: 45, y: 33, w: 1, h: 8 }, kind: "cap" },
  // hall: theater/foyer divider and the south wall (the corner below is open lawn)
  { rect: { x: 46, y: 26, w: 13, h: 1 }, kind: "cap" },
  { rect: { x: 46, y: 27, w: 13, h: 2 }, kind: "face", texture: "wall.navy-brick" },
  { rect: { x: 46, y: 34, w: 13, h: 1 }, kind: "cap" },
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
    name: "Strategy Whiteboard",
    room: "devfloor",
    slots: [
      { tx: 19, ty: 4, face: "up" },
      { tx: 18, ty: 4, face: "up" },
      { tx: 20, ty: 4, face: "up" },
      { tx: 17, ty: 5, face: "up" },
      { tx: 21, ty: 5, face: "up" },
    ],
    anchor: { x: 19.5 * T, y: 2.5 * T },
    description: "Target audience, pricing, roadmap, experiments — and the pivot button.",
  },
  {
    id: "activityBoard",
    name: "Metrics Board",
    room: "devfloor",
    slots: [
      { tx: 27, ty: 4, face: "up" },
      { tx: 26, ty: 4, face: "up" },
      { tx: 28, ty: 4, face: "up" },
    ],
    anchor: { x: 27.5 * T, y: 2.5 * T },
    description: "Your startup's latest founder log.",
  },
  {
    id: "reviewScreen",
    name: "Founder Dashboard TV",
    room: "review",
    slots: [
      { tx: 6, ty: 8, face: "up" },
      { tx: 5, ty: 8, face: "up" },
      { tx: 7, ty: 8, face: "up" },
      { tx: 4, ty: 8, face: "up" },
    ],
    anchor: { x: 6.5 * T, y: 5 * T },
    description: "Cash, runway and users on the big screen. Plan your day here.",
  },
  {
    id: "reviewTable",
    name: "Mentor's Desk",
    room: "review",
    slots: [
      { tx: 4, ty: 11, face: "right" },
      { tx: 8, ty: 11, face: "left" },
      { tx: 6, ty: 12, face: "up" },
      { tx: 5, ty: 12, face: "up" },
    ],
    anchor: { x: 6.5 * T, y: 10.5 * T },
    description: "Guru Bot's desk: idea checks, advice and the occasional investor intro.",
  },
  {
    id: "socialWall",
    name: "Social Wall",
    room: "review",
    slots: [
      { tx: 2, ty: 10, face: "up" },
      { tx: 1, ty: 10, face: "up" },
      { tx: 3, ty: 10, face: "up" },
    ],
    anchor: { x: 2.5 * T, y: 8.5 * T },
    description: "GitHub, LinkedIn, portfolio and email, in one place.",
  },
  {
    id: "trophyCase",
    name: "Hall of Fame",
    room: "review",
    slots: [
      { tx: 10, ty: 10, face: "up" },
      { tx: 9, ty: 10, face: "up" },
      { tx: 11, ty: 10, face: "up" },
    ],
    anchor: { x: 10.5 * T, y: 8.5 * T },
    description: "Hackathon wins, rankings and milestones.",
  },
  {
    id: "issueBoard",
    name: "Feedback Wall",
    room: "meeting",
    slots: [
      { tx: 37, ty: 4, face: "up" },
      { tx: 38, ty: 4, face: "up" },
      { tx: 36, ty: 4, face: "up" },
      { tx: 39, ty: 4, face: "up" },
    ],
    anchor: { x: 37.6 * T, y: 2.4 * T },
    description: "User interview notes and customer problems, pinned as sticky notes.",
  },
  {
    id: "meetingSofa",
    name: "Meeting Room Sofa",
    room: "meeting",
    slots: [
      { tx: 37, ty: 12, face: "up" },
      { tx: 41, ty: 12, face: "up" },
      { tx: 39, ty: 13, face: "up" },
      { tx: 35, ty: 12, face: "right" },
      { tx: 43, ty: 12, face: "left" },
    ],
    anchor: { x: 39.5 * T, y: 9.5 * T },
    description: "Customer calls, investor pitches and partner meetings.",
  },
  {
    id: "serverRacks",
    name: "Server Racks",
    room: "server",
    slots: [
      { tx: 38, ty: 20, face: "up" },
      { tx: 37, ty: 20, face: "down" },
      { tx: 40, ty: 20, face: "up" },
    ],
    anchor: { x: 38.5 * T, y: 19.5 * T },
    description: "Your product's hosting. Flashes red when something goes down.",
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
    description: "Uptime checks and hosting costs.",
  },
  {
    id: "coffee",
    name: "Chai Counter",
    room: "lounge",
    slots: [
      { tx: 7, ty: 19, face: "up" },
      { tx: 6, ty: 19, face: "up" },
      { tx: 8, ty: 19, face: "up" },
      { tx: 5, ty: 19, face: "up" },
    ],
    anchor: { x: 7.5 * T, y: 18 * T },
    description: "Chotu's chai. Quick energy. The third cup has side effects.",
  },
  {
    id: "lounge",
    name: "Skill Workbench",
    room: "lounge",
    slots: [
      { tx: 3, ty: 23, face: "up" },
      { tx: 4, ty: 23, face: "up" },
      { tx: 8, ty: 23, face: "up" },
      { tx: 9, ty: 23, face: "up" },
    ],
    anchor: { x: 6.5 * T, y: 22.8 * T },
    description: "Breaks and power naps. Rest is part of the job.",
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
    description: "Design sprints with Vishakha and Arya.",
  },
  {
    id: "pairing",
    name: "Freelancer Desk",
    room: "devfloor",
    slots: [
      { tx: 24, ty: 18, face: "up" },
      { tx: 25, ty: 18, face: "up" },
      { tx: 28, ty: 18, face: "up" },
      { tx: 29, ty: 18, face: "up" },
    ],
    anchor: { x: 27 * T, y: 17 * T },
    description: "Hot desk for contractors: one-time cost, one specific task.",
  },
  {
    id: "aiTerminal",
    name: "Marketing Kiosk",
    room: "devfloor",
    slots: [{ tx: 31, ty: 19, face: "up" }],
    anchor: { x: 31.5 * T, y: 17 * T },
    description: "Launch announcements, social posts and ad campaigns.",
  },
  {
    id: "myDesk",
    name: "Your Laptop (Desk B3)",
    room: "devfloor",
    slots: [{ tx: 20, ty: 10, face: "down" }],
    anchor: { x: 19 * T + 40, y: 12 * T },
    description: "Where the product gets built. Build, fix, ship, repeat.",
  },
  {
    id: "exitDoor",
    name: "Main Door",
    room: "reception",
    slots: [{ tx: 33, ty: 38, face: "down" }, { tx: 34, ty: 38, face: "down" }],
    anchor: { x: 33.5 * T, y: 39.5 * T },
    description: "Go out to network and meet customers, or call it a day.",
  },
  {
    id: "receptionDesk",
    name: "Front Desk",
    room: "reception",
    slots: [
      { tx: 33, ty: 36, face: "up" },
      { tx: 32, ty: 36, face: "up" },
      { tx: 34, ty: 36, face: "up" },
      { tx: 35, ty: 36, face: "up" },
    ],
    anchor: { x: 33.5 * T, y: 33.5 * T },
    description: "Support inbox, referrals and the visitor log.",
  },
  {
    id: "waitingArea",
    name: "Visitor Sofa",
    room: "reception",
    slots: [
      { tx: 27, ty: 37, face: "down" },
      { tx: 24, ty: 37, face: "down" },
      { tx: 28, ty: 36, face: "left" },
    ],
    anchor: { x: 25 * T, y: 38.5 * T },
    description: "Walk-in customers, curious visitors and the odd investor.",
  },
  {
    id: "resumeTable",
    name: "Resume Table",
    room: "reception",
    slots: [
      { tx: 25, ty: 36, face: "up" },
      { tx: 24, ty: 36, face: "up" },
      { tx: 26, ty: 36, face: "up" },
    ],
    anchor: { x: 25.5 * T, y: 34.5 * T },
    description: "A stack of resumes. Take one.",
  },
  {
    id: "auditoriumScreen",
    name: "Presentation Screen",
    room: "auditorium",
    slots: [{ tx: 52, ty: 5, face: "up" }, { tx: 51, ty: 5, face: "up" }, { tx: 53, ty: 5, face: "up" }],
    anchor: { x: 52.5 * T, y: 3 * T },
    description: "Project demo videos.",
  },
  {
    id: "auditoriumPosters",
    name: "Registration Desk",
    room: "auditorium",
    slots: [{ tx: 51, ty: 30, face: "up" }, { tx: 52, ty: 30, face: "up" }, { tx: 53, ty: 30, face: "up" }],
    anchor: { x: 52.5 * T, y: 28 * T },
    description: "Today's talks and agenda.",
  },
  {
    id: "awardsShelf",
    name: "Milestone Shelf",
    room: "reception",
    slots: [
      { tx: 42, ty: 36, face: "up" },
      { tx: 43, ty: 36, face: "up" },
    ],
    anchor: { x: 42.5 * T, y: 33.5 * T },
    description: "Every level you clear earns a spot here.",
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
  { id: "cb-social", sprite: "obj.table-wood", fx: 81, fy: 9.6 * T, scale: 0.7, blocks: [{ x: 1, y: 7, w: 3, h: 3 }], interact: { kind: "poi", id: "socialWall" } },
  { id: "cb-trophy", sprite: "obj.table-wood", fx: 336, fy: 9.6 * T, scale: 0.7, blocks: [{ x: 9, y: 7, w: 3, h: 3 }], interact: { kind: "poi", id: "trophyCase" } },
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
  { id: "df-lockers", sprite: "fur.lockers", fx: 21 * T, fy: 27.95 * T, blocks: [{ x: 19, y: 26, w: 4, h: 2 }], interact: { kind: "poi", id: "exitDoor" } },
  { id: "df-plant-s1", sprite: "plant.26", ...f(23.5, 27.9), blocks: [{ x: 23, y: 27, w: 1, h: 1 }] },
  { id: "df-sofa", sprite: "obj.sofa-blue", fx: 28.7 * T, fy: 27.85 * T, blocks: [{ x: 27, y: 26, w: 4, h: 2 }] },
  { id: "df-plant-s2", sprite: "plant.31", ...f(32.5, 27.9), blocks: [{ x: 32, y: 27, w: 1, h: 1 }] },
  { id: "df-plant-s3", sprite: "plant.38", ...f(26.5, 27.9), blocks: [{ x: 26, y: 27, w: 1, h: 1 }] },
  { id: "df-bench", sprite: "obj.bench", ...f(28.5, 23.9) },
  { id: "df-plant-w", sprite: "plant.44", ...f(13.5, 21.9), blocks: [{ x: 13, y: 21, w: 1, h: 1 }] },

  // ---- Meeting room
  { id: "mt-sofa", sprite: "fur.round-sofa", fx: 39.5 * T, fy: 12.45 * T, sortY: 9 * T, blocks: [{ x: 36, y: 7, w: 7, h: 1 }, { x: 35, y: 8, w: 2, h: 3 }, { x: 42, y: 8, w: 2, h: 3 }, { x: 38, y: 9, w: 3, h: 2 }], interact: { kind: "poi", id: "meetingSofa" } },
  { id: "mt-plant-1", sprite: "plant.01", ...f(34.5, 5.9), blocks: [{ x: 34, y: 5, w: 1, h: 1 }] },
  { id: "mt-plant-2", sprite: "plant.05", ...f(44.5, 13.9), blocks: [{ x: 44, y: 13, w: 1, h: 1 }] },
  { id: "mt-shelf", sprite: "obj.shelf-books", ...f(43.5, 5.9), blocks: [{ x: 42, y: 4, w: 3, h: 2 }] },
  { id: "mt-trophy", sprite: "obj.trophy", ...f(34.5, 13.9), blocks: [{ x: 34, y: 13, w: 1, h: 1 }] },

  // ---- Lounge
  { id: "lg-cooler", sprite: "obj.water-cooler", ...f(7.5, 18.9), blocks: [{ x: 7, y: 17, w: 1, h: 2 }], interact: { kind: "poi", id: "coffee" } },
  // Tech Skill Workshop benches (drawn in Workshop.ts; the table sprites sit hidden beneath them for picking)
  { id: "lg-bench-fe", sprite: "obj.table-wood", fx: 112, fy: 728, blocks: [{ x: 1, y: 21, w: 5, h: 2 }], interact: { kind: "poi", id: "lounge" } },
  { id: "lg-bench-ai", sprite: "obj.table-wood", fx: 272, fy: 728, blocks: [{ x: 6, y: 21, w: 5, h: 2 }], interact: { kind: "poi", id: "lounge" } },
  { id: "lg-bench-be", sprite: "obj.table-wood", fx: 101, fy: 866, blocks: [{ x: 1, y: 25, w: 4, h: 2 }], interact: { kind: "poi", id: "lounge" } },
  { id: "lg-bench-cl", sprite: "obj.table-wood", fx: 267, fy: 866, blocks: [{ x: 5, y: 25, w: 7, h: 2 }], interact: { kind: "poi", id: "lounge" } },

  // ---- Server room
  ...[35, 36, 37, 38, 39, 40, 41].map((tx) => ({ id: `sv-rack-a-${tx}`, sprite: "obj.server-rack", ...f(tx + 0.5, 19.25), blocks: [{ x: tx, y: 17, w: 1, h: 3 }], interact: { kind: "poi" as const, id: "serverRacks" as const }, tag: "rack" })),
  ...[35, 36, 37, 38, 39, 40, 41].map((tx) => ({ id: `sv-rack-b-${tx}`, sprite: "obj.server-rack", ...f(tx + 0.5, 23.25), blocks: [{ x: tx, y: 21, w: 1, h: 3 }], interact: { kind: "poi" as const, id: "serverRacks" as const }, tag: "rack" })),
  { id: "sv-ac-1", sprite: "obj.ac-unit", ...f(43.5, 18.9), blocks: [{ x: 43, y: 17, w: 1, h: 2 }] },
  { id: "sv-ac-2", sprite: "obj.ac-unit", ...f(44.5, 18.9), blocks: [{ x: 44, y: 17, w: 1, h: 2 }] },
  { id: "sv-purifier", sprite: "obj.air-purifier", ...f(34.5, 27.9), blocks: [{ x: 34, y: 27, w: 1, h: 1 }] },
  { id: "sv-copier", sprite: "obj.copier-large", fx: 36 * T, fy: 27.95 * T, blocks: [{ x: 35, y: 26, w: 2, h: 2 }] },
  { id: "sv-box-1", sprite: "obj.box", ...f(38.5, 27.9) },
  { id: "sv-box-2", sprite: "obj.box", ...f(39.3, 27.9) },


  // ---- a water cooler and extinguisher in every room
  { id: "rv-cooler", sprite: "obj.water-cooler", ...f(8.5, 5.9), blocks: [{ x: 8, y: 5, w: 1, h: 1 }] },
  { id: "rv-extinguisher", sprite: "obj.extinguisher", ...f(4.5, 5.9) },
  { id: "mt-cooler", sprite: "obj.water-cooler", ...f(36.5, 5.9), blocks: [{ x: 36, y: 5, w: 1, h: 1 }] },
  { id: "mt-extinguisher", sprite: "obj.extinguisher", ...f(41.5, 5.9) },
  { id: "sv-cooler", sprite: "obj.water-cooler", ...f(42.5, 18.9), blocks: [{ x: 42, y: 18, w: 1, h: 1 }] },
  { id: "sv-extinguisher", sprite: "obj.extinguisher", ...f(34.5, 18.9) },
  { id: "rc-cooler", sprite: "obj.water-cooler", ...f(23.5, 32.9), blocks: [{ x: 23, y: 32, w: 1, h: 1 }] },

  // ---- Reception
  { id: "rc-desk", sprite: "fur.counter-marble", fx: 33.5 * T, fy: 34.95 * T, blocks: [{ x: 31, y: 33, w: 5, h: 2 }], interact: { kind: "poi", id: "receptionDesk" } },
  { id: "rc-cabinet", sprite: "fur.cabinet", fx: 29 * T, fy: 32.9 * T, blocks: [{ x: 28, y: 31, w: 2, h: 2 }] },
  { id: "rc-sofa", sprite: "obj.sofa-blue", fx: 25.7 * T, fy: 39.85 * T, blocks: [{ x: 24, y: 38, w: 4, h: 2 }], interact: { kind: "poi", id: "waitingArea" } },
  { id: "rc-resume-table", sprite: "obj.table-wood", fx: 25.5 * T, fy: 36.3 * T, blocks: [{ x: 24, y: 34, w: 3, h: 2 }], interact: { kind: "poi", id: "resumeTable" } },
  { id: "rc-table", sprite: "fur.stool-orange", ...f(28.5, 39.4) },
  { id: "rc-awards", sprite: "fur.bookshelf-wide", fx: 42.5 * T, fy: 34.95 * T, blocks: [{ x: 41, y: 33, w: 3, h: 2 }], interact: { kind: "poi", id: "awardsShelf" } },
  { id: "rc-plant-1", sprite: "plant.12", ...f(22.5, 31.95), blocks: [{ x: 22, y: 31, w: 1, h: 1 }] },
  { id: "rc-plant-2", sprite: "plant.44", ...f(44.5, 31.95), blocks: [{ x: 44, y: 31, w: 1, h: 1 }] },
  { id: "rc-plant-3", sprite: "plant.03", ...f(30.5, 39.9), blocks: [{ x: 30, y: 39, w: 1, h: 1 }] },
  { id: "rc-plant-4", sprite: "plant.31", ...f(36.5, 39.9), blocks: [{ x: 36, y: 39, w: 1, h: 1 }] },
  { id: "rc-guard-desk", sprite: "fur.long-desk-cream", fx: 40 * T, fy: 39.95 * T, blocks: [{ x: 38, y: 38, w: 4, h: 2 }], interact: { kind: "poi", id: "exitDoor" } },
  { id: "rc-extinguisher", sprite: "obj.extinguisher", ...f(44.5, 39.9) },

  // ---- Auditorium (seats, audience and the screen are drawn in render/Auditorium.ts)
  ...[7, 9, 13, 15, 17, 19, 21, 23].flatMap((ty) =>
    [47, 54].map((x) => ({ id: `au-seat-${ty}-${x}`, sprite: "custom.kiosk", fx: (x + 2) * T, fy: (ty + 1) * T, blocks: [{ x, y: ty, w: 4, h: 1 }] })),
  ),
  { id: "au-screen", sprite: "custom.kiosk", fx: 52.5 * T, fy: 4 * T, blocks: [{ x: 48, y: 4, w: 9, h: 1 }], interact: { kind: "poi" as const, id: "auditoriumScreen" as const } },
  { id: "au-lectern", sprite: "custom.kiosk", fx: 56.5 * T, fy: 6 * T, blocks: [{ x: 56, y: 5, w: 1, h: 1 }], interact: { kind: "poi" as const, id: "auditoriumScreen" as const } },
  { id: "au-popcorn", sprite: "custom.kiosk", fx: 48 * T, fy: 31 * T, blocks: [{ x: 47, y: 29, w: 2, h: 2 }], interact: { kind: "poi" as const, id: "auditoriumPosters" as const } },
  { id: "au-cooler", sprite: "obj.water-cooler", ...f(46.5, 25.9), blocks: [{ x: 46, y: 25, w: 1, h: 1 }] },
  { id: "au-extinguisher", sprite: "obj.extinguisher", ...f(58.5, 25.9) },
  { id: "au-plant-1", sprite: "plant.21", ...f(58.5, 33.9), blocks: [{ x: 58, y: 33, w: 1, h: 1 }] },
  { id: "au-plant-2", sprite: "plant.08", ...f(46.5, 33.9), blocks: [{ x: 46, y: 33, w: 1, h: 1 }] },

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
      ...(ws.id === PLAYER_DESK ? { interact: { kind: "poi" as const, id: "myDesk" as const } } : {}),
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
