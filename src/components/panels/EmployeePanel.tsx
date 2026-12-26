"use client";

import { BatteryMedium, Brain, CheckCircle2, Circle, Crown, IndianRupee, TrendingUp } from "lucide-react";
import { STAT_LABELS } from "@/game/data/company";
import { MISSION_BY_ID, dayPlan } from "@/game/data/missions";
import { formatClock, objectiveDone } from "@/game/rules";
import { useGame } from "@/game/store";
import type { StatKey } from "@/game/types";
import { cx } from "@/components/ui/primitives";

const STAT_ICONS: Record<StatKey, React.ReactNode> = {
  energy: <BatteryMedium className="h-3.5 w-3.5" />,
  mentalHealth: <Brain className="h-3.5 w-3.5" />,
  productivity: <TrendingUp className="h-3.5 w-3.5" />,
  bossReputation: <Crown className="h-3.5 w-3.5" />,
  salarySatisfaction: <IndianRupee className="h-3.5 w-3.5" />,
};

function barColor(v: number) {
  if (v < 25) return "bg-red-400";
  if (v < 50) return "bg-amber-400";
  return "bg-emerald-400";
}

/** Employee survival stats, today's missions and what happened today (the old repository summary slot). */
export function EmployeePanel() {
  const g = useGame();
  if (!g.player) {
    return (
      <div className="border-b border-ink-700 p-3 text-sm text-ink-300">
        <div className="font-semibold text-white">Lala Technologies Pvt. Ltd.</div>
        <p className="mt-1 text-xs text-ink-400">&ldquo;We are a family, but deadlines are non-negotiable.&rdquo; Join the company to start your first day.</p>
      </div>
    );
  }
  const plan = dayPlan(g.day);
  const missions = Object.entries(g.missions)
    .filter(([id, st]) => st === "active" || (st !== "locked" && g.missionDay[id] === g.day))
    .map(([id, st]) => ({ m: MISSION_BY_ID[id], st }))
    .filter((x) => x.m)
    .sort((a, b) => Number(!!a.m.optional) - Number(!!b.m.optional));
  const stats = g.player.stats;
  void plan;
  // one flat checklist: every objective of today's missions
  const todo = missions.flatMap(({ m, st }) =>
    m.objectives.map((o) => ({ id: `${m.missionId}:${o.id}`, label: o.label, done: st === "completed" || objectiveDone(g, o), optional: !!m.optional })),
  );

  return (
    <div className="scroll-slim flex-1 overflow-y-auto p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-white">{g.player.name}</div>
        <div className="text-xs text-ink-400">
          Day {g.day} · {g.phase === "summary" ? "day over" : formatClock(g.minute)}
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        {(Object.keys(STAT_LABELS) as StatKey[]).map((k) => (
          <div key={k}>
            <div className="flex items-center justify-between text-xs text-ink-300">
              <span className="flex items-center gap-1.5">
                {STAT_ICONS[k]}
                {STAT_LABELS[k]}
              </span>
              <span className="text-ink-100">{stats[k]}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-700">
              <div className={cx("h-full transition-[width] duration-500", barColor(stats[k]))} style={{ width: `${stats[k]}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 text-xs font-semibold text-ink-300">To do today</div>
      <ul className="mt-2 space-y-1.5">
        {todo.length === 0 ? <li className="text-xs text-ink-400">All done. Head to the main door to punch out.</li> : null}
        {todo.map((t) => (
          <li key={t.id} className="flex items-start gap-2 text-[13px]">
            {t.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" />}
            <span className={cx(t.done ? "text-ink-500 line-through" : "text-ink-100")}>
              {t.label}
              {t.optional ? <span className="ml-1 text-[11px] text-ink-500">(optional)</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
