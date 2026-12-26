"use client";

import { useState } from "react";
import { Briefcase, Coffee, Moon, PartyPopper, RotateCcw, Siren, Sun } from "lucide-react";
import { BRAND } from "@/game/copy";
import { COMPANY, STAT_LABELS } from "@/game/data/company";
import { EVENT_BY_ID } from "@/game/data/events";
import { dayPlan } from "@/game/data/missions";
import { choicesFor, formatClock, npcName } from "@/game/rules";
import { chooseEventOption, goToNextDay, restartGame, startNewGame } from "@/game/runtime";
import { useGame } from "@/game/store";
import type { StatKey } from "@/game/types";
import { devFor } from "@/data/workspace";
import { Avatar, cx } from "@/components/ui/primitives";
import { useApp } from "@/store/appStore";

function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink-950/60 p-4 backdrop-blur-[2px]">
      <div className={cx("scroll-slim max-h-full w-full overflow-y-auto rounded-2xl border border-ink-600 bg-ink-900 p-5 shadow-2xl shadow-black/60", wide ? "max-w-lg" : "max-w-md")} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
}

function Onboarding() {
  const [name, setName] = useState("");
  return (
    <Shell wide>
      <div className="flex items-center gap-2 text-white">
        <Briefcase className="h-5 w-5 text-brand-300" />
        <h2 className="text-lg font-semibold">Welcome to {BRAND.company}</h2>
      </div>
      <p className="mt-1 text-sm italic text-ink-400">&ldquo;{COMPANY.tagline}&rdquo;</p>
      <div className="mt-4 space-y-2 rounded-xl border border-ink-700 bg-ink-850 p-3 text-sm text-ink-200">
        <p>
          Congratulations! You are our new <span className="font-semibold text-white">Junior Developer</span> at <span className="font-semibold text-white">₹18,000/month</span> (CTC, including chai).
        </p>
        <p className="text-ink-300">Explore the office, talk to colleagues, finish your tasks and keep your energy, mental health and Lala Sir&apos;s mood above zero. Survive five days.</p>
        <ul className="list-disc space-y-0.5 pl-5 text-xs text-ink-400">
          <li>Click a colleague or an object (desk, chai counter, noticeboard…) to see what you can do.</li>
          <li>Every action takes time and changes your stats.</li>
          <li>Punch out at the main door (the lockers, bottom of the Work Floor) to end the day.</li>
        </ul>
      </div>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          startNewGame(name);
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={24}
          placeholder="Your name"
          aria-label="Your name"
          autoFocus
          className="h-10 min-w-0 flex-1 rounded-lg border border-ink-600 bg-ink-850 px-3 text-sm text-ink-100 placeholder:text-ink-500 focus:border-brand-500 focus:outline-none"
        />
        <button type="submit" className="h-10 shrink-0 rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-400">
          Join on Day 1
        </button>
      </form>
    </Shell>
  );
}

function EventPrompt({ id }: { id: string }) {
  const game = useGame();
  const e = EVENT_BY_ID[id];
  if (!e) return null;
  const speaker = devFor(e.speakerId);
  return (
    <Shell>
      <div className="flex items-start gap-3">
        {speaker ? <Avatar dev={speaker} size={44} ring /> : <Siren className="mt-1 h-6 w-6 text-amber-300" />}
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            {formatClock(game.minute)} · {e.speakerId ? npcName(e.speakerId) : "Office situation"}
          </div>
          <h2 className="text-base font-semibold text-white">{e.title}</h2>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-200">{e.scenario}</p>
      <div className="mt-4 space-y-1.5">
        {choicesFor(e.choices, game).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => chooseEventOption(c.id)}
            className="block w-full rounded-lg border border-brand-500/30 bg-brand-500/10 px-3 py-2 text-left text-sm font-medium text-brand-100 hover:bg-brand-500/25"
          >
            {c.label}
          </button>
        ))}
      </div>
    </Shell>
  );
}

function DaySummaryView() {
  const g = useGame();
  const s = g.summary;
  if (!s) return null;
  const over = s.ending && s.ending.kind !== "survived";
  return (
    <Shell wide>
      <div className="flex items-center gap-2 text-white">
        {s.ending?.kind === "survived" ? <PartyPopper className="h-5 w-5 text-amber-300" /> : over ? <Siren className="h-5 w-5 text-red-300" /> : <Moon className="h-5 w-5 text-brand-300" />}
        <h2 className="text-lg font-semibold">{over ? "Game over" : `Day ${s.day} report`}</h2>
        <span className="ml-auto text-xs text-ink-400">Punched out {formatClock(g.minute)}</span>
      </div>
      <p className="text-sm text-ink-400">{dayPlan(s.day).title}</p>

      {s.ending ? <p className={cx("mt-3 rounded-xl border p-3 text-sm", over ? "border-red-500/40 bg-red-500/10 text-red-100" : "border-amber-400/40 bg-amber-400/10 text-amber-100")}>{s.ending.text}</p> : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <section className="rounded-xl border border-ink-700 bg-ink-850 p-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Missions</h3>
          {s.completedMissions.length === 0 && s.failedMissions.length === 0 ? <p className="mt-1 text-xs text-ink-400">Nothing finished. Nothing failed. Very corporate.</p> : null}
          <ul className="mt-1 space-y-0.5 text-xs">
            {s.completedMissions.map((m) => (
              <li key={m} className="text-emerald-300">✓ {m}</li>
            ))}
            {s.failedMissions.map((m) => (
              <li key={m} className="text-red-300">✕ {m}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-ink-700 bg-ink-850 p-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Stats today</h3>
          <ul className="mt-1 space-y-0.5 text-xs">
            {(Object.keys(STAT_LABELS) as StatKey[]).map((k) => {
              const d = s.statChanges[k] ?? 0;
              return (
                <li key={k} className="flex justify-between gap-2">
                  <span className="text-ink-300">{STAT_LABELS[k]}</span>
                  <span className={cx("font-semibold", d > 0 ? "text-emerald-300" : d < 0 ? "text-red-300" : "text-ink-400")}>
                    {d > 0 ? "+" : ""}
                    {d} <span className="font-normal text-ink-500">→ {g.player?.stats[k]}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="mt-3 rounded-xl border border-ink-700 bg-ink-850 p-3 text-xs">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Salary</h3>
        <p className="mt-1 text-ink-200">{s.salaryStatus}</p>
        {s.keyDecisions.length ? (
          <>
            <h3 className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Key decisions</h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-ink-200">
              {s.keyDecisions.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      {!over ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-ink-300">
          <Sun className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          {s.nextDayPrompt}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {over || s.ending?.kind === "survived" ? (
          <button type="button" onClick={restartGame} className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-3 py-2 text-sm text-ink-100 hover:bg-ink-600">
            <RotateCcw className="h-4 w-4" /> Start a new career
          </button>
        ) : null}
        {!over ? (
          <button type="button" onClick={goToNextDay} className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400">
            <Coffee className="h-4 w-4" /> {s.ending?.kind === "survived" ? `Keep going: Day ${s.day + 1}` : `Start Day ${s.day + 1}`}
          </button>
        ) : null}
      </div>
    </Shell>
  );
}

/** Game overlays on top of the world: joining, workplace events and the end-of-day report. */
export function GameDialog() {
  const phase = useGame((g) => g.phase);
  const pending = useGame((g) => g.pendingEvent);
  const ready = useApp((s) => s.worldReady);
  if (!ready) return null;
  if (phase === "onboarding") return <Onboarding />;
  if (phase === "summary") return <DaySummaryView />;
  if (pending) return <EventPrompt id={pending} />;
  return null;
}
