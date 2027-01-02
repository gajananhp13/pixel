/**
 * CharacterManager: owns every developer avatar, runs their step scripts
 * (walk / pose / say / emote / effect), pathfinding, seating and the ambient
 * "office life" behaviour shown between real events.
 */
import type { Dir, EmoteIcon, PoiId, Pose, ScriptStep, WorldEffect, WorldTarget } from "@/animation/types";
import type { Developer } from "@/data/types";
import { Character, type Diag, type QueuedStep, type Waypoint } from "./Character";
import { findPath } from "../world/Pathfinder";
import type { TileMap } from "../world/TileMap";
import { POI_BY_ID, ROOM_BY_ID, T, WORKSTATION_BY_ID, type Workstation } from "../world/officeLayout";
import { POSE_FPS } from "../render/SpriteFactory";
import { CHAT_LINES, COFFEE_LINES } from "@/game/copy";

const WALK_SPEED = 74; // px per second
/** Keyboard-controlled walking speed (px per second, independent of sim speed). */
const PLAYER_SPEED = 120;
/** Speed while holding Shift. */
const RUN_SPEED = 210;
/** How close (in tiles) a character must be to use something. */
export const INTERACT_RANGE = 2.5;

export interface CharacterStatus {
  id: string;
  status: string;
  seated: boolean;
  eventBusy: boolean;
}

export class CharacterManager {
  readonly characters: Character[] = [];
  private byId = new Map<string, Character>();
  private slotOwners = new Map<string, string>();
  private now = 0;
  ambientEnabled = true;
  speed = 1;
  onStatus: ((s: CharacterStatus) => void) | null = null;
  private lastStatus = new Map<string, string>();
  /** The character steered by the keyboard (the player), if any. */
  controlledId: string | null = null;
  private input = { x: 0, y: 0, run: false };

  constructor(
    team: Developer[],
    private map: TileMap,
  ) {
    for (const dev of team) {
      const c = new Character(dev);
      const ws = WORKSTATION_BY_ID[dev.deskId] as Workstation | undefined;
      if (ws) {
        c.x = ws.seat.x;
        c.y = ws.seat.y;
        c.dir = ws.facing;
        c.seatedAt = ws.id;
        c.setPose("type");
      } else {
        const t = dev.home ? map.nearestWalkable(dev.home.tx, dev.home.ty) : map.nearestWalkable(20, 15);
        c.x = t.tx * T + 16;
        c.y = t.ty * T + 22;
        if (dev.home) c.dir = dev.home.face;
        c.setPose("idle");
      }
      c.animTime = Math.random() * 3;
      c.nextAmbientAt = 8 + Math.random() * 40;
      c.blinkAt = Math.random() * 4;
      this.characters.push(c);
      this.byId.set(c.id, c);
    }
  }

  get(id: string) {
    return this.byId.get(id);
  }

  // -------------------------------------------------------------------------
  // public commands
  // -------------------------------------------------------------------------

  /** Queue an event script. Ambient work is interrupted. */
  enqueue(actorId: string, steps: ScriptStep[], onEffect?: (e: WorldEffect) => void) {
    const c = this.byId.get(actorId);
    if (!c) return;
    this.cancelAmbient(c);
    for (const step of steps) c.queue.push({ step, ambient: false, onEffect });
    c.eventBusy = true;
  }

  /** Make up to `count` nearby, non-busy characters react. */
  crowd(opts: { pose?: Pose; emote?: EmoteIcon; count: number; ms: number; excludeIds: string[]; near?: { x: number; y: number } }) {
    const candidates = this.characters
      .filter((c) => !opts.excludeIds.includes(c.id) && !c.eventBusy && !c.dev.isPlayer)
      .map((c) => ({ c, d: opts.near ? Math.hypot(c.x - opts.near.x, c.y - opts.near.y) : Math.random() }))
      .sort((a, b) => a.d - b.d)
      .slice(0, opts.count);
    candidates.forEach(({ c }, i) => {
      this.cancelAmbient(c);
      const steps: ScriptStep[] = [{ op: "wait", ms: 150 + i * 220 }];
      if (opts.emote) steps.push({ op: "emote", icon: opts.emote, ms: opts.ms });
      if (opts.pose) {
        steps.push({ op: "pose", pose: opts.pose, ms: opts.ms, face: "down", status: opts.pose === "cheer" ? "Celebrating" : undefined });
        steps.push({ op: "returnToDesk" });
      }
      for (const step of steps) c.queue.push({ step, ambient: false });
      c.eventBusy = true;
    });
  }

  highlight(id: string, ms: number) {
    const c = this.byId.get(id);
    if (c) c.highlightUntil = this.now + ms / 1000;
  }

  /** Put a character on a tile, standing (used when the player arrives at the office). */
  placeAt(id: string, tx: number, ty: number, face: Dir) {
    const c = this.byId.get(id);
    if (!c) return;
    c.queue = [];
    c.running = null;
    c.eventBusy = false;
    c.seatedAt = null;
    this.releaseSlot(c);
    const t = this.map.nearestWalkable(tx, ty);
    c.x = t.tx * T + 16;
    c.y = t.ty * T + 22;
    c.dir = face;
    c.setPose("idle");
  }

  /** Keyboard direction for the controlled character (-1..1 on each axis). */
  setInput(x: number, y: number, run = false) {
    this.input = { x, y, run };
  }

  /** Player id, if the player is currently sprinting. */
  isSprinting(id: string) {
    const c = this.byId.get(id);
    return !!c && c.sprinting && c.pose === "run";
  }

  setMarker(id: string, icon: Character["marker"]) {
    const c = this.byId.get(id);
    if (c) c.marker = icon;
  }

  /** Sit a character at its own workstation (no walking). */
  seat(id: string) {
    const c = this.byId.get(id);
    const ws = c ? WORKSTATION_BY_ID[c.dev.deskId] : undefined;
    if (!c || !ws) return;
    c.running = null;
    this.releaseSlot(c);
    this.arrive(c, ws.facing, ws.id);
  }

  /** Turn a character to face a target. */
  faceToward(id: string, target: WorldTarget) {
    const c = this.byId.get(id);
    const p = this.pointOf(target);
    if (!c || !p || c.isSeated) return;
    const dx = p.x - c.x;
    const dy = p.y + 20 - c.y;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
    c.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
  }

  /** Distance in tiles from a character to where a target can be used. */
  distanceTo(id: string, target: WorldTarget): number {
    const c = this.byId.get(id);
    if (!c) return Infinity;
    const d = (x: number, y: number) => Math.hypot(x - c.x, y - c.y) / T;
    switch (target.kind) {
      case "poi": {
        const poi = POI_BY_ID[target.id];
        if (!poi) return Infinity;
        return Math.min(...poi.slots.map((s) => d(s.tx * T + 16, s.ty * T + 22)));
      }
      case "actor": {
        const o = this.byId.get(target.actorId);
        return o && o !== c ? d(o.x, o.y) : o === c ? 0 : Infinity;
      }
      case "desk": {
        const owner = this.byId.get(target.actorId);
        const ws = owner ? WORKSTATION_BY_ID[owner.dev.deskId] : undefined;
        if (!ws) return Infinity;
        if (c.seatedAt === ws.id) return 0;
        return Math.min(d(ws.approach.tx * T + 16, ws.approach.ty * T + 22), d(ws.seat.x, ws.seat.y));
      }
      case "room": {
        const r = ROOM_BY_ID[target.id];
        const t = this.map.tileOf(c.x, c.y);
        return r && t.tx >= r.rect.x && t.tx < r.rect.x + r.rect.w && t.ty >= r.rect.y && t.ty < r.rect.y + r.rect.h ? 0 : Infinity;
      }
    }
  }

  /** Nearest point of interest or other character within reach of `id`. */
  nearestInteractable(id: string): { kind: "poi"; id: PoiId } | { kind: "character"; id: string } | null {
    const me = this.byId.get(id);
    if (!me) return null;
    let best: { kind: "poi"; id: PoiId } | { kind: "character"; id: string } | null = null;
    let bestD = INTERACT_RANGE;
    // feet sit a few px above c.y; walls must not stand between you and the target
    const seen = (x: number, y: number) => this.map.clearLine(me.x, me.y - 6, x, y);
    for (const o of this.characters) {
      if (o.id === id) continue;
      const dd = this.distanceTo(id, { kind: "actor", actorId: o.id });
      if (dd < bestD && seen(o.x, o.y - 6)) {
        bestD = dd;
        best = { kind: "character", id: o.id };
      }
    }
    for (const poi of Object.values(POI_BY_ID)) {
      let dd = Infinity;
      let slot: { x: number; y: number } | null = null;
      for (const s of poi.slots) {
        const p = { x: s.tx * T + 16, y: s.ty * T + 22 };
        const d = Math.hypot(p.x - me.x, p.y - me.y) / T;
        if (d < dd) {
          dd = d;
          slot = p;
        }
      }
      if (slot && dd < bestD - 0.3 && seen(slot.x, slot.y - 6)) {
        bestD = dd;
        best = { kind: "poi", id: poi.id };
      }
    }
    return best;
  }

  /** Can a character's feet stand at (x, y)? */
  private canStand(x: number, y: number) {
    const hw = 7;
    const pts = [
      [x - hw, y - 8],
      [x + hw, y - 8],
      [x - hw, y + 3],
      [x + hw, y + 3],
    ];
    return pts.every(([px, py]) => this.map.isWalkableWorld(Math.floor(px / T), Math.floor(py / T), (px / T) % 1 < 0 ? 1 + ((px / T) % 1) : (px / T) % 1, (py / T) % 1 < 0 ? 1 + ((py / T) % 1) : (py / T) % 1));
  }

  private standUp(c: Character) {
    const ws = c.seatedAt ? WORKSTATION_BY_ID[c.seatedAt] : undefined;
    c.seatedAt = null;
    if (ws) {
      const pt = this.tileCenter(ws.approach.tx, ws.approach.ty);
      c.x = pt.x;
      c.y = pt.y;
    }
  }

  /** Move the controlled character by keyboard input. Returns true while moving. */
  private steer(c: Character, dt: number): boolean {
    const { x, y, run } = this.input;
    if (!x && !y) {
      c.sprinting = false;
      c.diag = "none";
      return false;
    }
    c.queue = [];
    c.running = null;
    c.eventBusy = false;
    if (c.isSeated) this.standUp(c);
    this.releaseSlot(c);
    const len = Math.hypot(x, y);
    const step = (run ? RUN_SPEED : PLAYER_SPEED) * dt;
    const nx = c.x + (x / len) * step;
    const ny = c.y + (y / len) * step;
    if (this.canStand(nx, c.y)) c.x = nx;
    if (this.canStand(c.x, ny)) c.y = ny;
    c.dir = Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up";
    c.diag = diagOf(x, y);
    c.sprinting = run;
    c.setPose(run ? "run" : "walk");
    c.status = "Walking around";
    return true;
  }

  setMonitor(id: string, state: "normal" | "error") {
    const c = this.byId.get(id);
    if (c) c.monitor = state;
  }

  /** Reset everyone to their desks (used by "Reset world"). */
  resetAll() {
    for (const c of this.characters) {
      c.queue = [];
      c.running = null;
      c.bubble = null;
      c.emote = null;
      c.monitor = "normal";
      c.eventBusy = false;
      c.jump = 0;
      this.releaseSlot(c);
      const ws = WORKSTATION_BY_ID[c.dev.deskId];
      if (ws) {
        c.x = ws.seat.x;
        c.y = ws.seat.y;
        c.dir = ws.facing;
        c.seatedAt = ws.id;
        c.setPose("type");
      }
      c.nextAmbientAt = this.now + 8 + Math.random() * 30;
    }
  }

  // -------------------------------------------------------------------------
  // target resolution
  // -------------------------------------------------------------------------

  /** World point for a target (used by effects and the camera). */
  pointOf(target: WorldTarget): { x: number; y: number } | null {
    switch (target.kind) {
      case "poi":
        return POI_BY_ID[target.id]?.anchor ?? null;
      case "actor": {
        const c = this.byId.get(target.actorId);
        return c ? { x: c.x, y: c.y - 20 } : null;
      }
      case "desk": {
        const c = this.byId.get(target.actorId);
        const ws = c ? WORKSTATION_BY_ID[c.dev.deskId] : undefined;
        return ws ? { x: ws.seat.x, y: ws.seat.y - 20 } : null;
      }
      case "room": {
        const r = ROOM_BY_ID[target.id];
        return r ? { x: (r.rect.x + r.rect.w / 2) * T, y: (r.rect.y + r.rect.h / 2) * T } : null;
      }
    }
  }

  private resolveDestination(c: Character, target: WorldTarget): { tx: number; ty: number; face: Dir; sitAt?: string; label: string } | null {
    switch (target.kind) {
      case "poi": {
        const poi = POI_BY_ID[target.id as PoiId];
        if (!poi) return null;
        const pref = target.slot ?? 0;
        const order = [pref, ...poi.slots.map((_, i) => i).filter((i) => i !== pref)];
        let chosen = order[0];
        for (const i of order) {
          const owner = this.slotOwners.get(`${poi.id}:${i}`);
          if (!owner || owner === c.id) {
            chosen = i;
            break;
          }
        }
        const slot = poi.slots[chosen] ?? poi.slots[0];
        this.releaseSlot(c);
        const key = `${poi.id}:${chosen}`;
        this.slotOwners.set(key, c.id);
        c.slotKey = key;
        return { tx: slot.tx, ty: slot.ty, face: slot.face, label: poi.name };
      }
      case "desk": {
        const owner = this.byId.get(target.actorId) ?? c;
        const ws = WORKSTATION_BY_ID[owner.dev.deskId];
        if (!ws) return null;
        if (owner === c) return { tx: ws.approach.tx, ty: ws.approach.ty, face: ws.facing, sitAt: ws.id, label: "desk" };
        const t = this.map.nearestWalkable(ws.approach.tx + 1, ws.approach.ty);
        return { tx: t.tx, ty: t.ty, face: "left", label: `${owner.dev.name.split(" ")[0]}'s desk` };
      }
      case "actor": {
        const other = this.byId.get(target.actorId);
        if (!other) return null;
        const ot = this.map.tileOf(other.x, other.y);
        const t = this.map.nearestWalkable(ot.tx + 1, ot.ty);
        return { tx: t.tx, ty: t.ty, face: t.tx > ot.tx ? "left" : "right", label: other.dev.name.split(" ")[0] };
      }
      case "room": {
        const r = ROOM_BY_ID[target.id];
        if (!r) return null;
        const t = this.map.nearestWalkable(Math.floor(r.rect.x + r.rect.w / 2), Math.floor(r.rect.y + r.rect.h / 2));
        return { tx: t.tx, ty: t.ty, face: "down", label: r.name };
      }
    }
  }

  private atHome(c: Character) {
    const home = c.dev.home;
    if (!home) return false;
    const want = this.map.nearestWalkable(home.tx, home.ty);
    const t = this.map.tileOf(c.x, c.y);
    return t.tx === want.tx && t.ty === want.ty;
  }

  private releaseSlot(c: Character) {
    if (c.slotKey && this.slotOwners.get(c.slotKey) === c.id) this.slotOwners.delete(c.slotKey);
    c.slotKey = null;
  }

  private cancelAmbient(c: Character) {
    c.queue = c.queue.filter((q) => !q.ambient);
    if (c.running && c.running.ambient) {
      c.running = null;
      if (!c.isSeated) c.setPose("idle");
    }
  }

  // -------------------------------------------------------------------------
  // movement
  // -------------------------------------------------------------------------

  private tileCenter(tx: number, ty: number): Waypoint {
    return { x: tx * T + 16, y: ty * T + 22 };
  }

  private beginWalk(c: Character, dest: { tx: number; ty: number; face: Dir; sitAt?: string }, ambient: boolean): boolean {
    const points: Waypoint[] = [];
    let from = this.map.tileOf(c.x, c.y);
    if (c.isSeated) {
      const ws = WORKSTATION_BY_ID[c.seatedAt!];
      if (ws) {
        points.push(this.tileCenter(ws.approach.tx, ws.approach.ty));
        from = { tx: ws.approach.tx, ty: ws.approach.ty };
      }
      c.seatedAt = null;
    }
    const path = findPath(this.map, from, { tx: dest.tx, ty: dest.ty });
    if (path) {
      for (let i = 1; i < path.length; i++) points.push(this.tileCenter(path[i].tx, path[i].ty));
    } else {
      points.push(this.tileCenter(dest.tx, dest.ty));
    }
    if (dest.sitAt) {
      const ws = WORKSTATION_BY_ID[dest.sitAt];
      if (ws) points.push({ x: ws.seat.x, y: ws.seat.y });
    }
    if (!points.length) {
      this.arrive(c, dest.face, dest.sitAt);
      return false;
    }
    c.running = { kind: "walk", points, index: 0, arrive: { face: dest.face, sitAt: dest.sitAt }, ambient };
    c.setPose("walk");
    return true;
  }

  private arrive(c: Character, face: Dir, sitAt?: string) {
    c.running = null;
    c.dir = face;
    if (sitAt) {
      const ws = WORKSTATION_BY_ID[sitAt];
      c.seatedAt = sitAt;
      if (ws) {
        c.x = ws.seat.x;
        c.y = ws.seat.y;
        c.dir = ws.facing;
      }
      c.setPose("type");
      this.releaseSlot(c);
    } else {
      c.setPose("idle");
    }
  }

  private stepWalk(c: Character, dt: number) {
    const r = c.running;
    if (!r || r.kind !== "walk") return;
    // urgent (non-ambient) walks are a jog
    const urgent = !r.ambient && !c.dev.isPlayer;
    if (urgent && c.pose === "walk") c.setPose("run");
    let budget = WALK_SPEED * this.speed * dt * (urgent ? 1.6 : 1);
    while (budget > 0 && r.index < r.points.length) {
      const p = r.points[r.index];
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01) {
        if (Math.abs(dx) > Math.abs(dy) + 0.5) c.dir = dx > 0 ? "right" : "left";
        else c.dir = dy > 0 ? "down" : "up";
        c.diag = diagOf(dx, dy);
      }
      if (dist <= budget) {
        c.x = p.x;
        c.y = p.y;
        budget -= dist;
        r.index++;
      } else {
        c.x += (dx / dist) * budget;
        c.y += (dy / dist) * budget;
        budget = 0;
      }
    }
    if (r.index >= r.points.length) {
      c.diag = "none";
      this.arrive(c, r.arrive.face, r.arrive.sitAt);
    }
  }

  // -------------------------------------------------------------------------
  // script execution
  // -------------------------------------------------------------------------

  private startStep(c: Character, q: QueuedStep) {
    const step = q.step;
    const now = this.now;
    // the keyboard-controlled character never walks on its own
    if (c.id === this.controlledId && (step.op === "walk" || step.op === "returnToDesk")) return;
    switch (step.op) {
      case "walk": {
        const dest = this.resolveDestination(c, step.to);
        if (!dest) return;
        c.status = step.status ?? `Walking to ${dest.label}`;
        this.beginWalk(c, dest, q.ambient);
        return;
      }
      case "returnToDesk": {
        const ws = WORKSTATION_BY_ID[c.dev.deskId];
        this.releaseSlot(c);
        if (!ws) {
          const home = c.dev.home;
          if (home && !this.atHome(c)) {
            c.status = "Heading back";
            this.beginWalk(c, { tx: home.tx, ty: home.ty, face: home.face }, q.ambient);
          }
          return;
        }
        if (c.seatedAt === ws.id) {
          c.setPose("type");
        } else {
          c.status = "Heading back to desk";
          this.beginWalk(c, { tx: ws.approach.tx, ty: ws.approach.ty, face: ws.facing, sitAt: ws.id }, q.ambient);
        }
        if (step.status) c.status = step.status;
        return;
      }
      case "pose": {
        const sitting = step.pose === "sit" || step.pose === "type";
        if (c.isSeated && !sitting && c.id === this.controlledId) {
          this.standUp(c);
        } else if (c.isSeated && !sitting) {
          // stand up next to the desk first, then perform the pose
          const ws = WORKSTATION_BY_ID[c.seatedAt!];
          c.queue.unshift(q);
          if (ws) {
            c.seatedAt = null;
            const pt = this.tileCenter(ws.approach.tx, ws.approach.ty);
            c.running = { kind: "walk", points: [pt], index: 0, arrive: { face: step.face ?? "down" }, ambient: q.ambient };
            c.setPose("walk");
          } else {
            c.seatedAt = null;
          }
          return;
        }
        if (step.face) c.dir = step.face;
        c.setPose(step.pose);
        if (step.status) c.status = step.status;
        c.running = { kind: "timed", until: now + step.ms / 1000 / this.speed, ambient: q.ambient };
        return;
      }
      case "wait":
        c.running = { kind: "timed", until: now + step.ms / 1000 / this.speed, ambient: q.ambient };
        return;
      case "say":
        c.bubble = { text: step.text, tone: step.tone ?? "info", until: now + (step.ms ?? 2500) / 1000 / this.speed };
        return;
      case "emote":
        c.emote = { icon: step.icon, until: now + (step.ms ?? 1800) / 1000 / this.speed, start: now };
        return;
      case "effect":
        q.onEffect?.(step.effect);
        return;
      case "monitor":
        c.monitor = step.state;
        return;
    }
  }

  // -------------------------------------------------------------------------
  // ambient office life
  // -------------------------------------------------------------------------

  private ambientCount() {
    return this.characters.filter((c) => (c.running?.ambient ?? false) || c.queue.some((q) => q.ambient)).length;
  }

  private planAmbient(c: Character) {
    const steps: ScriptStep[] = [];
    const roll = Math.random();
    if (roll < 0.34) {
      steps.push(
        { op: "walk", to: { kind: "poi", id: "coffee" }, status: "Getting coffee" },
        { op: "pose", pose: "idle", ms: 2200, face: "up", status: "Getting coffee" },
        { op: "emote", icon: "coffee", ms: 1800 },
        { op: "say", text: COFFEE_LINES[Math.floor(Math.random() * COFFEE_LINES.length)], ms: 2000 },
        { op: "wait", ms: 1200 },
        { op: "returnToDesk" },
      );
    } else if (roll < 0.62) {
      const partner = this.characters.find((o) => o !== c && !o.dev.isPlayer && o.isSeated && !o.busy && !o.eventBusy && Math.random() < 0.6);
      if (partner && this.ambientCount() < 2) {
        const where: PoiId = (["huddle", "lounge"] as const)[Math.floor(Math.random() * 2)];
        const line = () => CHAT_LINES[Math.floor(Math.random() * CHAT_LINES.length)];
        const pname = partner.dev.name.split(" ")[0];
        const cname = c.dev.name.split(" ")[0];
        const mine: ScriptStep[] = [
          { op: "walk", to: { kind: "poi", id: where, slot: 0 }, status: `Chatting with ${pname}` },
          { op: "pose", pose: "talk", ms: 2600, status: `Discussing with ${pname}` },
          { op: "say", text: line(), ms: 2400 },
          { op: "pose", pose: "idle", ms: 2200 },
          { op: "pose", pose: "talk", ms: 2200 },
          { op: "say", text: line(), ms: 2000 },
          { op: "returnToDesk" },
        ];
        const theirs: ScriptStep[] = [
          { op: "wait", ms: 600 },
          { op: "walk", to: { kind: "poi", id: where, slot: 1 }, status: `Chatting with ${cname}` },
          { op: "pose", pose: "idle", ms: 2400, status: `Discussing with ${cname}` },
          { op: "pose", pose: "talk", ms: 2400 },
          { op: "say", text: line(), ms: 2200 },
          { op: "pose", pose: "idle", ms: 1600 },
          { op: "returnToDesk" },
        ];
        for (const s of theirs) partner.queue.push({ step: s, ambient: true });
        partner.nextAmbientAt = this.now + 40 + Math.random() * 40;
        steps.push(...mine);
      } else {
        steps.push(
          { op: "pose", pose: "idle", ms: 1800, face: "down", status: "Stretching" },
          { op: "emote", icon: "music", ms: 1600 },
          { op: "returnToDesk" },
        );
      }
    } else if (roll < 0.78) {
      steps.push(
        { op: "walk", to: { kind: "poi", id: "activityBoard" }, status: "Checking the activity board" },
        { op: "pose", pose: "think", ms: 2600, face: "up" },
        { op: "emote", icon: "idea", ms: 1400 },
        { op: "returnToDesk" },
      );
    } else if (roll < 0.9) {
      steps.push(
        { op: "walk", to: { kind: "poi", id: "pairing" }, status: "Pair programming" },
        { op: "pose", pose: "think", ms: 3000, face: "up", status: "Pair programming" },
        { op: "pose", pose: "talk", ms: 2400, face: "up" },
        { op: "returnToDesk" },
      );
    } else {
      steps.push(
        { op: "pose", pose: "idle", ms: 1600, face: "down", status: "Taking a short break" },
        { op: "emote", icon: "dots", ms: 1600 },
        { op: "returnToDesk" },
      );
    }
    for (const s of steps) c.queue.push({ step: s, ambient: true });
  }

  // -------------------------------------------------------------------------
  // update
  // -------------------------------------------------------------------------

  update(dt: number, now: number) {
    this.now = now;
    for (const c of this.characters) {
      const steering = c.id === this.controlledId && this.steer(c, dt);
      // process instantaneous steps until something takes time
      let guard = 0;
      while (!c.running && c.queue.length && guard++ < 20) {
        const q = c.queue.shift()!;
        this.startStep(c, q);
      }

      if (c.running?.kind === "walk") this.stepWalk(c, dt);
      else if (c.running?.kind === "timed" && now >= c.running.until) {
        c.running = null;
        if (!c.isSeated && c.pose !== "walk" && c.pose !== "run") c.setPose("idle");
      }

      if (!c.running && !c.queue.length) {
        if (c.eventBusy) c.eventBusy = false;
        if (c.dev.isPlayer) {
          // the player only moves by keyboard
          if (c.isSeated) {
            if (c.pose !== "type" && c.pose !== "sit") c.setPose("type");
            c.status = "Working at desk";
          } else if (!steering) {
            if (c.pose === "walk" || c.pose === "run") c.setPose("idle");
            c.status = "Standing around";
          }
        } else if (!c.isSeated && c.dev.home && this.atHome(c)) {
          c.status = "At their usual spot";
          if (this.ambientEnabled && now >= c.nextAmbientAt) {
            c.nextAmbientAt = now + 45 + Math.random() * 80;
            if (this.ambientCount() < 2) this.planAmbient(c);
          }
        } else if (!c.isSeated) {
          // anything left standing around heads back to their desk
          c.queue.push({ step: { op: "returnToDesk" }, ambient: true });
        } else {
          if (c.pose !== "type" && c.pose !== "sit") c.setPose("type");
          c.status = c.monitor === "error" ? "Restarting everything" : "Working at desk";
          if (this.ambientEnabled && now >= c.nextAmbientAt) {
            c.nextAmbientAt = now + 35 + Math.random() * 70;
            if (this.ambientCount() < 2) this.planAmbient(c);
          }
        }
      }

      // animation clocks
      c.animTime += dt * (c.pose === "walk" ? this.speed : 1);
      c.jump = c.pose === "cheer" ? Math.abs(Math.sin(c.animTime * Math.PI * 2.2)) * 5 : 0;
      if (c.bubble && now > c.bubble.until) c.bubble = null;
      if (c.emote && now > c.emote.until) c.emote = null;

      if (this.onStatus) {
        const key = `${c.status}|${c.isSeated}|${c.eventBusy}`;
        if (this.lastStatus.get(c.id) !== key) {
          this.lastStatus.set(c.id, key);
          this.onStatus({ id: c.id, status: c.status, seated: c.isSeated, eventBusy: c.eventBusy });
        }
      }
    }
  }

  /** Animation frame index for a character right now. */
  frameOf(c: Character, now: number): number {
    if (c.pose === "idle" || c.pose === "sit") {
      // blink briefly every few seconds
      const cycle = (now + c.blinkAt) % 4;
      return cycle < 0.14 ? 1 : 0;
    }
    return Math.floor(c.animTime * POSE_FPS[c.pose]);
  }
}

/** Diagonal facing when both axes move noticeably (ratio between ~1:2.5 and 2.5:1). */
function diagOf(dx: number, dy: number): Diag {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < 0.01 || ay < 0.01) return "none";
  const ratio = ax / ay;
  if (ratio < 0.4 || ratio > 2.5) return "none";
  return dy > 0 ? (dx > 0 ? "dr" : "dl") : dx > 0 ? "ur" : "ul";
}
