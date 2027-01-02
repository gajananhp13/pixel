"use client";
/**
 * Bridge between Gajanan Patange · Portfolio's portfolio content and the existing pixel world.
 * The engine is unchanged: this module renames rooms and objects from
 * office.ts, turns selections into portfolio panels, watches the visitor's
 * position for interaction prompts and paints the office boards.
 */
import type { PoiId, RoomId } from "@/animation/types";
import type { WorldSelection } from "@/engine/core/WorldEngine";
import { getWorldEngine } from "@/engine/worldRef";
import { POIS, ROOMS, T } from "@/engine/world/officeLayout";
import { PLAYER_ID } from "@/game/copy";
import { useApp } from "@/store/appStore";
import { BOARD_TASKS, EXPERIENCE, PROJECTS, RESUME } from "./content";
import { BOT_GUIDES, OBJECTS, ROOMS_CONFIG, type PanelRequest } from "./office";
import { markVisited, usePortfolio } from "./store";
import { devFor } from "@/data/workspace";

const ARRIVAL = { tx: 33, ty: 38 };

/** Give rooms and objects their Gajanan Patange · Portfolio names (layout and coordinates untouched). */
export function applyOfficeBranding() {
  for (const room of ROOMS) {
    const cfg = ROOMS_CONFIG[room.id as RoomId];
    if (cfg) Object.assign(room, cfg);
  }
  for (const poi of POIS) {
    const cfg = OBJECTS[poi.id];
    if (cfg) {
      poi.name = cfg.name;
      poi.description = cfg.description;
    }
  }
}
applyOfficeBranding();

// ---------------------------------------------------------------------------
// Panels
// ---------------------------------------------------------------------------

export function openPanel(req: PanelRequest) {
  getWorldEngine()?.releaseKeys();
  getWorldEngine()?.select(null);
  useApp.getState().setSelection(null);
  usePortfolio.setState({ panel: req });
  markVisited(req.id);
}

export function closePanel() {
  usePortfolio.setState({ panel: null });
  useApp.getState().setSelection(null);
  getWorldEngine()?.select(null);
  // hand the keyboard back to the world
  (document.querySelector("canvas") as HTMLCanvasElement | null)?.focus({ preventScroll: true });
}

/**
 * Called for every world selection (click or E). Objects open their panel;
 * bots and rooms keep the small card from SelectionPopup.
 */
export function handleSelection(sel: WorldSelection) {
  useApp.getState().setSelection(sel);
  if (sel?.kind === "poi") {
    const cfg = OBJECTS[sel.id];
    if (cfg) {
      useApp.getState().setSelection(null);
      openPanel(cfg.panel);
    }
  }
}

// ---------------------------------------------------------------------------
// Entering the office
// ---------------------------------------------------------------------------

export function enterOffice() {
  usePortfolio.setState({ phase: "office", panel: null });
  useApp.getState().setView("world");
  placeVisitor(true);
}

export function openQuickPortfolio() {
  usePortfolio.setState({ phase: "quick", panel: null });
}

/**
 * Go to a portfolio section from anywhere: a panel in the office, or the
 * matching section of the quick portfolio otherwise.
 */
export function navigateTo(req: PanelRequest) {
  const { phase } = usePortfolio.getState();
  if (phase === "office") {
    openPanel(req);
    return;
  }
  if (phase !== "quick") openQuickPortfolio();
  markVisited(req.id);
  window.setTimeout(() => document.getElementById(`qp-${req.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
}

/** Put the visitor at the front door with keyboard control. */
export function placeVisitor(greet: boolean) {
  const engine = getWorldEngine();
  if (!engine) return;
  paintBoards();
  if (usePortfolio.getState().phase === "welcome") return;
  engine.setControlled(PLAYER_ID);
  engine.placeCharacter(PLAYER_ID, ARRIVAL.tx, ARRIVAL.ty, "up");
  engine.focusTarget({ kind: "actor", actorId: PLAYER_ID }, 1.45, true);
  if (!greet) return;
  engine.highlightTarget({ kind: "actor", actorId: PLAYER_ID }, "info", 3500);
  engine.play({
    eventId: `hq-${Date.now()}`,
    eventType: "game_action",
    effects: [],
    focus: { kind: "actor", actorId: PLAYER_ID },
    scripts: [
      { actorId: PLAYER_ID, steps: [{ op: "emote", icon: "idea", ms: 1600 }, { op: "say", text: "Let's look around.", ms: 2200 }] },
      { actorId: "reva", steps: [{ op: "wait", ms: 900 }, { op: "say", text: "Welcome to Gajanan's portfolio!", ms: 2600 }] },
    ],
  });
}

/** Walk the camera to a destination (from the guide). */
export function showInOffice(poi: PoiId) {
  const engine = getWorldEngine();
  if (!engine) return;
  usePortfolio.setState({ panel: null });
  engine.focusTarget({ kind: "poi", id: poi }, 1.8);
  engine.highlightTarget({ kind: "poi", id: poi }, "info", 3500);
}

// ---------------------------------------------------------------------------
// Office boards show real portfolio content
// ---------------------------------------------------------------------------

export function paintBoards() {
  const engine = getWorldEngine();
  if (!engine) return;
  const p = engine.props;
  const now = Date.now();
  p.activity = [
    ...EXPERIENCE.map((e) => ({ id: `x-${e.id}`, text: `${e.role} @ ${e.company}`, tone: "info" as const, color: "#60a5fa" })),
    ...BOARD_TASKS.filter((t) => t.column === "deployed").map((t) => ({ id: t.id, text: `Shipped: ${t.title}`, tone: "success" as const, color: "#4ade80" })),
  ]
    .slice(0, 6)
    .map((a) => ({ ...a, wallClock: now, at: -10 }));
  p.notes = BOARD_TASKS.filter((t) => t.column !== "deployed").map((t, i) => ({
    number: i + 1,
    title: t.title,
    repoId: t.projectId,
    color: t.column === "testing" ? "#fde68a" : t.column === "progress" ? "#bae6fd" : "#fbcfe8",
    addedAt: -10,
  }));
  p.server = { status: "success", label: "RAG · Agents · APIs", since: -100 };
  if (!p.main.length) {
    const colors = ["#22d3ee", "#a78bfa", "#4ade80", "#fbbf24"];
    PROJECTS.forEach((proj, i) => p.addCommit("main", proj.name.toLowerCase(), colors[i % colors.length], -10));
    p.addCommit("startup-hq", "portfolio", "#f472b6", -10);
  }
}

// ---------------------------------------------------------------------------
// Proximity watcher: interaction prompt + current location
// ---------------------------------------------------------------------------

let watcher: number | null = null;

function roomAt(x: number, y: number): RoomId | null {
  const tx = Math.floor(x / T);
  const ty = Math.floor(y / T);
  const r = ROOMS.find((room) => tx >= room.rect.x && tx < room.rect.x + room.rect.w && ty >= room.rect.y && ty < room.rect.y + room.rect.h);
  return (r?.id as RoomId) ?? null;
}

function tick() {
  const engine = getWorldEngine();
  const st = usePortfolio.getState();
  if (!engine || st.phase !== "office") {
    if (st.prompt) usePortfolio.setState({ prompt: null });
    return;
  }
  const me = engine.characters.get(PLAYER_ID);
  if (!me) return;
  const location = roomAt(me.x, me.y - 6) ?? st.location;
  let prompt: string | null = null;
  if (!st.panel) {
    const near = engine.characters.nearestInteractable(PLAYER_ID);
    if (near?.kind === "poi") {
      const cfg = OBJECTS[near.id];
      prompt = cfg ? `${cfg.verb} ${cfg.name}` : null;
    } else if (near?.kind === "character") {
      const dev = devFor(near.id);
      prompt = dev && BOT_GUIDES[near.id] ? `Talk to ${dev.name}` : null;
    }
  }
  if (prompt !== st.prompt || location !== st.location) usePortfolio.setState({ prompt, location });
}

export function startPortfolioWatcher() {
  if (watcher !== null || typeof window === "undefined") return;
  watcher = window.setInterval(tick, 150);
}

/** Check once whether public/resume.pdf exists, so buttons never 404. */
let resumeCheck: Promise<void> | null = null;
export function checkResume(): Promise<void> {
  resumeCheck ??= fetch(RESUME.url, { method: "HEAD", cache: "no-store" })
    .then((res) => {
      const type = res.headers.get("content-type") ?? "";
      usePortfolio.setState({ resumeAvailable: res.ok && type.includes("pdf") });
    })
    .catch(() => usePortfolio.setState({ resumeAvailable: false }));
  return resumeCheck;
}

/** Bot talks back when you click it or press E next to it. */
export function greetBot(id: string) {
  const guide = BOT_GUIDES[id];
  const engine = getWorldEngine();
  if (!guide || !engine) return;
  engine.faceToward(id, { kind: "actor", actorId: PLAYER_ID });
  engine.play({
    eventId: `hq-bot-${Date.now()}`,
    eventType: "game_action",
    effects: [],
    focus: { kind: "actor", actorId: id },
    scripts: [{ actorId: id, steps: [{ op: "emote", icon: "idea", ms: 900 }, { op: "say", text: guide.line, ms: 3200 }] }],
  });
}
