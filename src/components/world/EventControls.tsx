"use client";

import { Moon } from "lucide-react";
import { useGame } from "@/game/store";
import { openExitDoor } from "@/game/runtime";
import { burnOf } from "@/game/rules";
import { formatINR } from "@/game/data/startup";
import { useApp } from "@/store/appStore";
import { setSimulationRunning } from "@/runtime/actions";
import { GameButton, Switch } from "@/components/ui/primitives";

/**
 * Bottom toolbar: end the day, plus the optional "bot buzz" (bots tinkering
 * in the background). The buzz is cosmetic and never changes the game state.
 */
export function EventControls() {
  const running = useApp((s) => s.simulation.running);
  const g = useGame();
  const playing = g.phase === "playing";
  if (!g.startup) return null;

  return (
    <div className="g-panel absolute bottom-3 left-1/2 z-30 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-3 px-3 py-2">
      <label className="font-game flex items-center gap-2 text-sm font-semibold text-ink-100" title="Your team moves around and chats. Cosmetic only: it never changes your numbers.">
        <span className="hidden sm:inline">Office life</span>
        <Switch checked={running} onChange={setSimulationRunning} label="Office life" />
      </label>
      <div className="h-8 w-[2px] rounded bg-ink-600" />
      <GameButton tone="gold" onClick={openExitDoor} disabled={!playing || !!g.pendingEvent || !!g.pendingDecision} title={`Walk to the main door to end the day. Tonight's costs: ${formatINR(Math.round(burnOf(g) / 30))}`}>
        <Moon className="h-4 w-4" />
        End day
        <span className="hidden text-xs font-medium opacity-75 md:inline">(−{formatINR(Math.round(burnOf(g) / 30))})</span>
      </GameButton>
    </div>
  );
}
