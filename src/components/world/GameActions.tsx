"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, Footprints } from "lucide-react";
import { INTERACTION_BY_ID } from "@/game/data/interactions";
import { actionsFor, choicesFor, formatDeltas } from "@/game/rules";
import { doAction, isPlayerNear } from "@/game/runtime";
import { useGame } from "@/game/store";
import type { GameAction } from "@/game/types";
import { cx } from "@/components/ui/primitives";

/**
 * Game actions for the selected object or colleague, rendered inside the
 * existing location card / profile popup. Data comes from game/data.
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
    return <p className="mt-3 rounded-lg bg-ink-800 px-2.5 py-2 text-xs text-ink-400">{game.phase === "onboarding" ? "Join the company to interact." : "The workday is over."}</p>;
  }
  const actions = actionsFor(interaction, game);
  const result = game.lastResult?.objectId === objectId ? game.lastResult : null;

  if (choosing) {
    const choices = choicesFor(choosing.choices, game);
    return (
      <div className="mt-3 space-y-1.5">
        <button type="button" onClick={() => setChoosing(null)} className="flex items-center gap-1 text-[11px] text-ink-400 hover:text-ink-200">
          <ChevronLeft className="h-3 w-3" /> Back
        </button>
        {choosing.prompt ? <p className="rounded-lg bg-ink-800 px-2.5 py-2 text-xs leading-relaxed text-ink-200">{choosing.prompt}</p> : null}
        {choices.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={!near}
            onClick={() => {
              if (doAction(objectId, choosing.id, c.id)) setChoosing(null);
            }}
            className="block w-full disabled:cursor-not-allowed disabled:opacity-50 rounded-lg border border-brand-500/30 bg-brand-500/10 px-2.5 py-1.5 text-left text-xs font-medium text-brand-100 hover:bg-brand-500/25"
          >
            {c.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-3">
      {result ? (
        <div className="mb-2 rounded-lg border border-ink-600 bg-ink-800 px-2.5 py-2 text-xs">
          <div className="font-semibold text-ink-100">{result.label}</div>
          <p className="mt-0.5 leading-relaxed text-ink-300">{result.text}</p>
          {formatDeltas(result.deltas) ? <p className="mt-1 text-[11px] text-amber-200">{formatDeltas(result.deltas)}</p> : null}
          {result.completed.length ? <p className="mt-1 text-[11px] font-semibold text-emerald-300">Mission complete!</p> : null}
        </div>
      ) : null}
      {!near && actions.length > 0 ? (
        <p className="mb-1.5 flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[11px] text-amber-100">
          <Footprints className="h-3.5 w-3.5 shrink-0" /> Walk closer (W A S D) to do something here.
        </p>
      ) : null}
      {actions.length === 0 ? <p className="text-xs text-ink-400">Nothing to do here right now.</p> : null}
      <div className="flex flex-col gap-1.5">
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
              "rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition",
              enabled ? "bg-brand-500/85 text-white hover:bg-brand-500" : "cursor-not-allowed bg-ink-700 text-ink-400",
            )}
          >
            {action.label}
            {!allowed && reason ? <span className="ml-1 font-normal">· {reason}</span> : null}
          </button>
          );
        })}
      </div>
    </div>
  );
}
