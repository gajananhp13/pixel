"use client";

import { useEffect } from "react";
import { ArrowRight, X } from "lucide-react";
import { getWorldEngine } from "@/engine/worldRef";
import { POI_BY_ID, ROOM_BY_ID } from "@/engine/world/officeLayout";
import { devFor } from "@/data/workspace";
import { useApp } from "@/store/appStore";
import { BOT_GUIDES, OBJECTS, PANEL_TITLES } from "@/portfolio/office";
import { greetBot, openPanel } from "@/portfolio/runtime";
import { Avatar, GameButton } from "@/components/ui/primitives";

/**
 * Small card for the selected bot or room, docked in the bottom-left corner
 * so it never hides the map. Objects open their portfolio panel instead.
 * Each bot points the visitor to a destination.
 */
export function SelectionPopup() {
  const selection = useApp((s) => s.selection);
  const setSelection = useApp((s) => s.setSelection);
  const botId = selection?.kind === "character" ? selection.id : null;

  useEffect(() => {
    if (botId) greetBot(botId);
  }, [botId]);

  if (!selection) return null;
  const close = () => {
    setSelection(null);
    getWorldEngine()?.select(null);
  };

  let header: React.ReactNode = null;
  let action: React.ReactNode = null;

  if (selection.kind === "character") {
    const dev = devFor(selection.id);
    if (!dev) return null;
    const guide = BOT_GUIDES[dev.id];
    header = (
      <div className="flex items-center gap-2.5">
        <Avatar dev={dev} size={36} />
        <div className="min-w-0 flex-1">
          <div className="font-game truncate text-base font-bold text-ink-100">{dev.isPlayer ? "You (visitor)" : dev.name}</div>
          <div className="truncate text-xs text-ink-400">{dev.isPlayer ? "Exploring the portfolio" : guide ? `${guide.title} · office bot` : "Office bot"}</div>
        </div>
      </div>
    );
    if (guide) {
      action = (
        <>
          <p className="mt-2 text-sm italic text-ink-200">&ldquo;{guide.line}&rdquo;</p>
          <GameButton tone="purple" size="sm" className="mt-2 w-full" onClick={() => openPanel(guide.panel)}>
            {PANEL_TITLES[guide.panel.id]} <ArrowRight className="h-3.5 w-3.5" />
          </GameButton>
        </>
      );
    }
  } else if (selection.kind === "poi") {
    const poi = POI_BY_ID[selection.id];
    const cfg = OBJECTS[selection.id];
    header = (
      <div className="min-w-0">
        <div className="font-game truncate text-base font-bold text-ink-100">{poi.name}</div>
        <div className="line-clamp-2 text-xs text-ink-400">{poi.description}</div>
      </div>
    );
    if (cfg)
      action = (
        <GameButton tone="purple" size="sm" className="mt-2 w-full" onClick={() => openPanel(cfg.panel)}>
          Open <ArrowRight className="h-3.5 w-3.5" />
        </GameButton>
      );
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
    <div className="g-panel animate-pop scroll-slim absolute left-3 top-24 z-20 sm:bottom-24 sm:top-auto max-h-[50%] w-[290px] overflow-y-auto p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">{header}</div>
        <button type="button" onClick={close} aria-label="Close" className="g-btn g-btn-red -mr-0.5 -mt-0.5 h-7 w-7 p-0">
          <X className="h-4 w-4" />
        </button>
      </div>
      {action}
    </div>
  );
}
