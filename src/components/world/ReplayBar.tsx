"use client";

import { Pause, Play, Square } from "lucide-react";
import { replayController } from "@/events/ReplayController";
import { EVENT_LABELS } from "@/events/types";
import { devFor } from "@/data/workspace";
import { stopReplay } from "@/runtime/actions";
import { useApp } from "@/store/appStore";
import { Badge, EventIcon, cx, formatTime } from "@/components/ui/primitives";

const SPEEDS = [0.5, 1, 2, 4];

export function ReplayBar() {
  const replay = useApp((s) => s.replay);
  const done = replay.index >= replay.total && !replay.playing;
  const pct = replay.total ? (replay.index / replay.total) * 100 : 0;
  const cur = replay.current;

  return (
    <div className="absolute bottom-3 left-1/2 z-30 w-[min(640px,calc(100%-1.5rem))] -translate-x-1/2 rounded-xl border border-sky-500/40 bg-ink-900/95 p-2.5 shadow-xl shadow-[#2a2350]/20 backdrop-blur">
      <div className="flex items-center gap-2">
        <Badge tone="info">CCTV replay</Badge>
        <button
          type="button"
          onClick={() => (replay.playing ? replayController.pause() : replayController.play())}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-sky-700 hover:bg-sky-500/30"
          aria-label={replay.playing ? "Pause replay" : "Resume replay"}
        >
          {replay.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button type="button" onClick={stopReplay} className="flex h-8 items-center gap-1.5 rounded-lg bg-ink-700 px-2.5 text-xs font-medium text-ink-100 hover:bg-ink-600" aria-label="Stop replay">
          <Square className="h-3.5 w-3.5" /> Exit
        </button>
        <div className="min-w-0 flex-1 px-1">
          {cur ? (
            <div className="flex items-center gap-1.5 truncate text-xs text-ink-200">
              <EventIcon type={cur.type} className="h-3.5 w-3.5 shrink-0" />
              <span className="font-mono text-ink-400">{formatTime(cur.timestamp)}</span>
              <span className="truncate">
                {devFor(cur.actorId)?.name.split(" ")[0]} · {EVENT_LABELS[cur.type]} · {cur.title}
              </span>
            </div>
          ) : null}
        </div>
        <div className="hidden items-center rounded-lg bg-ink-800 p-0.5 sm:flex">
          {SPEEDS.map((s) => (
            <button key={s} type="button" onClick={() => replayController.setSpeed(s)} className={cx("h-7 rounded-md px-2 text-xs font-semibold", replay.speed === s ? "bg-ink-600 text-ink-100" : "text-ink-400 hover:text-ink-200")}>
              {s}x
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
          <div className="h-full bg-sky-400 transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-[11px] tabular-nums text-ink-400">
          {replay.index}/{replay.total} {done ? "· finished" : ""}
        </span>
      </div>
    </div>
  );
}
