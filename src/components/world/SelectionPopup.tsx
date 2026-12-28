"use client";

import { X } from "lucide-react";
import { getWorldEngine } from "@/engine/worldRef";
import { POI_BY_ID, ROOM_BY_ID } from "@/engine/world/officeLayout";
import { devFor } from "@/data/workspace";
import { useApp } from "@/store/appStore";
import { NPC_BY_ID } from "@/game/data/bots";
import { relationshipLabel } from "@/game/rules";
import { useGame } from "@/game/store";
import { Avatar } from "@/components/ui/primitives";
import { GameActions } from "./GameActions";

/**
 * Small card for the selected bot or object, docked in the bottom-left
 * corner so it never hides the map. Shows who/what it is and what you can do.
 */
export function SelectionPopup() {
  const selection = useApp((s) => s.selection);
  const setSelection = useApp((s) => s.setSelection);
  const relationships = useGame((g) => g.relationships);
  const playerName = useGame((g) => g.startup?.founderName);

  if (!selection) return null;
  const close = () => {
    setSelection(null);
    getWorldEngine()?.select(null);
  };

  let header: React.ReactNode = null;
  let objectId: string | null = null;

  if (selection.kind === "character") {
    const dev = devFor(selection.id);
    if (!dev) return null;
    const npc = NPC_BY_ID[dev.id];
    const rel = relationships[dev.id] ?? 0;
    header = (
      <div className="flex items-center gap-2.5">
        <Avatar dev={dev} size={36} />
        <div className="min-w-0 flex-1">
          <div className="font-game truncate text-base font-bold text-ink-100">{dev.isPlayer ? `${playerName ?? "You"} (you)` : dev.name}</div>
          <div className="truncate text-xs text-ink-400">
            {dev.role}
            {npc ? ` · ${relationshipLabel(rel)}` : ""}
          </div>
        </div>
      </div>
    );
    objectId = `npc:${dev.id}`;
  } else if (selection.kind === "poi") {
    const poi = POI_BY_ID[selection.id];
    header = (
      <div className="min-w-0">
        <div className="font-game truncate text-base font-bold text-ink-100">{poi.name}</div>
        <div className="line-clamp-2 text-xs text-ink-400">{poi.description}</div>
      </div>
    );
    objectId = `poi:${selection.id}`;
  } else if (selection.kind === "room") {
    const room = ROOM_BY_ID[selection.id];
    header = (
      <div className="min-w-0">
        <div className="font-game truncate text-base font-bold text-ink-100">{room.name}</div>
        <div className="line-clamp-2 text-xs text-ink-400">{room.description}</div>
      </div>
    );
  }

  return (
    <div className="g-panel animate-pop scroll-slim absolute bottom-24 left-3 z-20 max-h-[50%] w-[290px] overflow-y-auto p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">{header}</div>
        <button type="button" onClick={close} aria-label="Close" className="g-btn g-btn-red -mr-0.5 -mt-0.5 h-7 w-7 p-0">
          <X className="h-4 w-4" />
        </button>
      </div>
      {objectId ? <GameActions objectId={objectId} /> : null}
    </div>
  );
}
