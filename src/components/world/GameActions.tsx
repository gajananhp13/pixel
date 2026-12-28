"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, Footprints } from "lucide-react";
import { INTERACTION_BY_ID } from "@/game/data/interactions";
import { actionsFor, choicesFor, formatCost, formatDeltas, unaffordable } from "@/game/rules";
import { doAction, isPlayerNear } from "@/game/runtime";
import { useGame } from "@/game/store";
import type { GameAction } from "@/game/types";
import { cx } from "@/components/ui/primitives";

/**
 * Game actions for the selected object or bot, rendered inside the selection
 * popup. Each one shows its cost and likely effect before you commit.
 */
/** Re-checks a few times a second whether the player is within reach. */
function usePlayerNear(objectId: string) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const check = () => setNear(isPlayerNear(objectId));
    check();
    const t = window.setInterval(check, 200);
    return () => window.clearInterval(t);
  }, [objectId]);
  return near;
}

export function GameActions({ objectId }: { objectId: string }) {
  const game = useGame();
  const near = usePlayerNear(objectId);
  const [choosing, setChoosing] = useState<GameAction | null>(null);
  const interaction = INTERACTION_BY_ID[objectId];
  if (!interaction) return null;
  if (game.phase !== "playing") {
    return <p className="g-well mt-3 px-2.5 py-2 text-xs text-ink-400">{game.phase === "onboarding" ? "Start a campaign to interact." : "The day is over."}</p>;
  }
  const actions = actionsFor(interaction, game);
  const result = game.lastResult?.objectId === objectId ? game.lastResult : null;

  if (choosing) {
    const choices = choicesFor(choosing.choices, game);
    return (
      <div className="mt-3 space-y-2.5">
        <button type="button" onClick={() => setChoosing(null)} className="g-btn g-btn-stone h-7 px-2 text-xs">
          <ChevronLeft className="h-3 w-3" /> Back
        </button>
        {choosing.prompt ? <p className="g-well px-2.5 py-2 text-xs leading-relaxed text-ink-200">{choosing.prompt}</p> : null}
        {choices.map((c) => {
          const total = { cash: (choosing.cost?.cash ?? 0) + (c.cost?.cash ?? 0), energy: (choosing.cost?.energy ?? 0) + (c.cost?.energy ?? 0) };
          const blocked = unaffordable(total, game);
          const costText = formatCost(total);
          return (
            <button
              key={c.id}
              type="button"
              disabled={!near || !!blocked}
              onClick={() => {
                if (doAction(objectId, choosing.id, c.id)) setChoosing(null);
              }}
              className="g-btn g-btn-blue w-full flex-col items-start gap-0 px-3 py-2 text-left text-sm"
            >
              {c.label}
              {costText || c.hint || blocked ? <span className="block font-sans text-[11px] font-normal opacity-80">{[costText ? `Costs ${costText}` : "", c.hint ?? "", blocked ?? ""].filter(Boolean).join(" · ")}</span> : null}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="mt-3">
      {result ? (
        <div className="g-well mb-2.5 px-2.5 py-2 text-xs">
          <div className="font-game text-sm font-bold text-amber-700">{result.label}</div>
          <p className="mt-0.5 leading-relaxed text-ink-300">{result.text}</p>
          {formatDeltas(result.deltas) ? <p className="font-game mt-1 text-xs font-semibold text-emerald-600">{formatDeltas(result.deltas)}</p> : null}
          {result.completed.length ? <p className="font-game mt-1 text-sm font-bold text-amber-700">★ Level cleared!</p> : null}
        </div>
      ) : null}
      {!near && actions.length > 0 ? (
        <p className="font-game mb-2.5 flex items-center gap-1.5 rounded-lg border-2 border-[#2a2350] bg-amber-400 px-2.5 py-1.5 text-xs font-semibold text-amber-950">
          <Footprints className="h-4 w-4 shrink-0" /> Walk closer to use this
        </p>
      ) : null}
      {actions.length === 0 ? <p className="text-xs text-ink-400">Nothing to do here right now.</p> : null}
      <div className="flex flex-col gap-2.5">
        {actions.map(({ action, enabled: allowed, reason }) => {
          const enabled = allowed && near;
          return (
          <button
            key={action.id}
            type="button"
            disabled={!enabled}
            title={reason ?? action.hint}
            onClick={() => (action.choices?.length ? setChoosing(action) : doAction(objectId, action.id))}
            className={cx(
              "g-btn w-full flex-col items-start gap-0 px-3 py-2 text-left text-sm",
              enabled ? "g-btn-green" : "g-btn-stone",
            )}
          >
            {action.label}
            {!allowed && reason ? <span className="block font-sans text-[11px] font-normal">{reason}</span> : null}
            {allowed && (action.cost || action.hint) ? (
              <span className="block font-sans text-[11px] font-normal opacity-85">{[action.cost ? formatCost(action.cost) : "", action.hint ?? ""].filter(Boolean).join(" · ")}</span>
            ) : null}
          </button>
          );
        })}
      </div>
    </div>
  );
}
