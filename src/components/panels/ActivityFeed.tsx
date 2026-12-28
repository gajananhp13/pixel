"use client";

import { useEffect, useMemo, useState } from "react";
import { Tag } from "lucide-react";
import { EVENT_CATEGORY, type DevEvent, type EventCategory } from "@/events/types";
import { devFor, devName, repoShort } from "@/data/workspace";
import { focusEvent } from "@/runtime/actions";
import { describeEvent, eventMatchesRepo } from "@/runtime/bootstrap";
import { useApp } from "@/store/appStore";
import { Avatar, EventIcon, cx, formatTime, timeAgo, useNow } from "@/components/ui/primitives";
import { FEED_LABELS } from "@/game/copy";

export type FeedFilter = "all" | EventCategory;

export const FEED_FILTERS: { id: FeedFilter; label: string }[] = [
  { id: "all", label: FEED_LABELS.all },
  { id: "commits", label: FEED_LABELS.commits },
  { id: "prs", label: FEED_LABELS.prs },
  { id: "issues", label: FEED_LABELS.issues },
  { id: "ci", label: FEED_LABELS.ci },
];

export function FeedFilterTabs({ value, onChange, counts }: { value: FeedFilter; onChange: (f: FeedFilter) => void; counts?: Partial<Record<FeedFilter, number>> }) {
  return (
    <div className="flex gap-0.5 rounded-lg bg-ink-800 p-0.5" role="tablist" aria-label="Filter activity">
      {FEED_FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          role="tab"
          aria-selected={value === f.id}
          onClick={() => onChange(f.id)}
          className={cx("flex-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium transition", value === f.id ? "bg-ink-600 text-ink-100" : "text-ink-400 hover:text-ink-200")}
        >
          {f.label}
          {counts?.[f.id] !== undefined ? <span className="ml-1 text-[10px] text-ink-400">{counts[f.id]}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** One activity row. Clicking it jumps to the world and highlights who and where. */
export function ActivityItem({ e, now, flash, detailed }: { e: DevEvent; now: number; flash?: boolean; detailed?: boolean }) {
  const dev = devFor(e.actorId);
  const status = e.status;
  return (
    <button
      type="button"
      onClick={() => focusEvent(e)}
      className={cx("group flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-ink-700/70", flash && "animate-flash")}
      title="Show where it happened"
    >
      <span className="relative mt-0.5">
        <Avatar dev={dev} size={30} />
        <span className="absolute -bottom-1 -right-1 rounded-full bg-ink-900 p-[2px]">
          <EventIcon type={e.type} className="h-3.5 w-3.5" />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-1.5">
          <span className="truncate text-[13px] font-semibold text-ink-100">{dev?.name ?? devName(e.actorId)}</span>
          <span className="ml-auto shrink-0 text-[11px] text-ink-500" title={new Date(e.timestamp).toLocaleString()}>
            {detailed ? formatTime(e.timestamp) : timeAgo(e.timestamp, now)}
          </span>
        </span>
        <span className={cx("block text-[12.5px] leading-snug text-ink-300", detailed ? "" : "line-clamp-2")}>{describeEvent(e)}</span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-400">
          <span className="max-w-[45%] truncate rounded bg-ink-800 px-1.5 py-px font-mono text-ink-300">{repoShort(e.repoId)}</span>
          {e.branch ? (
            <span className="flex items-center gap-0.5 font-mono">
              <Tag className="h-3 w-3" />
              {e.branch}
            </span>
          ) : null}
          {status === "failure" || status === "conflict" ? <span className="rounded bg-red-400/10 px-1.5 py-px font-semibold text-red-600">{status}</span> : null}
          {status === "success" || status === "merged" || status === "approved" ? <span className="rounded bg-emerald-400/10 px-1.5 py-px font-semibold text-emerald-600">{status}</span> : null}
        </span>
      </span>
    </button>
  );
}

/** Office noticeboard: work updates, approvals, notices and systems, for the selected project. */
export function ActivityFeed({ limit = 60, className }: { limit?: number; className?: string }) {
  const events = useApp((s) => s.events);
  const repoId = useApp((s) => s.repoId);
  const flashEventId = useApp((s) => s.flashEventId);
  const now = useNow(10000);
  const [filter, setFilter] = useState<FeedFilter>("all");
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    if (!flashEventId) return;
    setFlash(flashEventId);
    const t = setTimeout(() => setFlash(null), 1600);
    return () => clearTimeout(t);
  }, [flashEventId]);

  const scoped = useMemo(() => events.filter((e) => eventMatchesRepo(e, repoId)), [events, repoId]);
  const shown = useMemo(() => scoped.filter((e) => filter === "all" || EVENT_CATEGORY[e.type] === filter).slice(0, limit), [scoped, filter, limit]);

  return (
    <div className={cx("flex min-h-0 flex-col", className)}>
      <div className="px-3 pb-2">
        <FeedFilterTabs value={filter} onChange={setFilter} />
      </div>
      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-1.5 pb-3">
        {shown.length === 0 ? <p className="px-3 py-8 text-center text-sm text-ink-400">Nothing on the noticeboard yet.</p> : null}
        {shown.map((e) => (
          <ActivityItem key={e.id} e={e} now={now} flash={flash === e.id} />
        ))}
      </div>
    </div>
  );
}
