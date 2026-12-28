"use client";

import { BatteryMedium, CheckCircle2, Circle, Gem, Heart, ShieldCheck, Smile } from "lucide-react";
import { IDEA_BY_ID, formatCount, formatINR, formatINRShort, formatRunway } from "@/game/data/startup";
import { LEVELS } from "@/game/data/levels";
import { BRAND } from "@/game/copy";
import { burnOf, currentLevel, employeesWithQuestions, formatClock, isOnTeam, mrrOf, objectiveDone, payrollOf, personalMood, runwayOf, stageOf } from "@/game/rules";
import { EMPLOYEES } from "@/game/data/bots";
import { focusEmployee } from "@/game/runtime";
import { devFor } from "@/data/workspace";
import { Avatar } from "@/components/ui/primitives";
import { useGame } from "@/game/store";
import { cx } from "@/components/ui/primitives";

function barColor(v: number) {
  if (v < 25) return "#ef4f5a";
  if (v < 50) return "#f5b623";
  return "#34c46a";
}

function Bar({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div>
      <div className="font-game flex items-center justify-between text-sm font-semibold text-ink-100">
        <span className="flex items-center gap-1.5">
          {icon}
          {label}
        </span>
        <span>{value}</span>
      </div>
      <div className="g-meter mt-1">
        <span style={{ width: `${value}%`, backgroundColor: barColor(value) }} />
      </div>
    </div>
  );
}

function Tile({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "warn" | "bad" | "good" }) {
  return (
    <div className="g-well px-2.5 py-2">
      <div className="text-[11px] text-ink-400">{label}</div>
      <div className={cx("font-game text-base font-bold", tone === "bad" ? "text-red-600" : tone === "warn" ? "text-amber-700" : tone === "good" ? "text-emerald-600" : "text-ink-100")}>{value}</div>
      {sub ? <div className="truncate text-[10px] text-ink-500">{sub}</div> : null}
    </div>
  );
}

/** Startup health: money, traction, product, founder energy and the current level's tasks. */
export function FounderPanel() {
  const g = useGame();
  if (!g.startup) {
    return (
      <div className="p-4 text-sm text-ink-300">
        <div className="font-semibold text-ink-100">{BRAND.product}</div>
        <p className="mt-1 text-xs text-ink-400">{BRAND.tagline}</p>
        <p className="mt-3 text-xs text-ink-400">Start a campaign to see your startup&apos;s numbers here.</p>
      </div>
    );
  }
  const s = g.stats;
  const burn = burnOf(g);
  const revenue = mrrOf(g);
  const runway = runwayOf(g);
  const level = currentLevel(g);
  const mission = LEVELS.find((l) => g.missions[l.missionId] === "active");
  const asking = new Set(employeesWithQuestions(g));
  const onTeam = EMPLOYEES.filter((e) => isOnTeam(g, e.npcId)).length;
  const today = g.log.filter((l) => l.day === g.day).slice(0, 4);

  return (
    <div className="scroll-slim flex-1 overflow-y-auto p-4">
      <div className="flex items-start justify-between gap-2 pr-9 lg:pr-0">
        <div className="min-w-0">
          <div className="g-title truncate text-lg">Stats</div>
          <div className="truncate text-[11px] text-ink-400">{IDEA_BY_ID[g.startup.ideaId]?.name}</div>
        </div>
        <div className="font-game shrink-0 text-right text-sm font-bold text-sky-700">
          Day {g.day}/30
          <div className="text-xs font-medium text-ink-300">{g.phase === "playing" ? formatClock(g.minute) : "night"}</div>
        </div>
      </div>

      <div className="font-game mt-3 flex items-center gap-2 rounded-xl border-2 border-[#2a2350] bg-brand-500 px-3 py-1.5 text-sm text-white shadow-[inset_0_-3px_0_#4c2a9e]">
        <span className="font-bold">{level > LEVELS.length ? "★ All levels" : `★ Level ${level}`}</span>
        <span className="ml-auto truncate text-xs opacity-90">{stageOf(g)}</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <Tile label="Cash" value={formatINR(s.cash)} tone={s.cash < 100000 ? "bad" : s.cash < 300000 ? "warn" : undefined} />
        <Tile label="Runway" value={formatRunway(runway)} tone={runway < 20 ? "bad" : runway < 45 ? "warn" : Number.isFinite(runway) ? undefined : "good"} />
        <Tile label="Burn / month" value={formatINRShort(burn)} />
        <Tile label="Revenue / month" value={formatINRShort(revenue)} tone={revenue > 0 ? "good" : undefined} />
        <Tile label="Users" value={formatCount(s.users)} sub={s.waitlist ? `+${s.waitlist} waitlist` : g.flags.includes("launched") ? "live" : "not launched"} />
        <Tile label="Customers" value={formatCount(s.customers)} />
        <Tile label="Payroll / month" value={formatINRShort(payrollOf(g))} sub={`${onTeam} people`} />
        <Tile label="Decisions" value={String(Object.keys(g.answered).length)} sub={asking.size ? `${asking.size} waiting` : "none waiting"} tone={asking.size ? "warn" : undefined} />
      </div>

      <div className="mt-4 space-y-3">
        <Bar label="Team morale" value={s.morale} icon={<Smile className="h-3.5 w-3.5" />} />
        <Bar label="Energy" value={s.energy} icon={<BatteryMedium className="h-3.5 w-3.5" />} />
        <Bar label="Quality" value={s.quality} icon={<Gem className="h-3.5 w-3.5" />} />
        <Bar label="Reputation" value={s.reputation} icon={<ShieldCheck className="h-3.5 w-3.5" />} />
      </div>

      <div className="g-title mt-5 text-base">Team</div>
      <ul className="mt-1.5 grid grid-cols-1 gap-1">
        {EMPLOYEES.map((e) => {
          const dev = devFor(e.npcId);
          const gone = !isOnTeam(g, e.npcId);
          const mood = personalMood(g, e.npcId);
          return (
            <li key={e.npcId}>
              <button
                type="button"
                disabled={gone}
                onClick={() => focusEmployee(e.npcId)}
                className={cx("g-well flex w-full items-center gap-2 px-2 py-1 text-left text-[12.5px] hover:bg-ink-850", gone && "opacity-45")}
                title={gone ? "Quit" : asking.has(e.npcId) ? "Has a question for you" : "Show in the office"}
              >
                {dev ? <Avatar dev={dev} size={20} /> : null}
                <span className="min-w-0 flex-1 truncate">
                  <span className={cx("font-semibold", gone ? "text-ink-500 line-through" : "text-ink-100")}>{e.name}</span>
                  <span className="text-ink-400"> · {e.department}</span>
                </span>
                {asking.has(e.npcId) ? <span className="g-chip bg-amber-300 px-1.5 text-[11px] font-black text-[#2a2350]">!</span> : null}
                {gone ? <span className="text-[11px] text-red-600">quit</span> : (
                  <span className={cx("flex items-center gap-0.5 font-game text-[11px] font-bold", mood >= 70 ? "text-emerald-600" : mood >= 40 ? "text-amber-600" : "text-red-600")}>
                    <Heart className="h-3 w-3 fill-current" />
                    {mood}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="g-title mt-5 text-base">{mission ? "Quest" : "Every level cleared"}</div>
      {mission ? <div className="font-game text-sm font-semibold text-amber-700">{mission.title}</div> : null}
      {mission ? null : <p className="mt-0.5 text-[11px] text-ink-500">Revenue is real. Keep the team happy and the cash positive until Day 30.</p>}
      <ul className="mt-2 space-y-1.5">
        {mission?.objectives.map((o) => {
          const done = objectiveDone(g, o);
          const prog = o.progress ? ` (${Math.min(o.progress.target, g.progress[o.progress.key] ?? 0)}/${o.progress.target === 100 ? "100%" : o.progress.target})` : "";
          return (
            <li key={o.id} className="g-well flex items-start gap-2 px-2 py-1.5 text-[13px]">
              {done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" />}
              <span className={cx(done ? "text-ink-500 line-through" : "text-ink-100")}>
                {o.label}
                {!done && prog ? <span className="text-ink-400">{prog}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>

      {today.length ? (
        <>
          <div className="g-title mt-5 text-base">Today</div>
          <ul className="mt-1.5 space-y-1">
            {today.map((l) => (
              <li key={l.id} className={cx("line-clamp-2 text-[11.5px] leading-snug", l.tone === "success" ? "text-emerald-600" : l.tone === "warning" ? "text-amber-700" : l.tone === "error" ? "text-red-600" : "text-ink-400")}>
                <span className="text-ink-500">{formatClock(l.minute)}</span> {l.text}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
