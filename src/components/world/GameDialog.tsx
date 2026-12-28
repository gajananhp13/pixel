"use client";

import { useState } from "react";
import { Check, Copy, Coffee, FileText, Heart, Moon, PartyPopper, Rocket, RotateCcw, Siren, Sun } from "lucide-react";
import { BRAND } from "@/game/copy";
import { CAMPAIGN_DAYS, IDEAS, STARTING_CASH, STARTUP_NAME_SUGGESTIONS, STAT_LABELS, formatINR } from "@/game/data/startup";
import { CHALLENGE_BY_ID } from "@/game/data/challenges";
import { DECISION_BY_ID } from "@/game/data/decisions";
import { EMPLOYEES, NPC_BY_ID } from "@/game/data/bots";
import { dayPlan } from "@/game/data/levels";
import { choicesFor, formatClock, formatCost, formatDelta, npcName, personalMood, unaffordable } from "@/game/rules";
import { buildReport } from "@/game/report";
import { answerDecision, chooseEventOption, closeDecisionResult, goToNextDay, restartGame, showReport, startNewGame } from "@/game/runtime";
import { useDecisionResult, useGame } from "@/game/store";
import type { ChallengeCategory, StatKey } from "@/game/types";
import { devFor } from "@/data/workspace";
import { Avatar, cx } from "@/components/ui/primitives";
import { useApp } from "@/store/appStore";

function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#2a2350]/35 p-4 backdrop-blur-[2px]">
      <div className={cx("g-panel animate-pop scroll-slim max-h-full w-full overflow-y-auto p-5", wide ? "max-w-lg" : "max-w-md")} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
}

function Onboarding() {
  const [founder, setFounder] = useState("");
  const [startup, setStartup] = useState("");
  const [ideaId, setIdeaId] = useState(IDEAS[0].id);
  const [placeholder] = useState(() => STARTUP_NAME_SUGGESTIONS[Math.floor(Math.random() * STARTUP_NAME_SUGGESTIONS.length)]);
  return (
    <Shell wide>
      <div className="text-center">
        <Rocket className="mx-auto h-8 w-8 text-amber-700" />
        <h2 className="g-title mt-1 text-2xl">{BRAND.product}</h2>
        <p className="mt-1 text-sm italic text-ink-300">&ldquo;{BRAND.tagline}&rdquo;</p>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          ["Seed round", formatINR(STARTING_CASH)],
          ["Your team", `${EMPLOYEES.length} people`],
          ["Survive", `${CAMPAIGN_DAYS} days`],
        ].map(([k, v]) => (
          <div key={k} className="g-well px-2 py-2">
            <div className="text-[11px] text-ink-400">{k}</div>
            <div className="font-game text-base font-bold text-amber-700">{v}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-sm leading-relaxed text-ink-200">
        You raised a seed round and hired {EMPLOYEES.length} department heads. Walk up to them: anyone with a <b className="text-amber-700">!</b> will stop you with a decision. Salaries go out every night. Keep the company alive.
      </p>
      <p className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs text-ink-300">
        <kbd className="g-key">W</kbd><kbd className="g-key">A</kbd><kbd className="g-key">S</kbd><kbd className="g-key">D</kbd> walk ·<kbd className="g-key">⇧ Shift</kbd> run ·<kbd className="g-key">E</kbd> use things
      </p>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          startNewGame(founder, startup || placeholder, ideaId);
        }}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            value={founder}
            onChange={(e) => setFounder(e.target.value)}
            maxLength={24}
            placeholder="Your name"
            aria-label="Your name"
            autoFocus
            className="g-input"
          />
          <input
            value={startup}
            onChange={(e) => setStartup(e.target.value)}
            maxLength={28}
            placeholder={`Startup name (e.g. ${placeholder})`}
            aria-label="Startup name"
            className="g-input"
          />
        </div>
        <fieldset>
          <legend className="g-title mb-2 text-base">Pick your idea</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {IDEAS.map((i) => (
              <button
                key={i.id}
                type="button"
                onClick={() => setIdeaId(i.id)}
                aria-pressed={ideaId === i.id}
                className={cx("g-btn flex-col items-start gap-0.5 px-3 py-2 text-left", ideaId === i.id ? "g-btn-gold" : "g-btn-stone")}
              >
                <span className="block text-sm font-bold">{i.name}</span>
                <span className="block font-sans text-[11px] font-normal leading-snug opacity-80">{i.pitch}</span>
                <span className="block text-[11px] opacity-90">{i.competition >= 0.7 ? "★★★ hard" : i.competition >= 0.5 ? "★★ medium" : "★ easy"}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="g-btn g-btn-green h-12 w-full text-lg">
          ▶ Start Day 1
        </button>
      </form>
    </Shell>
  );
}

const CATEGORY_LABEL: Record<ChallengeCategory, string> = {
  product: "Product",
  finance: "Finance",
  marketing: "Marketing",
  customers: "Customers",
  investors: "Investors & partners",
  life: "Founder life",
};

function ChallengePrompt({ id }: { id: string }) {
  const game = useGame();
  const c = CHALLENGE_BY_ID[id];
  if (!c) return null;
  const speaker = devFor(c.speakerId);
  return (
    <Shell>
      <div className="flex items-start gap-3">
        {speaker ? <Avatar dev={speaker} size={44} ring /> : <Siren className="mt-1 h-6 w-6 text-amber-700" />}
        <div className="min-w-0">
          <div className="font-game text-xs font-semibold text-amber-700">
            {formatClock(game.minute)} · {CATEGORY_LABEL[c.category]}
            {c.speakerId ? ` · ${npcName(c.speakerId)}` : ""}
          </div>
          <h2 className="g-title text-xl">{c.title}</h2>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-200">{c.description}</p>
      <div className="mt-4 space-y-2.5">
        {choicesFor(c.choices, game).map((ch) => {
          const blocked = unaffordable(ch.cost, game);
          return (
            <button
              key={ch.id}
              type="button"
              disabled={!!blocked}
              onClick={() => chooseEventOption(ch.id)}
              className="g-btn g-btn-blue w-full flex-col items-start gap-0 px-3 py-2 text-left"
            >
              <span className="block text-sm font-bold">{ch.label}</span>
              {ch.hint || ch.cost || blocked ? (
                <span className="block font-sans text-[11px] font-normal opacity-85">
                  {[ch.cost ? `Costs ${formatCost(ch.cost)}` : "", ch.hint ?? "", blocked ?? ""].filter(Boolean).join(" · ")}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

function MoodHeart({ mood }: { mood: number }) {
  const tone = mood >= 70 ? "text-emerald-600" : mood >= 40 ? "text-amber-600" : "text-red-600";
  return (
    <span className={cx("inline-flex items-center gap-0.5 font-game text-xs font-bold", tone)} title="Their mood">
      <Heart className="h-3.5 w-3.5 fill-current" />
      {mood}
    </span>
  );
}

/** A department head stopped you with a question. */
function DecisionPrompt({ id }: { id: string }) {
  const game = useGame();
  const d = DECISION_BY_ID[id];
  if (!d) return null;
  const who = devFor(d.employeeId);
  const npc = NPC_BY_ID[d.employeeId];
  return (
    <Shell>
      <div className="flex items-start gap-3">
        {who ? <Avatar dev={who} size={48} ring /> : null}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 font-game text-xs font-semibold text-brand-600">
            <span className="truncate">
              {npcName(d.employeeId)} · {npc?.department ?? "Team"} · {formatClock(game.minute)}
            </span>
            <MoodHeart mood={personalMood(game, d.employeeId)} />
          </div>
          <h2 className="g-title text-xl">{d.title}</h2>
        </div>
      </div>
      <div className="g-well mt-3 px-3 py-2.5 text-sm leading-relaxed text-ink-100">&ldquo;{d.question}&rdquo;</div>
      <div className="mt-3 font-game text-xs font-semibold text-ink-400">Your call, founder:</div>
      <div className="mt-1.5 space-y-2">
        {choicesFor(d.choices, game).map((ch) => {
          const blocked = unaffordable(ch.cost, game);
          const later = !!ch.outcome.defer;
          return (
            <button
              key={ch.id}
              type="button"
              disabled={!!blocked}
              onClick={() => answerDecision(ch.id)}
              className={cx("g-btn w-full flex-col items-start gap-0 px-3 py-2 text-left", later ? "g-btn-stone" : "g-btn-blue")}
            >
              <span className="block text-sm font-bold">{ch.label}</span>
              {ch.hint || ch.cost || blocked ? (
                <span className="block font-sans text-[11px] font-normal opacity-85">
                  {[ch.cost ? `Costs ${formatCost(ch.cost)}` : "", ch.hint ?? "", blocked ?? ""].filter(Boolean).join(" · ")}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

/** What your answer did, before you walk on. */
function DecisionResultCard() {
  const { result, employeeId, reaction } = useDecisionResult();
  if (!result || !employeeId) return null;
  const who = devFor(employeeId);
  const deltas = Object.entries(result.deltas).filter(([, v]) => v);
  return (
    <Shell>
      <div className="flex items-center gap-3">
        {who ? <Avatar dev={who} size={40} ring /> : null}
        <div className="min-w-0">
          <div className="font-game text-xs font-semibold text-brand-600">{npcName(employeeId)}</div>
          <p className="text-base font-semibold text-ink-100">&ldquo;{reaction}&rdquo;</p>
        </div>
      </div>
      {result.text ? <p className="mt-3 text-sm leading-relaxed text-ink-200">{result.text}</p> : null}
      {deltas.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {deltas.map(([k, v]) => (
            <span key={k} className={cx("g-chip", (v as number) > 0 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800")}>
              {formatDelta(k as StatKey, v as number)}
            </span>
          ))}
        </div>
      ) : null}
      {result.completed.length ? <p className="mt-2 font-game text-sm font-bold text-emerald-700">✓ {result.completed.join(" · ")}</p> : null}
      <button type="button" autoFocus onClick={closeDecisionResult} className="g-btn g-btn-green mt-4 w-full py-2">
        Back to work
      </button>
    </Shell>
  );
}

const SUMMARY_STATS: StatKey[] = ["cash", "users", "customers", "revenue", "quality", "reputation", "morale", "energy"];

function DaySummaryView() {
  const g = useGame();
  const s = g.summary;
  if (!s) return null;
  const ending = s.ending;
  const bad = ending && ending.kind !== "campaign";
  return (
    <Shell wide>
      <div className="flex items-center gap-2 text-ink-100">
        {ending?.kind === "campaign" ? <PartyPopper className="h-5 w-5 text-amber-700" /> : bad ? <Siren className="h-5 w-5 text-red-600" /> : <Moon className="h-5 w-5 text-brand-600" />}
        <h2 className="g-title text-2xl">{bad ? "Game over" : ending ? "Campaign complete" : `Day ${s.day} done!`}</h2>
        <span className="ml-auto text-xs text-ink-400">Closed {formatClock(g.minute)}</span>
      </div>
      <p className="text-sm text-ink-400">{dayPlan(s.day).title}</p>

      {ending ? <p className={cx("mt-3 rounded-xl border p-3 text-sm", bad ? "border-red-500/40 bg-red-500/10 text-red-700" : "border-amber-400/40 bg-amber-400/10 text-amber-700")}>{ending.text}</p> : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <section className="g-well p-3">
          <h3 className="font-game text-sm font-bold text-ink-200">Today</h3>
          <ul className="mt-1 space-y-0.5 text-xs">
            {SUMMARY_STATS.map((k) => {
              const d = s.statChanges[k] ?? 0;
              return (
                <li key={k} className="flex justify-between gap-2">
                  <span className="text-ink-300">{STAT_LABELS[k]}</span>
                  <span className={cx("font-game font-bold", d > 0 ? "text-emerald-600" : d < 0 ? "text-red-600" : "text-ink-500")}>
                    {d ? formatDelta(k, d).replace(`${STAT_LABELS[k]} `, "") : "—"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="g-well p-3">
          <h3 className="font-game text-sm font-bold text-ink-200">Overnight</h3>
          <ul className="mt-1 space-y-1 text-xs text-ink-200">
            {s.overnight.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>
      </div>

      {s.completedMissions.length || s.keyDecisions.length ? (
        <section className="g-well mt-3 p-3 text-xs">
          {s.completedMissions.length ? (
            <ul className="mb-2 space-y-0.5">
              {s.completedMissions.map((m) => (
                <li key={m} className="font-game text-sm font-bold text-amber-700">
                  ★ {m} cleared
                </li>
              ))}
            </ul>
          ) : null}
          {s.keyDecisions.length ? (
            <>
              <h3 className="font-game text-sm font-bold text-ink-200">Key decisions</h3>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-ink-200">
                {s.keyDecisions.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}

      {!ending ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-ink-300">
          <Sun className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          {s.nextDayPrompt} You&apos;ll wake up with {g.todayFlags.includes("rest") ? "extra" : g.todayFlags.includes("late") ? "less" : "some"} energy back.
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {ending ? (
          <button type="button" onClick={showReport} className="g-btn g-btn-gold h-12 w-full text-base">
            <FileText className="h-4 w-4" /> See your founder report
          </button>
        ) : (
          <button type="button" onClick={goToNextDay} className="g-btn g-btn-green h-12 w-full text-base">
            <Coffee className="h-4 w-4" /> Start Day {s.day + 1}
          </button>
        )}
      </div>
    </Shell>
  );
}

function ReportView() {
  const g = useGame();
  const r = buildReport(g);
  const [copied, setCopied] = useState(false);
  const stats: [string, string][] = [
    ["Days survived", `${r.daysSurvived}`],
    ["Final cash", formatINR(r.finalCash)],
    ["Users", r.users.toLocaleString("en-IN")],
    ["Paying customers", `${r.customers}`],
    ["Revenue", formatINR(r.revenue)],
    ["Money burned", formatINR(r.burned)],
    ["Stage reached", r.stage],
    ["Investors", r.investors ? `1 (${r.equitySold}% sold)` : "None"],
  ];
  return (
    <Shell wide>
      <div className="g-well bg-gradient-to-br from-brand-500/25 via-ink-900 to-cyan-500/10 p-4">
        <div className="font-game text-sm font-bold text-amber-700">★ Founder Wrapped ★</div>
        <h2 className="g-title mt-1 text-2xl">{r.startupName}</h2>
        <p className="text-xs text-ink-400">{r.ideaName} · {r.levelsCleared} of 7 levels cleared</p>
        <div className="mt-3 rounded-xl bg-ink-950/50 p-3">
          <div className="text-[11px] uppercase tracking-wider text-ink-400">Founder type</div>
          <div className="font-game text-xl font-bold text-amber-700">{r.personality.label}</div>
          <p className="text-xs text-ink-300">{r.personality.text}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-lg bg-ink-950/40 px-2.5 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-ink-400">{k}</div>
              <div className="font-game text-base font-bold text-ink-100">{v}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-xl border border-ink-600 bg-ink-900/70 p-3">
          <div className="text-[11px] uppercase tracking-wider text-ink-400">Outcome</div>
          <div className="font-game text-lg font-bold text-ink-100">{r.outcome.label}</div>
          <p className="text-xs text-ink-300">{r.outcome.text}</p>
        </div>
      </div>

      {r.decisions.length ? (
        <section className="mt-3 text-xs">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Major decisions</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-ink-200">
            {r.decisions.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(r.shareText).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          }}
          className="g-btn g-btn-stone h-11 px-4 text-sm"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy share text"}
        </button>
        <button type="button" onClick={restartGame} className="g-btn g-btn-green h-11 px-4 text-sm">
          <RotateCcw className="h-4 w-4" /> New campaign
        </button>
      </div>
    </Shell>
  );
}

/** Game overlays on top of the world: starting, challenges, the end-of-day report and the founder report. */
export function GameDialog() {
  const phase = useGame((g) => g.phase);
  const pending = useGame((g) => g.pendingEvent);
  const decision = useGame((g) => g.pendingDecision);
  const result = useDecisionResult((r) => r.result);
  const ready = useApp((s) => s.worldReady);
  if (!ready) return null;
  if (phase === "onboarding") return <Onboarding />;
  if (phase === "summary") return <DaySummaryView />;
  if (phase === "report") return <ReportView />;
  if (result) return <DecisionResultCard />;
  if (decision) return <DecisionPrompt id={decision} />;
  if (pending) return <ChallengePrompt id={pending} />;
  return null;
}
