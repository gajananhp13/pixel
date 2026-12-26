"use client";

import { useEffect, useRef, useState } from "react";
import { WorldEngine } from "@/engine/core/WorldEngine";
import { getWorldEngine, setWorldEngine } from "@/engine/worldRef";
import { getWorkspace } from "@/data/workspace";
import { seedWorldFromHistory } from "@/runtime/bootstrap";
import { useApp } from "@/store/appStore";
import { WorldHud } from "./WorldHud";
import { EventControls } from "./EventControls";
import { SelectionPopup } from "./SelectionPopup";
import { ReplayBar } from "./ReplayBar";
import { GameDialog } from "./GameDialog";
import { syncWorldWithGame } from "@/game/runtime";
import { loadMapEdits } from "@/engine/world/mapEdits";
import { MapEditor } from "./MapEditor";
import { useEditor } from "@/editor/store";

/**
 * PixelWorld: hosts the canvas engine and its overlay UI.
 * The engine instance lives as long as this component is mounted.
 */
export function PixelWorld() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState(0);
  const ready = useApp((s) => s.worldReady);
  const settings = useApp((s) => s.settings);
  const replayActive = useApp((s) => s.replay.active);
  const editing = useEditor((s) => s.active);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // the player's map customisations go onto the layout before the engine reads it
    loadMapEdits();
    // the team is fixed for the life of this world; AppShell remounts it to seat a new team
    const engine = new WorldEngine(getWorkspace().team);
    setWorldEngine(engine);
    const st = useApp.getState().settings;
    engine.setSettings({ showNames: st.showNames, showRoomLabels: st.showRoomLabels, ambient: st.ambient, reduceMotion: st.reduceMotion });
    engine.setAnimationSpeed(st.animationSpeed);
    engine.mount(canvas, {
      onSelect: (sel) => useApp.getState().setSelection(sel),
      onEditorSelect: (sel) => useEditor.setState({ selection: sel }),
      onStatus: (s) => useApp.getState().setCharacterStatus(s.id, { status: s.status, seated: s.seated, eventBusy: s.eventBusy }),
      onLoadProgress: (d, t) => setProgress(d / t),
      onReady: () => {
        seedWorldFromHistory();
        useApp.getState().setWorldReady(true);
        syncWorldWithGame();
      },
    });
    return () => {
      engine.destroy();
      if (getWorldEngine() === engine) setWorldEngine(null);
      useApp.getState().setWorldReady(false);
      useEditor.setState({ active: false, selection: null });
    };
  }, []);

  useEffect(() => {
    const engine = getWorldEngine();
    engine?.setSettings({ showNames: settings.showNames, showRoomLabels: settings.showRoomLabels, ambient: settings.ambient, reduceMotion: settings.reduceMotion });
    engine?.setAnimationSpeed(settings.animationSpeed);
  }, [settings]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d0b12]">
      <canvas ref={canvasRef} className="block h-full w-full outline-none" tabIndex={0} aria-label="Lala Technologies office. Drag to pan, scroll to zoom, click colleagues and objects to interact." />
      {!ready ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-950/80">
          <div className="text-sm font-medium text-ink-200">Opening Lala Technologies…</div>
          <div className="h-1.5 w-56 overflow-hidden rounded-full bg-ink-700">
            <div className="h-full bg-brand-500 transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>
      ) : null}
      <WorldHud />
      {editing ? <MapEditor /> : <SelectionPopup />}
      {editing ? null : replayActive ? <ReplayBar /> : <EventControls />}
      <GameDialog />
    </div>
  );
}
