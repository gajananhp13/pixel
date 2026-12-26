"use client";

import { Hand, Maximize2, MousePointerClick, ZoomIn, ZoomOut, LocateFixed, PencilRuler } from "lucide-react";
import { setEditorActive, useEditor } from "@/editor/store";
import { getWorldEngine } from "@/engine/worldRef";
import { useWorkspace } from "@/data/workspace";
import { useApp } from "@/store/appStore";
import { IconButton } from "@/components/ui/primitives";
import { BRAND } from "@/game/copy";
import { useGame } from "@/game/store";
import { formatClock } from "@/game/rules";

export function WorldHud() {
  const statuses = useApp((s) => s.characterStatus);
  const ws = useWorkspace();
  const selection = useApp((s) => s.selection);
  const busy = Object.values(statuses).filter((s) => s.eventBusy).length;
  const away = Object.values(statuses).filter((s) => !s.seated).length;
  const day = useGame((g) => g.day);
  const minute = useGame((g) => g.minute);
  const phase = useGame((g) => g.phase);
  const editing = useEditor((s) => s.active);

  return (
    <>
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-900/85 px-3 py-1.5 text-xs text-ink-200 backdrop-blur">
          <span className="max-w-[180px] truncate font-semibold text-white">{BRAND.companyShort}</span>
          {phase !== "onboarding" ? (
            <>
              <span className="text-ink-500">·</span>
              <span className="font-semibold text-amber-200">
                Day {day} · {phase === "summary" ? "closed" : formatClock(minute)}
              </span>
            </>
          ) : null}
          <span className="text-ink-500">·</span>
          <span>{ws.team.length} people</span>
          <span className="hidden text-ink-500 sm:inline">·</span>
          <span className="hidden text-emerald-300 sm:inline">{Math.max(0, ws.team.length - away)} at desks</span>
          {busy ? (
            <>
              <span className="hidden text-ink-500 md:inline">·</span>
              <span className="hidden text-amber-300 md:inline">{busy} busy with drama</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="absolute right-3 top-3 flex flex-col gap-1.5">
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
        <div className="pointer-events-none absolute bottom-20 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-ink-700/70 bg-ink-900/80 px-3 py-1.5 text-[11px] text-ink-200 backdrop-blur">
          <span className="flex items-center gap-1">
            <Kbd>W</Kbd><Kbd>A</Kbd><Kbd>S</Kbd><Kbd>D</Kbd> walk
          </span>
          <span className="flex items-center gap-1">
            <Kbd>E</Kbd> interact
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            <Hand className="h-3.5 w-3.5" /> drag to look around
          </span>
        </div>
      ) : (
        <div className="pointer-events-none absolute bottom-3 left-3 hidden items-center gap-3 rounded-lg border border-ink-700/70 bg-ink-900/70 px-3 py-1.5 text-[11px] text-ink-300 backdrop-blur xl:flex">
          <span className="flex items-center gap-1">
            <Hand className="h-3.5 w-3.5" /> Drag / WASD to look around
          </span>
          <span>Scroll to zoom</span>
          <span className="flex items-center gap-1">
            <MousePointerClick className="h-3.5 w-3.5" /> Click colleagues &amp; objects
          </span>
        </div>
      )}
    </>
  );
}

function Kbd({ children }: { children: string }) {
  return <kbd className="rounded border border-ink-500 bg-ink-800 px-1 font-mono text-[10px] font-semibold text-white">{children}</kbd>;
}
