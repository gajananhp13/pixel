"use client";

import { Hand, Maximize2, MousePointerClick, ZoomIn, ZoomOut, LocateFixed, PencilRuler } from "lucide-react";
import { setEditorActive, useEditor } from "@/editor/store";
import { getWorldEngine } from "@/engine/worldRef";
import { useApp } from "@/store/appStore";
import { IconButton } from "@/components/ui/primitives";
import { useGame } from "@/game/store";

export function WorldHud() {
  const statuses = useApp((s) => s.characterStatus);
  const selection = useApp((s) => s.selection);
  const busy = Object.values(statuses).filter((s) => s.eventBusy).length;
  const phase = useGame((g) => g.phase);
  const editing = useEditor((s) => s.active);

  return (
    <>
      {busy ? (
        <div className="pointer-events-none absolute left-3 top-3">
          <span className="g-chip px-3 py-1 text-xs font-semibold text-amber-700">{busy} bots tinkering…</span>
        </div>
      ) : null}

      <div className="absolute right-3 top-3 flex flex-col gap-2">
        <IconButton label={editing ? "Close the map editor" : "Customise the map"} active={editing} onClick={() => setEditorActive(!editing)}>
          <PencilRuler className="h-4 w-4" />
        </IconButton>
        <IconButton label="Zoom in (+)" onClick={() => getWorldEngine()?.zoomIn()}>
          <ZoomIn className="h-4 w-4" />
        </IconButton>
        <IconButton label="Zoom out (-)" onClick={() => getWorldEngine()?.zoomOut()}>
          <ZoomOut className="h-4 w-4" />
        </IconButton>
        <IconButton label="Fit office to screen (0)" onClick={() => getWorldEngine()?.fit()}>
          <Maximize2 className="h-4 w-4" />
        </IconButton>
        <IconButton
          label="Center on selection"
          disabled={!selection}
          onClick={() => {
            const e = getWorldEngine();
            if (e && selection) e.focusTarget(e.selectionTarget(selection));
          }}
        >
          <LocateFixed className="h-4 w-4" />
        </IconButton>
      </div>

      {editing || selection ? null : phase !== "onboarding" ? (
        <div className="g-chip pointer-events-none absolute bottom-[84px] left-1/2 -translate-x-1/2 gap-4 px-4 py-1.5 text-xs text-ink-100">
          <span className="flex items-center gap-1">
            <Kbd>W</Kbd><Kbd>A</Kbd><Kbd>S</Kbd><Kbd>D</Kbd> <span className="ml-1">Walk</span>
          </span>
          <span className="flex items-center gap-1">
            <Kbd>⇧</Kbd> <span className="ml-1">Run</span>
          </span>
          <span className="flex items-center gap-1">
            <Kbd>E</Kbd> <span className="ml-1">Use</span>
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            <Hand className="h-3.5 w-3.5" /> Drag to look
          </span>
        </div>
      ) : (
        <div className="g-chip pointer-events-none absolute bottom-3 left-3 hidden gap-3 px-3 py-1 text-[11px] text-ink-300 xl:flex">
          <span className="flex items-center gap-1">
            <Hand className="h-3.5 w-3.5" /> Drag / WASD to look around
          </span>
          <span>Scroll to zoom</span>
          <span className="flex items-center gap-1">
            <MousePointerClick className="h-3.5 w-3.5" /> Click bots &amp; objects
          </span>
        </div>
      )}
    </>
  );
}

function Kbd({ children }: { children: string }) {
  return <kbd className="g-key">{children}</kbd>;
}
