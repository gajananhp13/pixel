"use client";

import { Bot, Crosshair, Heart, LocateFixed, Video, VideoOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Developer } from "@/data/types";
import { getWorldEngine } from "@/engine/worldRef";
import { focusCharacter } from "@/runtime/actions";
import { GameActions } from "@/components/world/GameActions";
import { NPC_BY_ID } from "@/game/data/bots";
import { relationshipLabel } from "@/game/rules";
import { useGame } from "@/game/store";
import { useApp } from "@/store/appStore";
import { repoShort, useWorkspace } from "@/data/workspace";
import { Avatar, Badge, cx } from "@/components/ui/primitives";

/** Character profile: compact (world popup) or card (Bots page). */
export function DeveloperProfile({ dev, variant = "popup", onClose }: { dev: Developer; variant?: "popup" | "card"; onClose?: () => void }) {
  const status = useApp((s) => s.characterStatus[dev.id]);
  const ws = useWorkspace();
  const seated = ws.team.some((d) => d.id === dev.id);
  const [following, setFollowing] = useState(false);
  const npc = NPC_BY_ID[dev.id];
  const relationship = useGame((g) => g.relationships[dev.id] ?? 0);
  const playerName = useGame((g) => g.startup?.founderName);

  useEffect(() => {
    if (variant !== "popup") return;
    const t = setInterval(() => setFollowing(getWorldEngine()?.isFollowing(dev.id) ?? false), 300);
    return () => clearInterval(t);
  }, [dev.id, variant]);

  return (
    <div className={cx(variant === "popup" ? "w-[300px]" : "w-full")}>
      <div className="flex items-start gap-3">
        <Avatar dev={dev} size={variant === "popup" ? 46 : 56} ring />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-ink-100">{dev.isPlayer ? `${playerName ?? "You"} (you)` : dev.name}</h3>
          </div>
          <div className="text-xs text-ink-300">{dev.role}</div>
          <div className="text-[11px] text-ink-400">
            {npc ? (
              <span className="italic">{npc.personality}</span>
            ) : dev.isPlayer ? (
              "Founder · Desk B3 · the only human here"
            ) : (
              `@${dev.handle}`
            )}
          </div>
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-ink-400 hover:bg-ink-700 hover:text-ink-100">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-lg bg-ink-800 px-2.5 py-2 text-xs">
        <span className={cx("h-2 w-2 shrink-0 rounded-full", status?.eventBusy ? "animate-pulse bg-amber-400" : status?.seated ? "bg-emerald-400" : "bg-sky-400")} />
        <span className="truncate text-ink-200">{seated ? (status?.status ?? "Working at desk") : dev.isBot ? "Automation · no desk" : "Not in the office today"}</span>
      </div>
      {npc ? (
        <div className="mt-1.5 flex items-center gap-2 rounded-lg bg-ink-800 px-2.5 py-1.5 text-xs">
          <Heart className={cx("h-3.5 w-3.5 shrink-0", relationship >= 8 ? "text-pink-600" : relationship <= -8 ? "text-red-600" : "text-ink-400")} />
          <span className="text-ink-300">Relationship:</span>
          <span className="font-semibold text-ink-100">{relationshipLabel(relationship)}</span>
          <span className="ml-auto text-[10px] text-ink-500">{relationship > 0 ? "+" : ""}{relationship}</span>
        </div>
      ) : null}

      <div className="mt-2.5 flex flex-wrap gap-1">
        {dev.repoIds.slice(0, 6).map((r) => (
          <Badge key={r} tone="neutral" className="normal-case tracking-normal">
            {repoShort(r)}
          </Badge>
        ))}
      </div>

      {variant === "card" && npc ? (
        <div className="mt-3 space-y-1.5 text-xs">
          <div className="rounded-lg bg-ink-800 px-2.5 py-2">
            <div className="text-[10px] uppercase tracking-wider text-ink-400">Helps with</div>
            <div className="text-ink-100">{npc.helpsWith}</div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-ink-500">
            <Bot className="h-3.5 w-3.5" /> Brain: {npc.brain === "scripted" ? "scripted lines (AI-ready)" : npc.brain}
          </div>
        </div>
      ) : null}
      {variant === "card" && dev.isPlayer ? <p className="mt-3 text-xs text-ink-400">That&apos;s you. Your numbers live in the dashboard panel.</p> : null}

      {variant === "popup" ? <GameActions objectId={`npc:${dev.id}`} /> : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {variant === "popup" ? (
          <button
            type="button"
            onClick={() => {
              const e = getWorldEngine();
              if (!e) return;
              e.follow(following ? null : dev.id);
              setFollowing(!following);
            }}
            className={cx("flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium", following ? "bg-sky-500/20 text-sky-700" : "bg-ink-700 text-ink-100 hover:bg-ink-600")}
          >
            {following ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
            {following ? "Stop following" : "Follow"}
          </button>
        ) : !seated ? null : (
          <button type="button" onClick={() => focusCharacter(dev.id)} className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-2.5 py-1.5 text-xs font-medium text-ink-100 hover:bg-ink-600">
            <LocateFixed className="h-3.5 w-3.5" /> Locate in world
          </button>
        )}
        {variant === "popup" ? (
          <button
            type="button"
            onClick={() => getWorldEngine()?.focusTarget({ kind: "actor", actorId: dev.id }, 2.4)}
            className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-2.5 py-1.5 text-xs font-medium text-ink-100 hover:bg-ink-600"
          >
            <Crosshair className="h-3.5 w-3.5" /> Zoom
          </button>
        ) : null}
      </div>
    </div>
  );
}
