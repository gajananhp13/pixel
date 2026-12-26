"use client";

import { Hand, Maximize2, MousePointerClick, ZoomIn, ZoomOut, LocateFixed } from "lucide-react";
import { getWorldEngine } from "@/engine/worldRef";
import { useWorkspace } from "@/data/workspace";
import { useApp } from "@/store/appStore";
import { IconButton } from "@/components/ui/primitives";

export function WorldHud() {
  const statuses = useApp((s) => s.characterStatus);
  const ws = useWorkspace();
  const selection = useApp((s) => s.selection);
  const busy = Object.values(statuses).filter((s) => s.eventBusy).length;
  const away = Object.values(statuses).filter((s) => !s.seated).length;

  return (
    <>
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-900/85 px-3 py-1.5 text-xs text-ink-200 backdrop-blur">
          <span className="max-w-[180px] truncate font-semibold text-white">{ws.org} HQ</span>
          <span className="text-ink-500">·</span>
          <span>{ws.team.length} developers</span>
          <span className="text-ink-500">·</span>
          <span className="text-emerald-300">{Math.max(0, ws.team.length - away)} at desks</span>
          {busy ? (
            <>
              <span className="text-ink-500">·</span>
              <span className="text-amber-300">{busy} reacting to events</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="absolute right-3 top-3 flex flex-col gap-1.5">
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

      <div className="pointer-events-none absolute bottom-3 left-3 hidden items-center gap-3 rounded-lg border border-ink-700/70 bg-ink-900/70 px-3 py-1.5 text-[11px] text-ink-300 backdrop-blur xl:flex">
        <span className="flex items-center gap-1">
          <Hand className="h-3.5 w-3.5" /> Drag / WASD to move
        </span>
        <span>Scroll to zoom</span>
        <span className="flex items-center gap-1">
          <MousePointerClick className="h-3.5 w-3.5" /> Click people &amp; rooms
        </span>
      </div>
    </>
  );
}
