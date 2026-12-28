"use client";

import { useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { formatClock } from "@/game/rules";
import { useGame } from "@/game/store";
import type { LogEntry } from "@/game/types";
import { cx } from "@/components/ui/primitives";
import { ViewHeader } from "./ViewHeader";

const TONES: { id: "all" | LogEntry["tone"]; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "success", label: "Wins" },
  { id: "warning", label: "Warnings" },
  { id: "error", label: "Setbacks" },
  { id: "info", label: "Notes" },
];

const TONE_TEXT: Record<LogEntry["tone"], string> = {
  info: "text-ink-200",
  success: "text-emerald-600",
  warning: "text-amber-700",
  error: "text-red-600",
};

/** Founder journal: everything that happened this campaign, newest day first. */
export function ActivityView() {
  const log = useGame((g) => g.log);
  const decisions = useGame((g) => g.decisions);
  const [tone, setTone] = useState<(typeof TONES)[number]["id"]>("all");
  const [query, setQuery] = useState("");

  const days = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = log.filter((l) => (tone === "all" || l.tone === tone) && (!q || l.text.toLowerCase().includes(q)));
    const byDay = new Map<number, LogEntry[]>();
    for (const l of shown) byDay.set(l.day, [...(byDay.get(l.day) ?? []), l]);
    return [...byDay.entries()].sort((a, b) => b[0] - a[0]);
  }, [log, tone, query]);

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      <ViewHeader title="Journal" subtitle="Every action, decision and overnight result of this campaign." icon={<BookOpen className="h-5 w-5" />} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="g-input flex h-10 items-center gap-2">
          <Search className="h-4 w-4 text-ink-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the journal" aria-label="Search the journal" className="w-44 bg-transparent text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none" />
        </div>
        <div className="flex gap-2" role="group" aria-label="Filter">
          {TONES.map((t) => (
            <button key={t.id} type="button" onClick={() => setTone(t.id)} className={cx("g-btn h-9 px-3 text-xs", tone === t.id ? "g-btn-gold" : "g-btn-stone")}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {decisions.length ? (
        <section className="mb-4 g-panel p-4">
          <h2 className="g-title text-base">Key decisions</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {[...decisions].reverse().slice(0, 12).map((d, i) => (
              <li key={i} className="text-ink-200">
                <span className="text-ink-500">Day {d.day}</span> · {d.text}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {days.length === 0 ? <p className="g-panel py-12 text-center text-sm text-ink-400">{log.length ? "Nothing matches these filters." : "Nothing yet. Start a campaign in the Office."}</p> : null}
      <div className="space-y-4">
        {days.map(([day, entries]) => (
          <section key={day} className="g-panel">
            <h2 className="border-b border-ink-700 px-4 py-2 text-sm font-semibold text-ink-100">Day {day}</h2>
            <ul className="divide-y divide-ink-700/50">
              {entries.map((l) => (
                <li key={l.id} className="flex gap-3 px-4 py-2 text-sm">
                  <span className="w-16 shrink-0 text-xs text-ink-500">{formatClock(l.minute)}</span>
                  <span className={TONE_TEXT[l.tone]}>{l.text}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
