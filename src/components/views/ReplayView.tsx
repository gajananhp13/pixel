"use client";

import { useMemo, useState } from "react";
import { History, Play, Square } from "lucide-react";
import { EVENT_CATEGORY, EVENT_LABELS, type DevEvent } from "@/events/types";
import { devFor, repoShort } from "@/data/workspace";
import { startReplay, stopReplay } from "@/runtime/actions";
import { useApp } from "@/store/appStore";
import { Avatar, EventIcon, cx, formatTime } from "@/components/ui/primitives";
import { FeedFilterTabs, type FeedFilter } from "@/components/panels/ActivityFeed";
import { ViewHeader } from "./ViewHeader";

const RANGES = [
  { id: "1h", label: "Last hour", ms: 3600_000 },
  { id: "3h", label: "Last 3 hours", ms: 3 * 3600_000 },
  { id: "6h", label: "Last 6 hours", ms: 6 * 3600_000 },
  { id: "all", label: "Everything", ms: Infinity },
];

export function ReplayView() {
  const events = useApp((s) => s.events);
  const repoId = useApp((s) => s.repoId);
  const replay = useApp((s) => s.replay);
  const [range, setRange] = useState("3h");
  const [filter, setFilter] = useState<FeedFilter>("all");
  const [limit, setLimit] = useState(20);

  const selected = useMemo(() => {
    const ms = RANGES.find((r) => r.id === range)!.ms;
    const from = Date.now() - ms;
    return events
      .filter((e) => (repoId === "all" || e.repoId === repoId) && (filter === "all" || EVENT_CATEGORY[e.type] === filter) && Date.parse(e.timestamp) >= from)
      .slice(0, limit)
      .reverse(); // chronological
  }, [events, repoId, filter, range, limit]);

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      <ViewHeader
        title="CCTV Footage"
        subtitle="Shankar rewinds the CCTV: past office happenings play back in order, with the same animations. Replays are not pinned to the noticeboard again."
        icon={<History className="h-5 w-5" />}
      />

      <section className="rounded-xl border border-ink-700 bg-ink-850 p-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div className="space-y-3">
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">Time range</div>
              <div className="flex flex-wrap gap-1.5">
                {RANGES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRange(r.id)}
                    className={cx("rounded-lg border px-3 py-1.5 text-sm", range === r.id ? "border-brand-500/60 bg-brand-500/15 text-white" : "border-ink-700 text-ink-300 hover:border-ink-500")}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">What to watch</div>
              <FeedFilterTabs value={filter} onChange={setFilter} />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">At most {limit} events (newest)</div>
              <input type="range" min={5} max={60} step={5} value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="w-full max-w-xs accent-brand-500" aria-label="Maximum events to replay" />
            </div>
          </div>
          <div className="flex flex-col items-stretch justify-end gap-2 sm:w-48">
            <div className="text-sm text-ink-300">
              <span className="text-2xl font-semibold text-white">{selected.length}</span> events
              <div className="text-xs text-ink-400">{repoId === "all" ? "all projects" : repoShort(repoId)}</div>
            </div>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={() => startReplay(selected)}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-4 w-4" /> Replay in the office
            </button>
            {replay.active ? (
              <button type="button" onClick={stopReplay} className="flex items-center justify-center gap-2 rounded-lg bg-ink-700 px-4 py-2 text-sm text-ink-100 hover:bg-ink-600">
                <Square className="h-4 w-4" /> Stop current replay
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-ink-700 bg-ink-850">
        <h2 className="border-b border-ink-700 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Footage timeline (oldest first)</h2>
        {selected.length === 0 ? <p className="py-10 text-center text-sm text-ink-400">No events in this range.</p> : null}
        <ol className="relative p-4 pl-8">
          <span className="absolute bottom-4 left-[19px] top-4 w-px bg-ink-700" />
          {selected.map((e: DevEvent, i) => (
            <li key={e.id} className="relative mb-2.5 flex items-center gap-2.5 text-sm">
              <span className={cx("absolute -left-[17px] h-2.5 w-2.5 rounded-full ring-4 ring-ink-850", replay.active && replay.current?.id === e.id ? "bg-sky-400" : "bg-ink-500")} />
              <span className="w-12 shrink-0 font-mono text-xs text-ink-400">{formatTime(e.timestamp)}</span>
              <EventIcon type={e.type} className="h-4 w-4 shrink-0" />
              <Avatar dev={devFor(e.actorId)} size={20} />
              <span className="min-w-0 flex-1 truncate text-ink-200">
                <span className="text-ink-400">{EVENT_LABELS[e.type]} · </span>
                {e.title}
              </span>
              <span className="hidden max-w-[120px] shrink-0 truncate text-xs text-ink-500 sm:inline">{repoShort(e.repoId)}</span>
              <span className="sr-only">step {i + 1}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
