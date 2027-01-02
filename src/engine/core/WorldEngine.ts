import { drawMeetingFloor, drawMeetingWall } from "../render/MeetingRoom";
/**
 * WorldEngine — the PixelWorld runtime.
 *
 * Owns the canvas, the render loop, the camera and input, and composes the
 * TileMap, CharacterManager, AnimationManager, WorldProps and Effects. React
 * talks to it only through the public methods below.
 */
import { resumeTableProps } from "@/engine/render/ResumeTable";
import { workshopProps } from "@/engine/render/Workshop";
import { cabinProps } from "@/engine/render/Cabin";
import { drawGithubBoard } from "@/engine/render/GithubBoard";
import { auditoriumProps, drawAuditoriumFloor, drawAuditoriumWall } from "@/engine/render/Auditorium";
import { getOutObjects, subscribeOutdoor, moveOutObj, removeOutObj, flipOutObj, duplicateOutObj, undoOutdoor, canUndoOutdoor } from "../world/outdoorEdits";
import { buildFacadeLayer, drawFacadeLive, FACADE_PAD, setFacadeDoorTarget } from "../render/Facade";
import { drawInteriorNight } from "../render/InteriorNight";
import { FOOT_BLOCKS, inBuilding } from "../world/footprint";
import { buildOutdoorLayer, drawOutdoorLive, loadOutdoorSprites, outObjBounds, OUT_MX, OUT_MY } from "../render/Outdoor";
import type { AnimationInstruction, EmoteIcon, PoiId, RoomId, Tone, WorldTarget } from "@/animation/types";
import type { Developer } from "@/data/types";
import { Assets } from "../assets/AssetLoader";
import { AnimationManager } from "../animation/AnimationManager";
import { CharacterManager, type CharacterStatus } from "../characters/CharacterManager";
import type { Character } from "../characters/Character";
import { Effects, TONE_COLORS } from "../render/Effects";
import { contentBounds } from "../render/imageBounds";
import {
  drawActivityBoard,
  drawAiTerminal,
  drawAlarmBeacon,
  drawBranchBoard,
  drawClock,
  drawReceptionClock,
  drawVisitorBoard,
  drawCodeScreen,
  drawIdleScreen,
  drawIssueBoard,
  drawLaptop,
  drawPipelineScreen,
  drawRackLeds,
  drawReviewScreen,
} from "../render/props";
import { ANCHOR_X, ANCHOR_Y, SpriteFactory } from "../render/SpriteFactory";
import { buildStaticLayer } from "../render/StaticLayer";
import {
  DOOR_FRAMES_H,
  DOOR_FRAMES_V,
  POI_BY_ID,
  ROOMS,
  ROOM_BY_ID,
  T,
  WALL_BOARDS,
  WORKSTATIONS,
  WORLD_H,
  WORLD_W,
  roomAt,
  type FurnitureDef,
} from "../world/officeLayout";
import { TileMap } from "../world/TileMap";
import {
  addFurniture,
  beginChange,
  footprintFor,
  isEditableFurniture,
  moveFurniture,
  paintTile,
  redo,
  removeFurniture,
  rotateFurniture,
  subscribeMapEdits,
  undo,
  type PaintMode,
} from "../world/mapEdits";
import { WorldProps } from "../world/WorldProps";
import { Camera } from "./Camera";

export type WorldSelection =
  | { kind: "character"; id: string }
  | { kind: "poi"; id: PoiId }
  | { kind: "room"; id: RoomId }
  | null;

export type EditorTool = "select" | "place" | "floor" | "wall" | "erase";

export interface EditorState {
  active: boolean;
  tool: EditorTool;
  /** Sprite to place with the place tool. */
  sprite: string | null;
  /** Floor texture for the floor tool. */
  floor: string;
}

export type EditorSelection = { kind: "furniture"; id: string } | { kind: "room"; id: RoomId } | null;

export interface WorldSettings {
  showNames: boolean;
  showRoomLabels: boolean;
  ambient: boolean;
  reduceMotion: boolean;
  night: boolean;
}

export interface EngineCallbacks {
  onSelect?: (sel: WorldSelection) => void;
  onHover?: (sel: WorldSelection) => void;
  onStatus?: (s: CharacterStatus) => void;
  onLoadProgress?: (done: number, total: number) => void;
  onReady?: () => void;
  onEditorSelect?: (sel: EditorSelection) => void;
}

interface PlacedFurniture {
  def: FurnitureDef;
  img: HTMLImageElement;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  sortY: number;
  hit: { x0: number; y0: number; x1: number; y1: number };
  /** Rotated pieces draw around (cx, cy) with the image offset by (ox, oy). */
  rot?: { rad: number; cx: number; cy: number; ox: number; oy: number };
}

type Drawable = { y: number; kind: "furniture"; f: PlacedFurniture } | { y: number; kind: "char"; c: Character } | { y: number; kind: "custom"; draw: () => void };

const UI_FONT = "600 11px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif";
const EMOTE_GLYPH: Record<EmoteIcon, { g: string; bg: string; fg: string }> = {
  alert: { g: "!", bg: "#fbbf24", fg: "#1f1300" },
  question: { g: "?", bg: "#93c5fd", fg: "#0b1a33" },
  check: { g: "✓", bg: "#34d399", fg: "#052e1c" },
  heart: { g: "♥", bg: "#fda4af", fg: "#4c0519" },
  star: { g: "★", bg: "#fde047", fg: "#422006" },
  dots: { g: "…", bg: "#e2e8f0", fg: "#0f172a" },
  coffee: { g: "☕", bg: "#fed7aa", fg: "#431407" },
  idea: { g: "✦", bg: "#fef08a", fg: "#422006" },
  cross: { g: "✕", bg: "#fca5a5", fg: "#450a0a" },
  music: { g: "♪", bg: "#c4b5fd", fg: "#1e1b4b" },
};

export class WorldEngine {
  readonly camera = new Camera();
  readonly assets = new Assets();
  readonly map = new TileMap();
  readonly props = new WorldProps();
  readonly fx = new Effects();
  readonly sprites = new SpriteFactory();
  readonly characters: CharacterManager;
  readonly animations: AnimationManager;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private staticLayer: HTMLCanvasElement | null = null;
  /** Day [0] and night [1] paintings of the surroundings and the building, made when first shown. */
  private outdoorLayers: [HTMLCanvasElement?, HTMLCanvasElement?] = [];
  private facadeLayers: [HTMLCanvasElement?, HTMLCanvasElement?] = [];
  private outdoorDirty = false;
  /** 0 = day, 1 = night; eases between the two when the mode is switched. */
  private nightT: number | null = null;
  /** 1 = the player is inside the office, 0 = outside (the interior is hidden behind the facade). */
  private insideT = 1;
  private lastRenderAt = 0;
  private doorOpen: Record<string, number> = {};
  private outSel: string | null = null;
  private outDrag: { id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null = null;
  private lastEditOutdoor = false;
  private furniture: PlacedFurniture[] = [];
  private raf = 0;
  private last = 0;
  private now = 0;
  private dpr = 1;
  private cb: EngineCallbacks = {};
  private ready = false;
  private destroyed = false;
  private selection: WorldSelection = null;
  private hover: WorldSelection = null;
  private keys = new Set<string>();
  private pointers = new Map<number, { x: number; y: number }>();
  private drag: { x: number; y: number; moved: boolean; pinch?: number } | null = null;
  private cleanup: (() => void)[] = [];
  settings: WorldSettings = { showNames: true, showRoomLabels: true, ambient: true, reduceMotion: false, night: false };
  private nextSmoke = 0;
  private nextDust = 0;
  private editor: EditorState = { active: false, tool: "select", sprite: null, floor: "floor.wood-light" };
  private editSel: EditorSelection = null;
  private editDrag: { id: string; sx: number; sy: number; dx: number; dy: number } | null = null;
  private painting = false;
  private lastPaint: { tx: number; ty: number } | null = null;
  private hoverTile: { tx: number; ty: number } | null = null;

  constructor(team: Developer[]) {
    this.characters = new CharacterManager(team, this.map);
    this.animations = new AnimationManager(this.characters, this.props, this.fx);
  }

  // =========================================================================
  // lifecycle
  // =========================================================================

  async mount(canvas: HTMLCanvasElement, cb: EngineCallbacks) {
    this.canvas = canvas;
    this.cb = cb;
    this.ctx = canvas.getContext("2d");
    this.characters.onStatus = (s) => this.cb.onStatus?.(s);
    this.bindInput(canvas);
    this.resizeToCanvas();
    this.camera.fit(false);
    this.raf = requestAnimationFrame(this.frame);

    await this.assets.loadAll((d, t) => this.cb.onLoadProgress?.(d, t));
    if (this.destroyed) return;
    this.staticLayer = buildStaticLayer(this.assets);
    this.outdoorLayer(this.settings.night);
    // repaint the neighbourhood once the nature and vehicle sprites arrive
    void loadOutdoorSprites().then(() => (this.outdoorDirty = true));
    this.placeFurniture();
    this.cleanup.push(subscribeMapEdits(() => this.rebuildLayout()));
    this.cleanup.push(subscribeOutdoor(() => (this.outdoorDirty = true)));
    this.ready = true;
    this.cb.onReady?.();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    for (const fn of this.cleanup) fn();
    this.cleanup = [];
  }

  isReady() {
    return this.ready;
  }

  resizeToCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return; // hidden: keep the last size
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (this.canvas.width !== Math.round(w * this.dpr) || this.canvas.height !== Math.round(h * this.dpr)) {
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
    }
    const first = this.camera.viewW === 800 && this.camera.viewH === 600;
    this.camera.resize(w, h);
    if (first) this.camera.fit(false);
  }

  // =========================================================================
  // public API
  // =========================================================================

  play(instruction: AnimationInstruction) {
    this.animations.setTime(this.now);
    this.animations.play(instruction);
  }

  setSettings(s: Partial<WorldSettings>) {
    this.settings = { ...this.settings, ...s };
    this.characters.ambientEnabled = this.settings.ambient;
    this.fx.reduceMotion = this.settings.reduceMotion;
  }

  setAnimationSpeed(speed: number) {
    this.characters.speed = Math.max(0.5, Math.min(3, speed));
  }

  select(sel: WorldSelection, opts: { focus?: boolean; follow?: boolean } = {}) {
    this.selection = sel;
    if (sel && opts.focus) this.focusTarget(this.selectionTarget(sel), undefined, opts.follow);
    if (!sel) this.camera.followId = null;
  }

  getSelection() {
    return this.selection;
  }

  focusTarget(target: WorldTarget, zoom?: number, follow = false) {
    const p = this.characters.pointOf(target);
    if (!p) return;
    if (target.kind === "room") {
      const r = ROOM_BY_ID[target.id];
      const fit = Math.min(this.camera.viewW / ((r.rect.w + 2) * T), this.camera.viewH / ((r.rect.h + 2) * T));
      this.camera.followId = null;
      this.camera.focus(p.x, p.y, zoom ?? Math.min(2.4, Math.max(fit, this.camera.fitZoom())));
      return;
    }
    this.camera.followId = follow && target.kind === "actor" ? target.actorId : null;
    this.camera.focus(p.x, p.y, zoom ?? Math.max(this.camera.zoom, 1.8));
  }

  highlightTarget(target: WorldTarget, tone: Tone = "info", ms = 3500) {
    this.fx.highlight(target, tone, this.now, ms);
    if (target.kind === "actor") this.characters.highlight(target.actorId, ms);
  }

  /** Hand keyboard control (WASD / arrows) to a character, or back to the camera. */
  setControlled(id: string | null) {
    this.characters.controlledId = id;
    this.characters.setInput(0, 0);
  }

  /** Distance in tiles from a character to where a target can be used. */
  /** Forget held keys (e.g. a dialog opened mid-walk). */
  releaseKeys() {
    this.keys.clear();
    this.characters.setInput(0, 0, false);
  }

  /** Is the player sprinting right now? */
  isSprinting(id: string) {
    return this.characters.isSprinting(id);
  }

  /** Persistent "!" style marker over a character's head (null clears it). */
  setMarker(id: string, icon: EmoteIcon | null) {
    this.characters.setMarker(id, icon);
  }

  distanceTo(id: string, target: WorldTarget) {
    return this.characters.distanceTo(id, target);
  }

  seatCharacter(id: string) {
    this.characters.seat(id);
  }

  faceToward(id: string, target: WorldTarget) {
    this.characters.faceToward(id, target);
  }

  /** Place a character standing on a tile (the player arriving at the office). */
  placeCharacter(id: string, tx: number, ty: number, face: "up" | "down" | "left" | "right") {
    this.characters.placeAt(id, tx, ty, face);
  }

  follow(id: string | null) {
    this.camera.followId = id;
    if (id) {
      const c = this.characters.get(id);
      if (c) this.camera.focus(c.x, c.y - 20, this.camera.zoom);
    }
  }

  isFollowing(id: string) {
    return this.camera.followId === id;
  }

  zoomIn() {
    this.camera.zoomBy(1.25);
  }
  zoomOut() {
    this.camera.zoomBy(0.8);
  }
  fit() {
    this.camera.fit(!this.settings.reduceMotion);
  }

  /** Screen position (css px, relative to the canvas) of a target. */
  screenPosOf(target: WorldTarget): { x: number; y: number } | null {
    if (target.kind === "actor") {
      const c = this.characters.get(target.actorId);
      if (!c) return null;
      return this.camera.worldToScreen(c.x, c.y - (c.isSeated ? 34 : 44) - c.jump);
    }
    if (target.kind === "room") {
      const r = ROOM_BY_ID[target.id];
      return this.camera.worldToScreen((r.rect.x + r.rect.w / 2) * T, r.rect.y * T + 8);
    }
    const p = this.characters.pointOf(target);
    return p ? this.camera.worldToScreen(p.x, p.y - 30) : null;
  }

  selectionTarget(sel: NonNullable<WorldSelection>): WorldTarget {
    if (sel.kind === "character") return { kind: "actor", actorId: sel.id };
    if (sel.kind === "poi") return { kind: "poi", id: sel.id };
    return { kind: "room", id: sel.id };
  }

  seedIssues(issues: { repoId: string; number: number; title: string }[]) {
    for (const i of issues) this.props.addNote(i.repoId, i.number, i.title, -10);
  }

  seedBoard(commits: { branch: string; sha: string; color: string }[], activity: { id: string; text: string; tone: Tone; color: string; wallClock: number }[]) {
    for (const c of commits) this.props.addCommit(c.branch, c.sha, c.color, -10);
    this.props.activity = activity.slice(0, 6).map((a) => ({ ...a, at: -10 }));
  }

  resetWorld() {
    this.characters.resetAll();
    this.fx.clear();
    this.props.review = null;
    this.props.server = { status: "idle", label: "No checks yet", since: 0 };
    this.props.lanes = [];
  }

  // =========================================================================
  // map editor
  // =========================================================================

  /** Re-read the layout after map edits: walkability, floors and furniture. */
  rebuildLayout() {
    if (!this.ready && !this.staticLayer) return;
    this.map.rebuild();
    this.staticLayer = buildStaticLayer(this.assets);
    this.placeFurniture();
  }

  getEditor(): EditorState {
    return this.editor;
  }

  setEditor(patch: Partial<EditorState>) {
    const was = this.editor.active;
    this.editor = { ...this.editor, ...patch };
    if (was && !this.editor.active) this.setEditSelection(null);
    if (this.editor.active) {
      this.characters.setInput(0, 0);
      this.camera.followId = null;
      if (!was) {
        this.selection = null;
        this.cb.onSelect?.(null);
      }
    }
  }

  setEditSelection(sel: EditorSelection) {
    this.editSel = sel;
    this.cb.onEditorSelect?.(sel);
  }

  /** Natural content size of a sprite (px), for footprints and previews. */
  spriteSize(sprite: string): { w: number; h: number } | null {
    const img = this.assets.get(sprite);
    if (!img) return null;
    const b = contentBounds(img);
    return { w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1 };
  }

  private pickFurniture(sx: number, sy: number): PlacedFurniture | null {
    const w = this.camera.screenToWorld(sx, sy);
    const items = this.furniture.filter((f) => isEditableFurniture(f.def)).sort((a, b) => b.sortY - a.sortY);
    return items.find((f) => w.x >= f.hit.x0 && w.x <= f.hit.x1 && w.y >= f.hit.y0 && w.y <= f.hit.y1) ?? null;
  }

  private pickOutdoor(sx: number, sy: number) {
    const w = this.camera.screenToWorld(sx, sy);
    const hits = getOutObjects().filter((o) => {
      const b = outObjBounds(o);
      return w.x >= b.x0 && w.x <= b.x1 && w.y >= b.y0 && w.y <= b.y1;
    });
    return hits.sort((a, b) => b.y - a.y)[0] ?? null;
  }

  private tileAt(sx: number, sy: number) {
    const w = this.camera.screenToWorld(sx, sy);
    return { tx: Math.floor(w.x / T), ty: Math.floor(w.y / T), wx: w.x, wy: w.y };
  }

  private paintMode(): PaintMode | null {
    if (this.editor.tool === "floor") return { kind: "floor", floor: this.editor.floor };
    if (this.editor.tool === "wall") return { kind: "wall" };
    if (this.editor.tool === "erase") return { kind: "erase" };
    return null;
  }

  /** Paint the tile under the pointer, filling the line from the last painted tile. */
  private paintAt(sx: number, sy: number) {
    const mode = this.paintMode();
    const t = this.tileAt(sx, sy);
    if (!mode) return;
    const from = this.lastPaint ?? t;
    const steps = Math.max(Math.abs(t.tx - from.tx), Math.abs(t.ty - from.ty));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(from.tx + ((t.tx - from.tx) * i) / Math.max(1, steps));
      const y = Math.round(from.ty + ((t.ty - from.ty) * i) / Math.max(1, steps));
      if (x >= 0 && y >= 0 && x < this.map.cols && y < this.map.rows) paintTile(x, y, mode);
    }
    this.lastPaint = { tx: t.tx, ty: t.ty };
  }

  /** Pointer down in edit mode. Returns true when the editor took the gesture. */
  private editorDown(p: { x: number; y: number }): boolean {
    if (this.editor.tool === "select") {
      const f = this.pickFurniture(p.x, p.y);
      if (!f) {
        const o = this.pickOutdoor(p.x, p.y);
        if (!o) {
          this.outSel = null;
          return false;
        }
        const w0 = this.camera.screenToWorld(p.x, p.y);
        this.outSel = o.id;
        this.setEditSelection(null);
        this.outDrag = { id: o.id, sx: w0.x, sy: w0.y, ox: o.x, oy: o.y, moved: false };
        return true;
      }
      this.outSel = null;
      this.lastEditOutdoor = false;
      const w = this.camera.screenToWorld(p.x, p.y);
      this.editDrag = { id: f.def.id, sx: w.x, sy: w.y, dx: 0, dy: 0 };
      this.setEditSelection({ kind: "furniture", id: f.def.id });
      return true;
    }
    if (this.paintMode()) {
      beginChange();
      this.painting = true;
      this.lastPaint = null;
      this.paintAt(p.x, p.y);
      return true;
    }
    return false;
  }

  private editorMove(p: { x: number; y: number }) {
    const t = this.tileAt(p.x, p.y);
    this.hoverTile = { tx: t.tx, ty: t.ty };
    if (this.outDrag) {
      const d = this.outDrag;
      const nx = Math.round((d.ox + (t.wx - d.sx) / T) * 4) / 4;
      const ny = Math.round((d.oy + (t.wy - d.sy) / T) * 4) / 4;
      const cur = getOutObjects().find((o) => o.id === d.id);
      if (cur && (cur.x !== nx || cur.y !== ny)) {
        moveOutObj(d.id, nx, ny, !d.moved);
        d.moved = true;
        this.lastEditOutdoor = true;
      }
    } else if (this.editDrag) {
      const d = this.editDrag;
      const dx = Math.round((t.wx - d.sx) / T);
      const dy = Math.round((t.wy - d.sy) / T);
      if (dx !== d.dx || dy !== d.dy) {
        moveFurniture(d.id, dx - d.dx, dy - d.dy, d.dx === 0 && d.dy === 0);
        d.dx = dx;
        d.dy = dy;
      }
    } else if (this.painting) {
      this.paintAt(p.x, p.y);
    }
  }

  /** A click (no drag) in edit mode. */
  private editorClick(p: { x: number; y: number }) {
    const t = this.tileAt(p.x, p.y);
    if (this.editor.tool === "place" && this.editor.sprite) {
      const size = this.spriteSize(this.editor.sprite);
      const fp = footprintFor(this.editor.sprite, size?.w ?? T, size?.h ?? T);
      const id = addFurniture(this.editor.sprite, t.tx, t.ty, fp);
      this.setEditSelection({ kind: "furniture", id });
      return;
    }
    if (this.editor.tool === "select") {
      const room = roomAt(t.wx, t.wy);
      this.setEditSelection(room ? { kind: "room", id: room.id } : null);
    }
  }

  private editorKey(k: string, e: KeyboardEvent): boolean {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && k === "z") {
      if (e.shiftKey) redo();
      else undo();
      e.preventDefault();
      return true;
    }
    if (mod && k === "y") {
      redo();
      e.preventDefault();
      return true;
    }
    if (this.outSel) {
      if (k === "delete" || k === "backspace") {
        removeOutObj(this.outSel);
        this.outSel = null;
        this.lastEditOutdoor = true;
        e.preventDefault();
        return true;
      }
      if (k === "r" && !mod) {
        flipOutObj(this.outSel);
        this.lastEditOutdoor = true;
        return true;
      }
      if (k === "d" && !mod) {
        this.outSel = duplicateOutObj(this.outSel);
        this.lastEditOutdoor = true;
        return true;
      }
    }
    if (mod && k === "z" && !e.shiftKey && this.lastEditOutdoor && canUndoOutdoor()) {
      undoOutdoor();
      e.preventDefault();
      return true;
    }
    if ((k === "delete" || k === "backspace") && this.editSel?.kind === "furniture") {
      removeFurniture(this.editSel.id);
      this.setEditSelection(null);
      e.preventDefault();
      return true;
    }
    if (k === "r" && !mod && this.editSel?.kind === "furniture") {
      rotateFurniture(this.editSel.id);
      return true;
    }
    if (k === "escape") {
      this.outSel = null;
      this.setEditSelection(null);
      return true;
    }
    return false;
  }

  private drawEditorOverlay(ctx: CanvasRenderingContext2D) {
    const z = this.camera.zoom;
    // grid
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1 / z;
    ctx.beginPath();
    for (let x = 0; x <= this.map.cols; x++) {
      ctx.moveTo(x * T, 0);
      ctx.lineTo(x * T, WORLD_H);
    }
    for (let y = 0; y <= this.map.rows; y++) {
      ctx.moveTo(0, y * T);
      ctx.lineTo(WORLD_W, y * T);
    }
    ctx.stroke();

    // selection
    if (this.outSel) {
      const o = getOutObjects().find((i) => i.id === this.outSel);
      if (o) {
        const b = outObjBounds(o);
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2 / z;
        ctx.setLineDash([5 / z, 3 / z]);
        ctx.strokeRect(b.x0 - 2, b.y0 - 2, b.x1 - b.x0 + 4, b.y1 - b.y0 + 4);
        ctx.setLineDash([]);
      }
    }
    if (this.editSel?.kind === "furniture") {
      const id = this.editSel.id;
      const f = this.furniture.find((i) => i.def.id === id);
      if (f) {
        ctx.fillStyle = "rgba(239,68,68,0.28)";
        for (const b of f.def.blocks ?? []) ctx.fillRect(b.x * T, b.y * T, b.w * T, b.h * T);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2 / z;
        ctx.setLineDash([5 / z, 3 / z]);
        ctx.strokeRect(f.hit.x0 - 2, f.hit.y0 - 2, f.hit.x1 - f.hit.x0 + 4, f.hit.y1 - f.hit.y0 + 4);
        ctx.setLineDash([]);
      }
    } else if (this.editSel?.kind === "room") {
      const r = ROOM_BY_ID[this.editSel.id].rect;
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3 / z;
      ctx.strokeRect(r.x * T, r.y * T, r.w * T, r.h * T);
    }

    // hover tile / placement preview
    const h = this.hoverTile;
    if (!h) return;
    const tool = this.editor.tool;
    if (tool === "place" && this.editor.sprite) {
      const img = this.assets.get(this.editor.sprite);
      const size = this.spriteSize(this.editor.sprite);
      if (img && size) {
        const fp = footprintFor(this.editor.sprite, size.w, size.h);
        const x0 = h.tx - Math.floor((fp.w - 1) / 2);
        ctx.fillStyle = "rgba(56,189,248,0.25)";
        ctx.fillRect(x0 * T, (h.ty - fp.h + 1) * T, fp.w * T, fp.h * T);
        const b = contentBounds(img);
        const scale = this.editor.sprite.startsWith("plant.") && size.h > 60 ? 56 / size.h : 1;
        const fx = (x0 + fp.w / 2) * T;
        const fy = (h.ty + 1) * T - 2;
        ctx.globalAlpha = 0.65;
        ctx.drawImage(img, Math.round(fx - ((b.x0 + b.x1 + 1) / 2) * scale), Math.round(fy - (b.y1 + 1) * scale), img.naturalWidth * scale, img.naturalHeight * scale);
        ctx.globalAlpha = 1;
      }
    } else if (tool !== "select") {
      ctx.strokeStyle = tool === "wall" ? "#f87171" : tool === "erase" ? "#e2e8f0" : "#34d399";
      ctx.lineWidth = 2 / z;
      ctx.strokeRect(h.tx * T + 1, h.ty * T + 1, T - 2, T - 2);
    }
  }

  // =========================================================================
  // furniture placement
  // =========================================================================

  private placeFurniture() {
    this.furniture = [];
    for (const def of this.map.furniture) {
      const img = this.assets.get(def.sprite);
      if (!img) continue;
      const b = contentBounds(img);
      let scale = def.scale ?? 1;
      const contentH = b.y1 - b.y0 + 1;
      if (def.scale === undefined && def.sprite.startsWith("plant.") && contentH > 60) scale = 56 / contentH;
      const w = img.naturalWidth;
      const centerX = def.flipX ? w - (b.x0 + b.x1 + 1) / 2 : (b.x0 + b.x1 + 1) / 2;
      const dx = Math.round(def.fx - centerX * scale);
      const dy = Math.round(def.fy - (b.y1 + 1) * scale);
      const dw = Math.round(w * scale);
      const dh = Math.round(img.naturalHeight * scale);
      const hx0 = def.flipX ? dx + (w - 1 - b.x1) * scale : dx + b.x0 * scale;
      this.furniture.push({
        def,
        img,
        dx,
        dy,
        dw,
        dh,
        sortY: def.sortY ?? def.fy,
        hit: { x0: hx0, y0: dy + b.y0 * scale, x1: hx0 + (b.x1 - b.x0 + 1) * scale, y1: dy + (b.y1 + 1) * scale },
      });
      const rotation = def.rotation ?? 0;
      if (rotation) {
        const placed = this.furniture[this.furniture.length - 1];
        const cw = (b.x1 - b.x0 + 1) * scale;
        const ch = (b.y1 - b.y0 + 1) * scale;
        const sideways = rotation === 90 || rotation === 270;
        const rw = sideways ? ch : cw;
        const rh = sideways ? cw : ch;
        const cx = def.fx;
        const cy = def.fy - rh / 2;
        placed.rot = { rad: (rotation * Math.PI) / 180, cx, cy, ox: -((b.x0 + b.x1 + 1) / 2) * scale, oy: -((b.y0 + b.y1 + 1) / 2) * scale };
        placed.hit = { x0: cx - rw / 2, y0: cy - rh / 2, x1: cx + rw / 2, y1: cy + rh / 2 };
      }
    }
  }

  // =========================================================================
  // loop
  // =========================================================================

  private frame = (t: number) => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.frame);
    // Sub-step so low frame rates keep real-time speed; longer gaps (a
    // backgrounded tab) are capped at 1s instead of fast-forwarding.
    let remaining = Math.min(1, this.last ? (t - this.last) / 1000 : 0.016);
    this.last = t;
    while (remaining > 0) {
      const dt = Math.min(0.05, remaining);
      remaining -= dt;
      this.now += dt;
      this.update(dt);
    }
    if (this.canvas && this.canvas.offsetParent !== null) this.render();
  };

  private update(dt: number) {
    // keyboard: steer the player when there is one, otherwise pan the camera
    const kx = (this.keys.has("arrowright") || this.keys.has("d") ? 1 : 0) - (this.keys.has("arrowleft") || this.keys.has("a") ? 1 : 0);
    const ky = (this.keys.has("arrowdown") || this.keys.has("s") ? 1 : 0) - (this.keys.has("arrowup") || this.keys.has("w") ? 1 : 0);
    const controlled = this.characters.controlledId;
    if (controlled && this.ready && !this.editor.active) {
      const run = this.keys.has("shift");
      this.characters.setInput(kx, ky, run);
      // dust puffs behind a running founder
      if ((kx || ky) && run && this.now > this.nextDust) {
        this.nextDust = this.now + 0.12;
        const pc = this.characters.get(controlled);
        if (pc && !this.settings.reduceMotion) this.fx.dust(pc.x - kx * 6, pc.y);
      }
      if ((kx || ky) && this.camera.followId !== controlled) this.follow(controlled);
    } else if (kx || ky) {
      const pan = 420 * dt;
      this.camera.pan(-kx * pan, -ky * pan);
    }

    this.animations.setTime(this.now);
    if (this.ready) {
      this.characters.update(dt, this.now);
      this.props.tick(this.now);
    }
    this.fx.update(dt, this.now);

    // server room smoke while a failure is fresh
    if (this.props.server.status === "failure" && this.now - this.props.server.since < 10 && this.now > this.nextSmoke) {
      this.nextSmoke = this.now + 0.35;
      const rx = (35 + Math.floor(Math.random() * 7)) * T + 16;
      this.fx.smoke(rx, 17 * T + 4);
      if (Math.random() < 0.3) this.fx.sparks(rx, 18 * T, "#fbbf24", 4);
    }

    let follow: { x: number; y: number } | null = null;
    if (this.camera.followId) {
      const c = this.characters.get(this.camera.followId);
      if (c) follow = { x: c.x, y: c.y - 20 };
    }
    this.camera.update(dt, follow, this.settings.reduceMotion);
  }

  // =========================================================================
  // rendering
  // =========================================================================

  private outdoorLayer(night: boolean) {
    return (this.outdoorLayers[night ? 1 : 0] ??= buildOutdoorLayer(night));
  }

  private facadeLayer(night: boolean) {
    return (this.facadeLayers[night ? 1 : 0] ??= buildFacadeLayer(night));
  }

  /** Draw a painted layer, fading the night version in over the day version. */
  private drawPainted(ctx: CanvasRenderingContext2D, layer: (night: boolean) => HTMLCanvasElement, x: number, y: number, n: number, alpha = 1) {
    ctx.save();
    // zoomed out, averaging pixels keeps thin lines from breaking up
    ctx.imageSmoothingEnabled = this.camera.zoom * this.dpr < 1;
    ctx.globalAlpha = alpha;
    if (n < 1) ctx.drawImage(layer(false), x, y);
    ctx.globalAlpha = alpha * n;
    if (n > 0) ctx.drawImage(layer(true), x, y);
    ctx.restore();
  }

  private render() {
    const ctx = this.ctx;
    const canvas = this.canvas;
    if (!ctx || !canvas) return;
    const cam = this.camera;
    const dpr = this.dpr;
    const now = this.now;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = this.settings.night ? "#203b30" : "#79b54f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!this.ready || !this.staticLayer) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = `600 ${14 * dpr}px ui-sans-serif, system-ui`;
      ctx.textAlign = "center";
      ctx.fillText("Opening Gajanan's portfolio…", canvas.width / 2, canvas.height / 2);
      ctx.textAlign = "left";
      return;
    }

    const s = cam.zoom * dpr;
    const tx = Math.round(dpr * (cam.viewW / 2) - cam.x * s);
    const ty = Math.round(dpr * (cam.viewH / 2) - cam.y * s);
    ctx.setTransform(s, 0, 0, s, tx, ty);

    // ---- the neighbourhood outside, then the static world
    const secs = performance.now() / 1000;
    const rdt = Math.min(0.1, Math.max(0, secs - this.lastRenderAt));
    this.lastRenderAt = secs;
    const nightTarget = this.settings.night ? 1 : 0;
    if (this.nightT === null || this.settings.reduceMotion) this.nightT = nightTarget;
    else if (this.nightT < nightTarget) this.nightT = Math.min(1, this.nightT + rdt / 0.9);
    else if (this.nightT > nightTarget) this.nightT = Math.max(0, this.nightT - rdt / 0.9);
    const n = this.nightT;
    if (this.outdoorDirty) {
      this.outdoorDirty = false;
      this.outdoorLayers = [];
    }
    this.drawPainted(ctx, (night) => this.outdoorLayer(night), -OUT_MX * T, -OUT_MY * T, n);
    drawOutdoorLive(ctx, secs, n);
    const player = this.characters.characters.find((c) => c.dev.isPlayer);
    const target = player && !inBuilding(Math.floor(player.x / T), Math.floor((player.y - 4) / T)) ? 0 : 1;
    this.insideT += (target - this.insideT) * Math.min(1, rdt * 7);
    if (Math.abs(target - this.insideT) < 0.01) this.insideT = target;
    const inside = this.insideT;
    if (player) {
      const dx = Math.abs(player.x - ((32 + 1.5) * T));
      const dy = player.y - 40.5 * T;
      setFacadeDoorTarget(dx < 2.6 * T && dy > -2.5 * T && dy < 3.5 * T ? 1 : 0);
    }
    // the outside world is dimmed while you are indoors (less so when it is dark already)
    if (inside > 0.001) {
      const big = 6000;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-big, -big, WORLD_W + 2 * big, WORLD_H + 2 * big);
      for (const b of FOOT_BLOCKS) ctx.rect(b.x * T, b.y * T, b.w * T, b.h * T);
      ctx.clip("evenodd");
      ctx.fillStyle = `rgba(10,12,44,${(0.42 - 0.26 * n) * inside})`;
      ctx.fillRect(-big, -big, WORLD_W + 2 * big, WORLD_H + 2 * big);
      ctx.restore();
    }
    if (inside > 0.001) {
    ctx.drawImage(this.staticLayer, 0, 0);
    drawMeetingFloor(ctx, secs);
    drawAuditoriumFloor(ctx, secs);

    // ---- wall-mounted props
    for (const b of WALL_BOARDS) {
      if (b.id === "branchBoard") {
        if (!drawGithubBoard(ctx, b, now)) drawBranchBoard(ctx, b, this.props, now);
      }
      else if (b.id === "activityBoard") drawActivityBoard(ctx, b, this.props, now);
      else if (b.id === "issueBoard") drawIssueBoard(ctx, b, this.props, now);
      else if (b.id === "pipelineScreen") drawPipelineScreen(ctx, b, this.props, now);
    }
    drawClock(ctx, 23 * T + 16, 2 * T + 6, 0.72);
    drawReceptionClock(ctx, 38.3 * T, 29 * T + 8, 4.4 * T, 44);
    drawVisitorBoard(ctx, 31.2 * T, 29 * T + 8, 4.6 * T, 44, now);
    drawMeetingWall(ctx, secs);
    this.drawSlidingDoors(ctx, rdt);
    drawAuditoriumWall(ctx, secs);
    drawAlarmBeacon(ctx, 35 * T + 16, 15 * T + 12, this.props.server.status === "failure", now);

    // ---- floor-level highlights
    this.drawFloorHighlights(ctx, now);
    if (this.settings.showRoomLabels) this.drawRoomLabels(ctx);

    // ---- depth-sorted pass
    const list: Drawable[] = [];
    for (const f of this.furniture) list.push({ y: f.sortY, kind: "furniture", f });
    for (const c of this.characters.characters) list.push({ y: c.y, kind: "char", c });
    for (const ws of WORKSTATIONS) {
      const owner = this.characters.characters.find((c) => c.dev.deskId === ws.id);
      const deskFoot = ws.ty * T + 64;
      list.push({
        y: deskFoot + 0.5,
        kind: "custom",
        draw: () => this.drawWorkstationProp(ctx, ws.id, ws.tx * T, ws.ty * T, ws.facing, owner, now),
      });
    }
    list.push({
      y: 18 * T,
      kind: "custom",
      draw: () => drawAiTerminal(ctx, 31 * T, 16 * T - 4, now, this.hover?.kind === "poi" && this.hover.id === "aiTerminal"),
    });
    const hoverPoi = this.hover?.kind === "poi" ? this.hover.id : null;
    for (const e of cabinProps(ctx, secs, hoverPoi)) list.push({ y: e.y, kind: "custom", draw: e.draw });
    for (const e of workshopProps(ctx, secs, hoverPoi)) list.push({ y: e.y, kind: "custom", draw: e.draw });
    for (const e of resumeTableProps(ctx, secs, hoverPoi)) list.push({ y: e.y, kind: "custom", draw: e.draw });
    for (const e of auditoriumProps(ctx, secs, hoverPoi)) list.push({ y: e.y, kind: "custom", draw: e.draw });
    list.sort((a, b) => a.y - b.y);
    for (const d of list) {
      if (d.kind === "furniture") this.drawFurniture(ctx, d.f, now);
      else if (d.kind === "char") this.drawCharacter(ctx, d.c, now);
      else d.draw();
    }

    // ---- world-space effects
    this.fx.drawParticles(ctx);
    if (this.props.server.status === "failure" && now - this.props.server.since < 10) {
      const r = ROOM_BY_ID.server.rect;
      ctx.fillStyle = `rgba(239,68,68,${0.1 + 0.08 * Math.sin(now * 8)})`;
      ctx.fillRect(r.x * T, r.y * T, r.w * T, r.h * T);
    }
    drawInteriorNight(ctx, n * inside);

    }

    // ---- the building from outside: glass facade fades out as you step in
    if (inside < 0.999) {
      this.drawPainted(ctx, (night) => this.facadeLayer(night), -FACADE_PAD, -FACADE_PAD, n, 1 - inside);
      drawFacadeLive(ctx, secs, 1 - inside, n);
      if (inside <= 0.001 && player) this.drawCharacter(ctx, player, now);
    }

    if (this.editor.active) this.drawEditorOverlay(ctx);

    // ---- screen-space overlays (crisp text)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawOverlays(ctx, now);
  }

  /** Glass sliding doors in every interior doorway: they part when someone walks up. */
  private drawSlidingDoors(ctx: CanvasRenderingContext2D, dt: number) {
    const doors = [
      ...DOOR_FRAMES_V.map((d) => ({ key: `v${d.tx},${d.ty}`, x: d.tx * T, y: d.ty * T, w: T, h: 2 * T, vertical: true })),
      ...DOOR_FRAMES_H.map((d) => ({ key: `h${d.tx},${d.ty}`, x: d.tx * T, y: d.ty * T + 4, w: 2 * T, h: d.h * T - 8, vertical: false })),
    ];
    for (const d of doors) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      let near = false;
      for (const c of this.characters.characters) {
        if (Math.abs(c.x - cx) < d.w / 2 + 40 && Math.abs(c.y - cy) < d.h / 2 + 40) {
          near = true;
          break;
        }
      }
      const cur = this.doorOpen[d.key] ?? 0;
      const open = cur + ((near ? 1 : 0) - cur) * Math.min(1, dt * 9);
      this.doorOpen[d.key] = open;
      ctx.save();
      ctx.beginPath();
      ctx.rect(d.x, d.y, d.w, d.h);
      ctx.clip();
      for (const side of [0, 1]) {
        let x: number, y: number, w: number, h: number;
        if (d.vertical) {
          w = T - 12;
          h = d.h / 2;
          x = d.x + 6;
          y = side ? d.y + h + open * h : d.y - open * h;
        } else {
          w = d.w / 2;
          h = d.h;
          x = side ? d.x + w + open * w : d.x - open * w;
          y = d.y;
        }
        const g = ctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, "rgba(170,235,255,0.72)");
        g.addColorStop(1, "rgba(80,150,215,0.72)");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        if (d.vertical) ctx.fillRect(x + 3, y + 5, 3, h - 10);
        else ctx.fillRect(x + 5, y + 6, 3, h - 12);
      }
      ctx.restore();
    }
  }

  private drawFurniture(ctx: CanvasRenderingContext2D, f: PlacedFurniture, now: number) {
    const hovered = this.hover?.kind === "poi" && f.def.interact?.kind === "poi" && f.def.interact.id === this.hover.id;
    if (f.rot) {
      ctx.save();
      ctx.translate(f.rot.cx, f.rot.cy);
      ctx.rotate(f.rot.rad);
      if (f.def.flipX) ctx.scale(-1, 1);
      ctx.drawImage(f.img, f.rot.ox, f.rot.oy, f.dw, f.dh);
      ctx.restore();
    } else if (f.def.flipX) {
      ctx.save();
      ctx.translate(f.dx + f.dw, f.dy);
      ctx.scale(-1, 1);
      ctx.drawImage(f.img, 0, 0, f.dw, f.dh);
      ctx.restore();
    } else {
      ctx.drawImage(f.img, f.dx, f.dy, f.dw, f.dh);
    }
    if (f.def.tag === "rack") {
      const idx = Number(f.def.id.split("-").pop()) + (f.def.id.includes("-b-") ? 7 : 0);
      drawRackLeds(ctx, f.dx, f.dy, idx, this.props.server.status, this.props.server.since, now);
    } else if (f.def.tag === "review-tv") {
      drawReviewScreen(ctx, f.dx + 35, f.dy + 35, 91, 59, this.props, now);
    } else if (f.def.tag === "pair-desk") {
      drawLaptop(ctx, f.dx + 30, f.dy + 6, "on", now);
      drawLaptop(ctx, f.dx + 78, f.dy + 6, "away", now);
    }
    if (hovered) {
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 1;
      ctx.strokeRect(f.hit.x0 - 1.5, f.hit.y0 - 1.5, f.hit.x1 - f.hit.x0 + 3, f.hit.y1 - f.hit.y0 + 3);
    }
  }

  private drawWorkstationProp(ctx: CanvasRenderingContext2D, wsId: string, x: number, y: number, facing: "up" | "down", owner: Character | undefined, now: number) {
    const seed = wsId.charCodeAt(wsId.length - 1) * 7 + (wsId.includes("b") ? 3 : 0);
    const atDesk = owner?.seatedAt === wsId;
    if (facing === "up") {
      const error = owner?.monitor === "error";
      const img = this.assets.get(error ? "obj.computer-error" : "obj.computer");
      if (img) ctx.drawImage(img, x, y - 22);
      if (!error) {
        if (!owner) {
          // monitor off
        } else if (atDesk) drawCodeScreen(ctx, x + 21, y - 22 + 23, 38, 17, seed, now);
        else drawIdleScreen(ctx, x + 21, y - 22 + 23, 38, 17, seed, now);
      } else if (Math.floor(now * 3) % 2 === 0) {
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 19.5, y - 22 + 21.5, 41, 20);
      }
    } else {
      if (!owner) {
        const plant = this.assets.get("plant.12");
        if (plant) {
          const b = contentBounds(plant);
          const sc = Math.min(1, 30 / (b.y1 - b.y0 + 1));
          ctx.drawImage(plant, x + 6, y + 28 - (b.y1 + 1) * sc, plant.naturalWidth * sc, plant.naturalHeight * sc);
        }
        ctx.fillStyle = "#1d1622";
        ctx.fillRect(x + 40, y + 16, 8, 9);
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(x + 41, y + 17, 6, 7);
        ctx.fillStyle = "#93c5fd";
        ctx.fillRect(x + 41, y + 19, 6, 2);
        return;
      }
      drawLaptop(ctx, x + 30, y + 12, owner.monitor === "error" ? "error" : atDesk ? "on" : "away", now);
    }
  }

  private drawCharacter(ctx: CanvasRenderingContext2D, c: Character, now: number) {
    const frame = this.characters.frameOf(c, now);
    const img = this.sprites.frame(c.id, c.dev.appearance, c.pose, c.dir, frame, c.diag);
    const shake = c.pose === "alert" && !this.settings.reduceMotion ? Math.round(Math.sin(now * 40) * 0.8) : 0;
    const x = Math.round(c.x - ANCHOR_X + shake);
    const y = Math.round(c.y - ANCHOR_Y - c.jump);
    if (!c.isSeated) {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 9 - c.jump * 0.4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const selected = this.selection?.kind === "character" && this.selection.id === c.id;
    const hovered = this.hover?.kind === "character" && this.hover.id === c.id;
    if (selected || hovered) {
      // silhouette glow
      ctx.globalAlpha = selected ? 0.9 : 0.6;
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        ctx.filter = "brightness(0) invert(1)";
        ctx.drawImage(img, x + ox, y + oy);
      }
      ctx.filter = "none";
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(img, x, y);
  }

  private drawFloorHighlights(ctx: CanvasRenderingContext2D, now: number) {
    for (const h of this.fx.highlights) {
      const color = TONE_COLORS[h.tone];
      const pulse = 0.5 + 0.5 * Math.sin((now - h.start) * 6);
      const fade = Math.min(1, (h.until - now) / 0.6);
      if (h.at.kind === "room") {
        const r = ROOM_BY_ID[h.at.id].rect;
        ctx.globalAlpha = (0.08 + 0.1 * pulse) * fade;
        ctx.fillStyle = color;
        ctx.fillRect(r.x * T, r.y * T, r.w * T, r.h * T);
        ctx.globalAlpha = 0.85 * fade;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(r.x * T + 1.5, r.y * T + 1.5, r.w * T - 3, r.h * T - 3);
        ctx.globalAlpha = 1;
      } else {
        let p: { x: number; y: number } | null = null;
        if (h.at.kind === "actor") {
          const c = this.characters.get(h.at.actorId);
          if (c) p = { x: c.x, y: c.y };
        } else p = this.characters.pointOf(h.at);
        if (!p) continue;
        if (h.at.kind === "poi") {
          const poi = POI_BY_ID[h.at.id];
          const slot = poi.slots[0];
          p = { x: slot.tx * T + 16, y: slot.ty * T + 22 };
          const poiId: string = h.at.id;
          const board = WALL_BOARDS.find((b) => b.id === poiId);
          if (board) {
            ctx.globalAlpha = (0.5 + 0.4 * pulse) * fade;
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.strokeRect(board.x - 6, board.y - 6, board.w + 12, board.h + 12);
            ctx.globalAlpha = 1;
          }
        }
        ctx.globalAlpha = (0.35 + 0.35 * pulse) * fade;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 16 + pulse * 4, 6 + pulse * 1.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.18 * fade;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    // selected / hovered room outline
    const roomSel = this.selection?.kind === "room" ? this.selection.id : null;
    const roomHover = this.hover?.kind === "room" ? this.hover.id : null;
    for (const id of [roomSel, roomHover]) {
      if (!id) continue;
      const room = ROOM_BY_ID[id];
      ctx.strokeStyle = room.accent;
      ctx.globalAlpha = id === roomSel ? 0.9 : 0.45;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(room.rect.x * T + 2, room.rect.y * T + 2, room.rect.w * T - 4, room.rect.h * T - 4);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    // selected character ring
    if (this.selection?.kind === "character") {
      const c = this.characters.get(this.selection.id);
      if (c) {
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 13, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  private drawRoomLabels(ctx: CanvasRenderingContext2D) {
    ctx.font = "700 10px ui-sans-serif, system-ui, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    for (const room of ROOMS) {
      const { x, y } = room.label;
      ctx.fillStyle = "rgba(20,16,28,0.38)";
      ctx.beginPath();
      ctx.moveTo(x, y - 18);
      ctx.lineTo(x - 6, y - 10);
      ctx.lineTo(x + 6, y - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillText(room.name.toUpperCase(), x, y);
    }
    ctx.textAlign = "left";
  }

  private drawOverlays(ctx: CanvasRenderingContext2D, now: number) {
    const cam = this.camera;
    ctx.font = UI_FONT;
    ctx.textBaseline = "alphabetic";

    // name tags
    const showNames = this.settings.showNames && cam.zoom >= 0.6;
    for (const c of this.characters.characters) {
      if (this.insideT < 0.5 && !c.dev.isPlayer) continue;
      const headY = c.y - (c.isSeated ? 32 : 42) - c.jump;
      const p = cam.worldToScreen(c.x, headY);
      const selected = this.selection?.kind === "character" && this.selection.id === c.id;
      const hovered = this.hover?.kind === "character" && this.hover.id === c.id;
      let top = p.y;
      if (showNames || selected || hovered || c.highlightUntil > now) {
        const label = c.dev.name.split(" ")[0];
        ctx.font = UI_FONT;
        const tw = ctx.measureText(label).width;
        const w = tw + 20;
        const h = 17;
        const bx = Math.round(p.x - w / 2);
        const by = Math.round(p.y - h - 4);
        ctx.fillStyle = selected ? "rgba(255,255,255,0.95)" : "rgba(17,14,26,0.82)";
        this.roundRect(ctx, bx, by, w, h, 8);
        ctx.fill();
        ctx.fillStyle = c.dev.color;
        ctx.beginPath();
        ctx.arc(bx + 9, by + h / 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
        if (c.eventBusy) {
          ctx.strokeStyle = c.dev.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx + 9, by + h / 2, 5 + (Math.sin(now * 6) + 1), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = selected ? "#0f172a" : "#f1f5f9";
        ctx.fillText(label, bx + 15, by + 12.5);
        top = by;
      }
      if (c.highlightUntil > now) {
        const bob = Math.sin(now * 6) * 3;
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.moveTo(p.x, top - 6 + bob);
        ctx.lineTo(p.x - 7, top - 16 + bob);
        ctx.lineTo(p.x + 7, top - 16 + bob);
        ctx.closePath();
        ctx.fill();
        top -= 16;
      }
      // emote
      if (c.emote) {
        const e = EMOTE_GLYPH[c.emote.icon];
        const t = now - c.emote.start;
        const pop = Math.min(1, t / 0.18);
        const r = 10 * (0.6 + 0.4 * pop);
        const ex = p.x + (c.bubble ? 0 : 0);
        const ey = top - 16 + Math.sin(now * 5) * 1.5;
        ctx.fillStyle = "#1d1622";
        ctx.beginPath();
        ctx.arc(ex, ey, r + 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = e.bg;
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = e.fg;
        ctx.font = "800 13px ui-sans-serif, system-ui, Segoe UI Symbol, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(e.g, ex, ey + 4.5);
        ctx.textAlign = "left";
        top = ey - r - 2;
      }
      // persistent marker ("!" = has a question for you)
      if (c.marker && !c.emote) {
        const e = EMOTE_GLYPH[c.marker];
        const bounce = this.settings.reduceMotion ? 0 : Math.abs(Math.sin(now * 4)) * 4;
        const ex = p.x;
        const ey = top - 18 - bounce;
        ctx.fillStyle = "#2a2350";
        ctx.beginPath();
        ctx.arc(ex, ey, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = e.bg;
        ctx.beginPath();
        ctx.arc(ex, ey, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = e.fg;
        ctx.font = "900 15px ui-sans-serif, system-ui, Segoe UI Symbol, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(e.g, ex, ey + 5);
        ctx.textAlign = "left";
        top = ey - 13;
      }
      // speech bubble
      if (c.bubble) this.drawBubble(ctx, p.x, top - 4, c.bubble.text, c.bubble.tone);
    }

    // alert banners
    for (const a of this.fx.alerts) {
      let p: { x: number; y: number } | null;
      if (a.at.kind === "actor") {
        const c = this.characters.get(a.at.actorId);
        p = c ? cam.worldToScreen(c.x, c.y - 100) : null;
      } else if (a.at.kind === "room") {
        const r = ROOM_BY_ID[a.at.id].rect;
        p = cam.worldToScreen((r.x + r.w / 2) * T, (r.y + 2) * T);
      } else {
        const wp = this.characters.pointOf(a.at);
        p = wp ? cam.worldToScreen(wp.x, wp.y - 40) : null;
      }
      if (!p) continue;
      const t = now - a.start;
      const scale = (this.settings.reduceMotion ? 1 : Math.min(1, t / 0.2)) * (1 + 0.04 * Math.sin(now * 10));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(scale, scale);
      ctx.font = "800 12px ui-sans-serif, system-ui, Segoe UI, sans-serif";
      const text = `⚠ ${a.text}`;
      const w = ctx.measureText(text).width + 22;
      const color = TONE_COLORS[a.tone];
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      this.roundRect(ctx, -w / 2 + 2, -13 + 3, w, 26, 6);
      ctx.fill();
      ctx.fillStyle = a.tone === "error" ? "#dc2626" : color;
      this.roundRect(ctx, -w / 2, -13, w, 26, 6);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(text, 0, 4);
      ctx.textAlign = "left";
      ctx.restore();
    }

    // hover tooltip for objects and rooms
    if (this.hover && this.hover.kind !== "character" && this.drag === null) {
      const label = this.hover.kind === "poi" ? POI_BY_ID[this.hover.id]?.name : ROOM_BY_ID[this.hover.id]?.name;
      if (label && this.lastPointer) {
        ctx.font = UI_FONT;
        const w = ctx.measureText(label).width + 16;
        const x = Math.min(this.lastPointer.x + 14, cam.viewW - w - 4);
        const y = this.lastPointer.y + 18;
        ctx.fillStyle = "rgba(17,14,26,0.9)";
        this.roundRect(ctx, x, y, w, 20, 6);
        ctx.fill();
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText(label, x + 8, y + 14);
      }
    }
  }

  private drawBubble(ctx: CanvasRenderingContext2D, x: number, bottom: number, text: string, tone: Tone) {
    ctx.font = "500 11px ui-sans-serif, system-ui, Segoe UI, sans-serif";
    const maxW = 170;
    const words = text.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(next).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else cur = next;
    }
    if (cur) lines.push(cur);
    const shown = lines.slice(0, 2);
    const w = Math.min(maxW, Math.max(...shown.map((l) => ctx.measureText(l).width))) + 16;
    const h = shown.length * 14 + 9;
    const bx = Math.round(x - w / 2);
    const by = Math.round(bottom - h - 6);
    const border = tone === "error" ? "#ef4444" : tone === "success" ? "#22c55e" : tone === "warning" ? "#f59e0b" : "#1d1622";
    ctx.fillStyle = "#ffffff";
    this.roundRect(ctx, bx, by, w, h, 7);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 5, by + h - 0.5);
    ctx.lineTo(x, by + h + 6);
    ctx.lineTo(x + 5, by + h - 0.5);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 5, by + h);
    ctx.lineTo(x, by + h + 6);
    ctx.lineTo(x + 5, by + h);
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    shown.forEach((l, i) => ctx.fillText(l, bx + 8, by + 15 + i * 14));
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // =========================================================================
  // picking & input
  // =========================================================================

  private lastPointer: { x: number; y: number } | null = null;

  pick(sx: number, sy: number): WorldSelection {
    const w = this.camera.screenToWorld(sx, sy);
    if (this.insideT < 0.5 && !this.editor.active) return null;
    // characters, front-most first
    const chars = [...this.characters.characters].sort((a, b) => b.y - a.y);
    for (const c of chars) {
      const top = c.y - (c.isSeated ? 31 : 40) - c.jump;
      if (w.x >= c.x - 11 && w.x <= c.x + 11 && w.y >= top && w.y <= c.y + 2) return { kind: "character", id: c.id };
    }
    // wall boards
    for (const b of WALL_BOARDS) {
      if (w.x >= b.x && w.x <= b.x + b.w && w.y >= b.y && w.y <= b.y + b.h) {
        if (b.id === "pipelineScreen") return { kind: "room", id: "server" };
        if (b.id === "reviewChecklist") return { kind: "room", id: "review" };
        return { kind: "poi", id: b.id };
      }
    }
    // AI terminal
    if (w.x >= 31 * T && w.x <= 32 * T && w.y >= 16 * T - 6 && w.y <= 18 * T) return { kind: "poi", id: "aiTerminal" };
    // interactive furniture (front-most first)
    const items = this.furniture.filter((f) => f.def.interact).sort((a, b) => b.sortY - a.sortY);
    for (const f of items) {
      if (w.x >= f.hit.x0 && w.x <= f.hit.x1 && w.y >= f.hit.y0 && w.y <= f.hit.y1) {
        const it = f.def.interact!;
        return it.kind === "poi" ? { kind: "poi", id: it.id } : { kind: "room", id: it.id };
      }
    }
    if (w.x < 0 || w.y < 0 || w.x > WORLD_W || w.y > WORLD_H) return null;
    const room = roomAt(w.x, w.y);
    return room ? { kind: "room", id: room.id } : null;
  }

  private bindInput(canvas: HTMLCanvasElement) {
    const local = (e: PointerEvent | WheelEvent | MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const p = local(e);
      this.pointers.set(e.pointerId, p);
      if (this.editor.active && this.pointers.size === 1 && e.button === 0 && this.editorDown(p)) {
        this.drag = null;
        return;
      }
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.drag = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, moved: true, pinch: Math.hypot(a.x - b.x, a.y - b.y) };
      } else {
        this.drag = { x: p.x, y: p.y, moved: false };
      }
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      this.lastPointer = p;
      if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, p);
      if (this.editor.active) {
        this.editorMove(p);
        if (this.editDrag || this.painting) return;
      }
      if (this.drag) {
        if (this.drag.pinch && this.pointers.size === 2) {
          const [a, b] = [...this.pointers.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          this.camera.zoomAt(mid.x, mid.y, d / this.drag.pinch);
          this.camera.pan(mid.x - this.drag.x, mid.y - this.drag.y);
          this.drag = { x: mid.x, y: mid.y, moved: true, pinch: d };
          return;
        }
        const dx = p.x - this.drag.x;
        const dy = p.y - this.drag.y;
        if (!this.drag.moved && Math.hypot(dx, dy) > 4) this.drag.moved = true;
        if (this.drag.moved) {
          this.camera.pan(dx, dy);
          this.drag.x = p.x;
          this.drag.y = p.y;
          canvas.style.cursor = "grabbing";
        }
        return;
      }
      if (this.editor.active) {
        if (this.hover) {
          this.hover = null;
          this.cb.onHover?.(null);
        }
        const tool = this.editor.tool;
        canvas.style.cursor = tool === "select" ? (this.pickFurniture(p.x, p.y) || this.pickOutdoor(p.x, p.y) ? "move" : "grab") : tool === "place" ? "copy" : "crosshair";
        return;
      }
      const h = this.pick(p.x, p.y);
      if (JSON.stringify(h) !== JSON.stringify(this.hover)) {
        this.hover = h;
        this.cb.onHover?.(h);
      }
      canvas.style.cursor = h && (h.kind === "character" || h.kind === "poi") ? "pointer" : "grab";
    };
    const onUp = (e: PointerEvent) => {
      const p = local(e);
      this.pointers.delete(e.pointerId);
      if (this.outDrag) {
        this.outDrag = null;
        this.drag = null;
        return;
      }
      if (this.editDrag || this.painting) {
        this.editDrag = null;
        this.painting = false;
        this.drag = null;
        return;
      }
      const wasClick = this.drag && !this.drag.moved;
      this.drag = this.pointers.size ? { ...p, moved: true } : null;
      canvas.style.cursor = "grab";
      if (wasClick && this.editor.active) {
        this.editorClick(p);
      } else if (wasClick) {
        let sel = this.pick(p.x, p.y);
        // clicking bare floor while a card is open just closes it
        if (sel?.kind === "room" && this.selection) sel = null;
        this.selection = sel;
        if (sel?.kind !== "character") this.camera.followId = null;
        this.cb.onSelect?.(sel);
      }
    };
    const onLeave = () => {
      this.lastPointer = null;
      if (this.hover) {
        this.hover = null;
        this.cb.onHover?.(null);
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      this.camera.zoomAt(p.x, p.y, factor);
    };
    const onDbl = (e: MouseEvent) => {
      const p = local(e);
      this.camera.zoomAt(p.x, p.y, 1.6);
    };
    const isTyping = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e) || !this.canvas || this.canvas.offsetParent === null) return;
      const k = e.key.toLowerCase();
      if (this.editor.active && this.editorKey(k, e)) return;
      if (k === "shift") this.keys.add("shift");
      if (["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d"].includes(k)) {
        this.keys.add(k);
        if (!this.characters.controlledId) this.camera.followId = null;
        if (k.startsWith("arrow")) e.preventDefault();
      } else if (k === "e" && this.characters.controlledId && !this.editor.active) {
        const near = this.characters.nearestInteractable(this.characters.controlledId);
        if (near) {
          // turn to face what you use
          this.characters.faceToward(this.characters.controlledId, near.kind === "poi" ? { kind: "poi", id: near.id } : { kind: "actor", actorId: near.id });
          this.selection = near;
          this.cb.onSelect?.(near);
        }
      } else if (k === "+" || k === "=") this.zoomIn();
      else if (k === "-" || k === "_") this.zoomOut();
      else if (k === "0") this.fit();
      else if (k === "escape") {
        this.selection = null;
        this.camera.followId = null;
        this.cb.onSelect?.(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
    const onBlur = () => this.keys.clear();
    const ro = new ResizeObserver(() => this.resizeToCanvas());
    ro.observe(canvas);

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("dblclick", onDbl);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";
    this.cleanup.push(() => {
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("dblclick", onDbl);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    });
  }
}
