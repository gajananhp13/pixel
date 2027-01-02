"use client";

import { Maximize2, ZoomIn, ZoomOut, LocateFixed, PencilRuler } from "lucide-react";
import { setEditorActive, useEditor } from "@/editor/store";
import { getWorldEngine } from "@/engine/worldRef";
import { useApp } from "@/store/appStore";
import { IconButton } from "@/components/ui/primitives";

export function WorldHud() {
  const selection = useApp((s) => s.selection);
  const editing = useEditor((s) => s.active);

  return (
    <>
      <div className="absolute right-2 top-2 z-20 flex flex-col gap-1.5">
        <IconButton label={editing ? "Close the map editor" : "Customise the map"} active={editing} onClick={() => setEditorActive(!editing)}>
          <PencilRuler className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton label="Zoom in (+)" onClick={() => getWorldEngine()?.zoomIn()}>
          <ZoomIn className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton label="Zoom out (-)" onClick={() => getWorldEngine()?.zoomOut()}>
          <ZoomOut className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton label="Fit office to screen (0)" onClick={() => getWorldEngine()?.fit()}>
          <Maximize2 className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton
          label="Center on selection"
          disabled={!selection}
          onClick={() => {
            const e = getWorldEngine();
            if (e && selection) e.focusTarget(e.selectionTarget(selection));
          }}
        >
          <LocateFixed className="h-3.5 w-3.5" />
        </IconButton>
      </div>

    </>
  );
}
