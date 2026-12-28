"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Brush, Copy, RotateCw, Download, Eraser, FlipHorizontal2, Hammer, MousePointer2, Redo2, RotateCcw, Sofa, Trash2, Undo2, Upload, X } from "lucide-react";
import { ASSET_PATHS } from "@/engine/assets/AssetLoader";
import type { EditorTool } from "@/engine/core/WorldEngine";
import { POI_BY_ID, ROOM_BY_ID } from "@/engine/world/officeLayout";
import {
  canRedo,
  canUndo,
  duplicateFurniture,
  exportMap,
  furnitureById,
  hasMapEdits,
  importMap,
  redo,
  removeFurniture,
  resetMap,
  rotateFurniture,
  subscribeMapEdits,
  undo,
  updateFurniture,
  updateRoom,
} from "@/engine/world/mapEdits";
import { pickFloor, pickSprite, selectInEditor, setEditorActive, setTool, useEditor } from "@/editor/store";
import { cx } from "@/components/ui/primitives";

const ASSET_KEYS = Object.keys(ASSET_PATHS);
const FLOORS = ASSET_KEYS.filter((k) => k.startsWith("floor."));
const HIDDEN = new Set(["obj.computer", "obj.computer-error"]);
const CATEGORIES: { id: string; label: string; prefix: string }[] = [
  { id: "fur", label: "Furniture", prefix: "fur." },
  { id: "obj", label: "Objects", prefix: "obj." },
  { id: "plant", label: "Plants", prefix: "plant." },
];

const src = (key: string) => (ASSET_PATHS as Record<string, string>)[key];
const pretty = (key: string) => (key.startsWith("plant.") ? `plant ${key.slice(6)}` : key.replace(/^[a-z]+\./, "").replace(/-/g, " "));

const TOOLS: { id: EditorTool; label: string; icon: ReactNode; hint: string }[] = [
  { id: "select", label: "Move", icon: <MousePointer2 className="h-4 w-4" />, hint: "Drag objects to move them. Click a room to edit it. Drag empty floor to look around." },
  { id: "place", label: "Place", icon: <Sofa className="h-4 w-4" />, hint: "Pick an object below, then click the map to place it." },
  { id: "floor", label: "Floor", icon: <Brush className="h-4 w-4" />, hint: "Pick a texture, then click or drag over tiles. Painting the dark void adds new floor." },
  { id: "wall", label: "Wall", icon: <Hammer className="h-4 w-4" />, hint: "Click or drag to build walls. Walls block walking." },
  { id: "erase", label: "Erase", icon: <Eraser className="h-4 w-4" />, hint: "Removes painted floor and walls, back to the original tile." },
];

/** Map customisation panel: tools, object palette, floor textures and the selection's settings. */
export function MapEditor() {
  const { tool, sprite, floor, selection } = useEditor();
  const [, setRev] = useState(0);
  const [category, setCategory] = useState("fur");
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => subscribeMapEdits(() => setRev((r) => r + 1)), []);

  const toolHint = TOOLS.find((t) => t.id === tool)?.hint;
  const selFurniture = selection?.kind === "furniture" ? furnitureById(selection.id) : undefined;
  const selRoom = selection?.kind === "room" ? ROOM_BY_ID[selection.id] : undefined;

  const download = () => {
    const blob = new Blob([exportMap()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "founder-hq-map.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const upload = async (file: File) => {
    const ok = importMap(await file.text());
    setMessage(ok ? "Map imported." : "That file is not a Founder HQ map.");
  };

  return (
    <div className="absolute bottom-3 left-3 top-14 z-20 flex w-[300px] flex-col overflow-hidden rounded-xl border border-ink-600 bg-ink-900/95 text-ink-100 shadow-2xl backdrop-blur">
      <div className="flex items-center justify-between border-b border-ink-700 px-3 py-2">
        <div>
          <div className="text-sm font-semibold text-ink-100">Map editor</div>
          <div className="text-[11px] text-ink-400">Changes save automatically</div>
        </div>
        <div className="flex items-center gap-1">
          <SmallBtn label="Undo (Ctrl+Z)" disabled={!canUndo()} onClick={() => undo()}>
            <Undo2 className="h-4 w-4" />
          </SmallBtn>
          <SmallBtn label="Redo (Ctrl+Y)" disabled={!canRedo()} onClick={() => redo()}>
            <Redo2 className="h-4 w-4" />
          </SmallBtn>
          <button type="button" onClick={() => setEditorActive(false)} className="ml-1 rounded-lg bg-brand-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-400">
            Done
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <div className="grid grid-cols-5 gap-1">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id)}
              className={cx(
                "flex flex-col items-center gap-0.5 rounded-lg border px-1 py-1.5 text-[10.5px] font-medium",
                tool === t.id ? "border-brand-400 bg-brand-500/25 text-ink-100" : "border-ink-700 bg-ink-800 text-ink-300 hover:bg-ink-700",
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
        {toolHint ? <p className="text-[11px] leading-relaxed text-ink-400">{toolHint}</p> : null}

        {selFurniture ? (
          <Section title="Selected object">
            <div className="flex items-center gap-2">
              <Thumb sprite={selFurniture.sprite} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold capitalize text-ink-100">{pretty(selFurniture.sprite)}</div>
                <div className="text-[11px] text-ink-400">
                  {selFurniture.interact?.kind === "poi" ? `Used for: ${POI_BY_ID[selFurniture.interact.id]?.name}` : "Decoration"}
                </div>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <ActionBtn onClick={() => rotateFurniture(selFurniture.id)} icon={<RotateCw className="h-3.5 w-3.5" />}>
                Rotate
              </ActionBtn>
              <ActionBtn onClick={() => updateFurniture(selFurniture.id, { flipX: !selFurniture.flipX })} icon={<FlipHorizontal2 className="h-3.5 w-3.5" />}>
                Flip
              </ActionBtn>
              <ActionBtn
                onClick={() => {
                  const id = duplicateFurniture(selFurniture.id);
                  if (id) selectInEditor({ kind: "furniture", id });
                }}
                icon={<Copy className="h-3.5 w-3.5" />}
              >
                Duplicate
              </ActionBtn>
              <ActionBtn
                danger
                onClick={() => {
                  removeFurniture(selFurniture.id);
                  selectInEditor(null);
                }}
                icon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Delete
              </ActionBtn>
            </div>
            <p className="mt-1.5 text-[11px] text-ink-500">Drag it on the map to move, press R to rotate. Red tiles block walking.</p>
          </Section>
        ) : null}

        {selRoom ? (
          <Section title="Selected room">
            <RoomNameInput key={selRoom.id} id={selRoom.id} name={selRoom.name} />
            <div className="mt-2 text-[11px] text-ink-400">Room floor</div>
            <div className="mt-1 grid grid-cols-5 gap-1">
              {FLOORS.map((f) => (
                <Swatch key={f} texture={f} active={selRoom.floor === f} onClick={() => updateRoom(selRoom.id, { floor: f })} />
              ))}
            </div>
          </Section>
        ) : null}

        {tool === "place" ? (
          <Section title="Objects">
            <div className="mb-2 flex gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={cx("rounded-md px-2 py-0.5 text-[11px] font-medium", category === c.id ? "bg-ink-600 text-ink-100" : "text-ink-400 hover:bg-ink-700")}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {ASSET_KEYS.filter((k) => k.startsWith(CATEGORIES.find((c) => c.id === category)!.prefix) && !HIDDEN.has(k)).map((k) => (
                <button
                  key={k}
                  type="button"
                  title={pretty(k)}
                  onClick={() => pickSprite(k)}
                  className={cx("flex aspect-square items-center justify-center rounded-lg border p-1", sprite === k ? "border-brand-400 bg-brand-500/20" : "border-ink-700 bg-ink-800 hover:bg-ink-700")}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src(k)} alt={pretty(k)} className="max-h-full max-w-full object-contain [image-rendering:pixelated]" />
                </button>
              ))}
            </div>
          </Section>
        ) : null}

        {tool === "floor" ? (
          <Section title="Floor textures">
            <div className="grid grid-cols-5 gap-1">
              {FLOORS.map((f) => (
                <Swatch key={f} texture={f} active={floor === f} onClick={() => pickFloor(f)} />
              ))}
            </div>
          </Section>
        ) : null}

        <Section title="Map file">
          <div className="flex flex-wrap gap-1.5">
            <ActionBtn onClick={download} icon={<Download className="h-3.5 w-3.5" />}>
              Export
            </ActionBtn>
            <ActionBtn onClick={() => fileRef.current?.click()} icon={<Upload className="h-3.5 w-3.5" />}>
              Import
            </ActionBtn>
            <ActionBtn
              danger
              disabled={!hasMapEdits()}
              onClick={() => {
                if (window.confirm("Reset the office to the original map? You can undo this.")) {
                  resetMap();
                  selectInEditor(null);
                }
              }}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset map
            </ActionBtn>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
          {message ? <p className="mt-1.5 text-[11px] text-amber-700">{message}</p> : null}
        </Section>

        <p className="text-[10.5px] leading-relaxed text-ink-500">
          Shortcuts: R rotates and Delete removes the selected object · Ctrl+Z / Ctrl+Y undo and redo · WASD or drag pans · scroll zooms. Built-in desks and wall boards stay fixed.
        </p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-ink-700 bg-ink-800/60 p-2.5">
      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{title}</div>
      {children}
    </div>
  );
}

function SmallBtn({ label, children, ...rest }: { label: string; children: ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" title={label} aria-label={label} className="rounded-md p-1.5 text-ink-300 hover:bg-ink-700 disabled:opacity-30" {...rest}>
      {children}
    </button>
  );
}

function ActionBtn({ children, icon, danger, ...rest }: { children: ReactNode; icon: ReactNode; danger?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={cx(
        "flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-medium disabled:opacity-40",
        danger ? "bg-rose-500/15 text-rose-700 hover:bg-rose-500/25" : "bg-ink-700 text-ink-100 hover:bg-ink-600",
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

function Thumb({ sprite }: { sprite: string }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-ink-700 bg-ink-800 p-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src(sprite)} alt="" className="max-h-full max-w-full object-contain [image-rendering:pixelated]" />
    </div>
  );
}

function Swatch({ texture, active, onClick }: { texture: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={pretty(texture)}
      onClick={onClick}
      className={cx("aspect-square rounded-md border-2 bg-cover [image-rendering:pixelated]", active ? "border-brand-400" : "border-transparent hover:border-ink-500")}
      style={{ backgroundImage: `url(${src(texture)})`, backgroundSize: "64px" }}
    />
  );
}

function RoomNameInput({ id, name }: { id: Parameters<typeof updateRoom>[0]; name: string }) {
  const [value, setValue] = useState(name);
  const commit = () => {
    const v = value.trim();
    if (v && v !== name) updateRoom(id, { name: v });
  };
  return (
    <div className="flex items-center gap-1.5">
      <input
        value={value}
        maxLength={40}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="min-w-0 flex-1 rounded-md border border-ink-600 bg-ink-900 px-2 py-1 text-xs text-ink-100 outline-none focus:border-brand-400"
        aria-label="Room name"
      />
      <button type="button" title="Deselect" onClick={() => selectInEditor(null)} className="rounded-md p-1 text-ink-400 hover:bg-ink-700">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
