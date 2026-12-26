"use client";

import { useMemo, useState } from "react";
import { Activity, Search } from "lucide-react";
import { EVENT_CATEGORY, type DevEvent } from "@/events/types";
import { devName, repoLabel, useWorkspace } from "@/data/workspace";
import { describeEvent } from "@/runtime/bootstrap";
import { setRepoScope } from "@/runtime/actions";
import { useApp } from "@/store/appStore";
import { useNow } from "@/components/ui/primitives";
import { ActivityItem, FeedFilterTabs, type FeedFilter } from "@/components/panels/ActivityFeed";
import { ViewHeader } from "./ViewHeader";

function groupByHour(events: DevEvent[]) {
  const groups: { label: string; items: DevEvent[] }[] = [];
  for (const e of events) {
    const d = new Date(e.timestamp);
    const label = `${d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })} · ${d.toLocaleTimeString([], { hour: "2-digit" })}`;
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(e);
    else groups.push({ label, items: [e] });
  }
  return groups;
}

export function ActivityView() {
  const events = useApp((s) => s.events);
  const repoId = useApp((s) => s.repoId);
  const ws = useWorkspace();
  const now = useNow(15000);
  const [filter, setFilter] = useState<FeedFilter>("all");
  const [actor, setActor] = useState("all");
  const [query, setQuery] = useState("");

  const scoped = useMemo(() => events.filter((e) => repoId === "all" || e.repoId === repoId), [events, repoId]);
  const counts = useMemo(() => {
    const c: Partial<Record<FeedFilter, number>> = { all: scoped.length };
    for (const e of scoped) c[EVENT_CATEGORY[e.type]] = (c[EVENT_CATEGORY[e.type]] ?? 0) + 1;
    return c;
  }, [scoped]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter(
      (e) =>
        (filter === "all" || EVENT_CATEGORY[e.type] === filter) &&
        (actor === "all" || e.actorId === actor) &&
        (!q || describeEvent(e).toLowerCase().includes(q) || repoLabel(e.repoId).toLowerCase().includes(q) || (e.branch ?? "").toLowerCase().includes(q) || devName(e.actorId).toLowerCase().includes(q) || e.actorId.includes(q)),
    );
  }, [scoped, filter, actor, query]);
  const groups = groupByHour(shown);

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      <ViewHeader title="Office Noticeboard" subtitle="Work updates, approval requests, notices and systems drama. Click an entry to see where it happened." icon={<Activity className="h-5 w-5" />} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="min-w-[280px] flex-1">
          <FeedFilterTabs value={filter} onChange={setFilter} counts={counts} />
        </div>
        <label className="flex h-9 items-center gap-2 rounded-lg border border-ink-700 bg-ink-850 px-2.5">
          <Search className="h-4 w-4 text-ink-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the noticeboard" className="w-40 bg-transparent text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none" />
        </label>
        <select value={repoId} onChange={(e) => setRepoScope(e.target.value)} className="h-9 rounded-lg border border-ink-700 bg-ink-850 px-2 text-sm text-ink-100" aria-label="Project">
          <option value="all">All projects</option>
          {ws.repos.map((r) => (
            <option key={r.id} value={r.id}>
              {ws.mode === "mock" ? r.id : r.fullName}
            </option>
          ))}
        </select>
        <select value={actor} onChange={(e) => setActor(e.target.value)} className="h-9 rounded-lg border border-ink-700 bg-ink-850 px-2 text-sm text-ink-100" aria-label="Colleague">
          <option value="all">All colleagues</option>
          {ws.people.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {groups.length === 0 ? <p className="rounded-xl border border-ink-700 bg-ink-850 py-12 text-center text-sm text-ink-400">Nothing on the noticeboard matches these filters.</p> : null}
      <div className="space-y-4">
        {groups.map((g) => (
          <section key={g.label} className="rounded-xl border border-ink-700 bg-ink-850">
            <h2 className="border-b border-ink-700 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
              {g.label} <span className="font-normal normal-case text-ink-500">· {g.items.length} events</span>
            </h2>
            <div className="p-1.5">
              {g.items.map((e) => (
                <ActivityItem key={e.id} e={e} now={now} detailed />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
