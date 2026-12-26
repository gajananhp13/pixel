"use client";

import { useMemo } from "react";
import { Bot, Lock, Send, Sparkles, X } from "lucide-react";
import { devName, getSnapshots, repoShort } from "@/data/workspace";
import { EVENT_LABELS } from "@/events/types";
import { eventMatchesRepo } from "@/runtime/bootstrap";
import { focusEvent } from "@/runtime/actions";
import { useApp } from "@/store/appStore";
import { Badge, EventIcon } from "@/components/ui/primitives";

const PHASE3_PROMPTS = ["Why did the last deploy fail?", "Summarize today's pull requests", "Who should review #142?", "What changed in checkout-api this week?"];

/**
 * Phase 3 placeholder. The digest below is computed with plain rules from the
 * mock events — there is no AI model behind it in Phase 1.
 */
export function AssistantPanel() {
  const setOpen = useApp((s) => s.setAssistantOpen);
  const events = useApp((s) => s.events);
  const repoId = useApp((s) => s.repoId);
  const dataVersion = useApp((s) => s.dataVersion);

  const digest = useMemo(() => {
    const hourAgo = Date.now() - 3600_000;
    const recent = events.filter((e) => eventMatchesRepo(e, repoId) && Date.parse(e.timestamp) > hourAgo);
    const count = (t: string) => recent.filter((e) => e.type === t).length;
    const snaps = getSnapshots().filter((s) => repoId === "all" || s.repoId === repoId);
    const failing = snaps.filter((s) => s.ci.status === "failure");
    const conflicts = snaps.flatMap((s) => s.pullRequests.filter((p) => p.state === "conflict"));
    const waiting = snaps.flatMap((s) => s.pullRequests.filter((p) => p.state === "open"));
    const attention = events.filter((e) => eventMatchesRepo(e, repoId) && (e.type === "ci_failure" || e.type === "merge_conflict")).slice(0, 3);
    const busiest = Object.entries(
      recent.reduce<Record<string, number>>((m, e) => {
        m[e.actorId] = (m[e.actorId] ?? 0) + 1;
        return m;
      }, {}),
    ).sort((a, b) => b[1] - a[1])[0];
    return { recent, count, failing, conflicts, waiting, attention, busiest };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, repoId, dataVersion]);

  return (
    <aside className="absolute inset-y-0 right-0 z-40 flex w-[min(360px,100%)] flex-col border-l border-ink-700 bg-ink-900 shadow-2xl shadow-black/50 xl:static xl:z-auto xl:shadow-none" aria-label="Assistant">
      <div className="flex items-center gap-2 border-b border-ink-700 px-3 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/20 text-brand-300">
          <Bot className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-white">Developer assistant</div>
          <div className="text-[11px] text-ink-400">Placeholder · AI arrives in Phase 3</div>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded-md p-1 text-ink-400 hover:bg-ink-700 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="scroll-slim min-h-0 flex-1 space-y-3 overflow-y-auto p-3 text-sm">
        <div className="rounded-xl border border-ink-700 bg-ink-850 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-300">
              <Sparkles className="h-3.5 w-3.5 text-brand-300" /> Last hour digest
            </span>
            <Badge tone="mock">Rule-based</Badge>
          </div>
          <p className="text-[13px] leading-relaxed text-ink-200">
            {digest.recent.length === 0
              ? "Quiet hour — no events in this scope yet."
              : `${digest.recent.length} events: ${digest.count("commit_pushed")} commits, ${digest.count("pr_opened")} PRs opened, ${digest.count("pr_merged")} merged, ${digest.count("issue_created")} new issues.`}
            {digest.busiest ? ` Most active: ${devName(digest.busiest[0]).split(" ")[0]} (${digest.busiest[1]}).` : ""}
          </p>
          <ul className="mt-2 space-y-1 text-[12.5px]">
            <li className={digest.failing.length ? "text-red-300" : "text-emerald-300"}>
              {digest.failing.length ? `CI failing in ${digest.failing.map((f) => repoShort(f.repoId)).join(", ")}` : "All pipelines green"}
            </li>
            <li className={digest.conflicts.length ? "text-red-300" : "text-ink-300"}>
              {digest.conflicts.length ? `${digest.conflicts.length} PR(s) blocked by merge conflicts` : "No merge conflicts"}
            </li>
            <li className="text-ink-300">{digest.waiting.length} PR(s) waiting for review</li>
          </ul>
        </div>

        {digest.attention.length ? (
          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-400">Needs attention</div>
            {digest.attention.map((e) => (
              <button key={e.id} type="button" onClick={() => focusEvent(e)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-ink-700">
                <EventIcon type={e.type} className="h-3.5 w-3.5" />
                <span className="min-w-0 flex-1 truncate text-ink-200">
                  {EVENT_LABELS[e.type]}: {e.title}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        <div className="rounded-xl border border-dashed border-ink-600 p-3 text-[12.5px] text-ink-300">
          <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-ink-200">
            <Lock className="h-3.5 w-3.5" /> Coming in Phase 3
          </div>
          Ask questions about your repositories, get explanations for failed deploys and conflicts, and review suggestions — answered from real GitHub data.
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PHASE3_PROMPTS.map((p) => (
              <span key={p} className="rounded-full border border-ink-600 px-2 py-0.5 text-[11px] text-ink-400">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-ink-700 p-3">
        <div className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 opacity-60">
          <input disabled placeholder="Chat is available in Phase 3" className="min-w-0 flex-1 bg-transparent text-sm text-ink-300 placeholder:text-ink-500 focus:outline-none" aria-label="Assistant message (disabled)" />
          <Send className="h-4 w-4 text-ink-500" />
        </div>
      </div>
    </aside>
  );
}
