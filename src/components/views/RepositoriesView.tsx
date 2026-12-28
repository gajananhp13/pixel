"use client";

import { CheckCircle2, Circle, Lock, Rocket } from "lucide-react";
import { LEVELS } from "@/game/data/levels";
import { IDEA_BY_ID, burnBreakdown, formatINR, formatRunway } from "@/game/data/startup";
import { burnOf, hostingLive, mrrOf, objectiveDone, runwayOf, stageOf } from "@/game/rules";
import { useGame } from "@/game/store";
import { useApp } from "@/store/appStore";
import { cx } from "@/components/ui/primitives";
import { ViewHeader } from "./ViewHeader";

/** Startup page: levels, the money picture and day-by-day history. */
export function RepositoriesView() {
  const g = useGame();
  const setView = useApp((s) => s.setView);
  if (!g.startup) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <ViewHeader title="Startup" subtitle="No startup yet." icon={<Rocket className="h-5 w-5" />} />
        <button type="button" onClick={() => setView("world")} className="g-btn g-btn-green h-11 px-5 text-base">
          Go to the office to start
        </button>
      </div>
    );
  }
  const idea = IDEA_BY_ID[g.startup.ideaId];
  const burn = burnOf(g);
  const revenue = mrrOf(g);
  const lines = burnBreakdown(g.stats, g.startup, hostingLive(g));
  const audience = idea?.audiences.find((a) => a.id === g.startup!.audienceId);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <ViewHeader title={g.startup.name} subtitle={`${idea?.name}: ${idea?.pitch} · Stage: ${stageOf(g)}`} icon={<Rocket className="h-5 w-5" />} />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="g-panel p-4">
          <h2 className="text-sm font-semibold text-ink-100">Levels</h2>
          <ol className="mt-3 space-y-2">
            {LEVELS.map((l) => {
              const status = g.missions[l.missionId];
              return (
                <li key={l.missionId} className={cx("rounded-lg border p-3", status === "active" ? "border-brand-500/50 bg-brand-500/10" : status === "completed" ? "border-emerald-500/30 bg-emerald-500/5" : "border-ink-700 bg-ink-900/40")}>
                  <div className="flex items-center gap-2 text-sm">
                    {status === "completed" ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : status === "active" ? <Circle className="h-4 w-4 text-brand-600" /> : <Lock className="h-4 w-4 text-ink-500" />}
                    <span className={cx("font-semibold", status ? "text-ink-100" : "text-ink-400")}>{l.title}</span>
                    <span className="ml-auto text-[11px] text-ink-500">unlocks {l.unlocksStage}</span>
                  </div>
                  {status === "active" ? (
                    <ul className="mt-2 space-y-1 pl-6 text-xs">
                      {l.objectives.map((o) => (
                        <li key={o.id} className={cx(objectiveDone(g, o) ? "text-ink-500 line-through" : "text-ink-200")}>
                          {o.label}
                        </li>
                      ))}
                    </ul>
                  ) : status ? null : (
                    <p className="mt-1 pl-6 text-xs text-ink-500">{l.objective}</p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <div className="space-y-4">
          <section className="g-panel p-4 text-sm">
            <h2 className="font-semibold text-ink-100">Money</h2>
            <dl className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between"><dt className="text-ink-400">Cash</dt><dd className="font-semibold text-ink-100">{formatINR(g.stats.cash)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">Monthly revenue</dt><dd className="text-emerald-600">{formatINR(revenue)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">Monthly burn</dt><dd className="text-red-600">{formatINR(burn)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">Runway</dt><dd className="text-ink-100">{formatRunway(runwayOf(g))}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">Spent so far</dt><dd className="text-ink-200">{formatINR(g.totalSpent)}</dd></div>
            </dl>
            <h3 className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Monthly burn breakdown</h3>
            <ul className="mt-1 space-y-0.5 text-xs">
              {lines.map((l) => (
                <li key={l.label} className="flex justify-between">
                  <span className="text-ink-300">{l.label}</span>
                  <span className={l.amount < 0 ? "text-emerald-600" : "text-ink-200"}>{l.amount < 0 ? `−${formatINR(-l.amount)}` : formatINR(l.amount)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-ink-500">Runway = cash ÷ ((monthly burn − monthly revenue) ÷ 30).</p>
          </section>

          <section className="g-panel p-4 text-xs">
            <h2 className="text-sm font-semibold text-ink-100">Product</h2>
            <dl className="mt-2 space-y-1">
              <div className="flex justify-between"><dt className="text-ink-400">Target audience</dt><dd className="text-ink-100">{audience?.label ?? "Not chosen"}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">Price</dt><dd className="text-ink-100">{g.startup.price ? `${formatINR(g.startup.price)}/month` : "Not set"}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">MVP</dt><dd className="text-ink-100">{g.progress.mvp ?? 0}%</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">Hosting</dt><dd className="text-ink-100">{hostingLive(g) ? "Live" : "Not set up"}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">Launched</dt><dd className="text-ink-100">{g.startup.launchedOnDay ? `Day ${g.startup.launchedOnDay}` : "Not yet"}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-400">Equity sold</dt><dd className="text-ink-100">{g.startup.equitySold}%</dd></div>
            </dl>
          </section>
        </div>
      </div>

      <section className="mt-4 g-panel p-4">
        <h2 className="text-sm font-semibold text-ink-100">Day by day</h2>
        {g.history.length === 0 ? <p className="mt-2 text-xs text-ink-400">Finish your first day to see history here.</p> : null}
        {g.history.length ? (
          <div className="scroll-slim mt-2 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="text-ink-400">
                <tr>
                  {["Day", "Cash", "Users", "Customers", "Revenue", "Quality", "Reputation", "Energy"].map((h) => (
                    <th key={h} className="py-1 pr-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-ink-200">
                {[...g.history].reverse().map((h) => (
                  <tr key={h.day} className="border-t border-ink-700/60">
                    <td className="py-1 pr-3">{h.day}</td>
                    <td className="py-1 pr-3">{formatINR(h.cash)}</td>
                    <td className="py-1 pr-3">{h.users}</td>
                    <td className="py-1 pr-3">{h.customers}</td>
                    <td className="py-1 pr-3">{formatINR(h.revenue)}</td>
                    <td className="py-1 pr-3">{h.quality}</td>
                    <td className="py-1 pr-3">{h.reputation}</td>
                    <td className="py-1 pr-3">{h.energy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
