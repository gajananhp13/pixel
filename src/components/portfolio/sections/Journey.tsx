"use client";

import { useState } from "react";
import { Award, Medal, Trophy, Code2 } from "lucide-react";
import { ACHIEVEMENTS, BOARD_COLUMNS, BOARD_TASKS, EXPERIENCE, PROJECTS, SERVER_NODES, WORKFLOW, type Achievement } from "@/portfolio/content";
import { cx, GameButton } from "@/components/ui/primitives";
import { LinkButton, SectionTitle, Tag } from "../common";

// ---------------------------------------------------------------------------
// Meeting room: experience records
// ---------------------------------------------------------------------------

export function ExperienceSection() {
  return (
    <ol className="relative space-y-4 border-l-4 border-dashed border-ink-600 pl-5">
      {EXPERIENCE.map((e) => (
        <li key={e.id} className="relative">
          <span className={cx("absolute -left-[31px] top-2 h-4 w-4 rounded-sm border-2 border-[#2a2350]", e.current ? "animate-pulse bg-emerald-400" : "bg-ink-500")} />
          <article className="g-well p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                {e.logo ? (
                  <span className="flex h-12 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-[#2a2350] bg-white px-1.5 shadow-[0_2px_0_#2a2350]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.logo.src} alt={`${e.company} logo`} className="h-full w-full object-contain" />
                  </span>
                ) : null}
                <div>
                <h3 className="g-title text-lg leading-tight">{e.company}</h3>
                <div className="font-game text-sm font-semibold text-brand-700">{e.role}</div>
                </div>
              </div>
              <span className="font-game rounded-md border-2 border-[#2a2350] bg-ink-900 px-2 py-0.5 text-xs font-bold text-ink-100">{e.period}</span>
            </div>
            <p className="mt-1 text-sm text-ink-300">{e.summary}</p>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {e.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-sm text-ink-200">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-sm bg-brand-500" />
                  {pt}
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {e.stack.map((s) => (
                <Tag key={s}>{s}</Tag>
              ))}
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Achievement shelf
// ---------------------------------------------------------------------------

const KIND_META: Record<Achievement["kind"], { label: string; icon: typeof Trophy; color: string }> = {
  award: { label: "Award", icon: Trophy, color: "#fbbf24" },
  rank: { label: "Ranking", icon: Medal, color: "#a78bfa" },
  hackathon: { label: "Hackathon build", icon: Code2, color: "#38bdf8" },
};

export function AchievementsSection({ focus }: { focus?: string }) {
  const [filter, setFilter] = useState<Achievement["kind"] | "all">(focus === "hackathon" ? "hackathon" : "all");
  const list = ACHIEVEMENTS.filter((a) => filter === "all" || a.kind === filter);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {(["all", "award", "rank", "hackathon"] as const).map((k) => (
          <GameButton key={k} size="sm" tone={filter === k ? "gold" : "stone"} onClick={() => setFilter(k)} aria-pressed={filter === k}>
            {k === "all" ? "All" : KIND_META[k].label + "s"}
          </GameButton>
        ))}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {list.map((a) => {
          const meta = KIND_META[a.kind];
          const Icon = meta.icon;
          return (
            <li key={a.id} className={cx("g-well flex gap-3 p-3", a.kind === "award" && "sm:col-span-2")}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#2a2350] shadow-[inset_0_-3px_0_rgb(0_0_0/0.15)]" style={{ background: meta.color }}>
                <Icon className="h-6 w-6 text-[#2a2350]" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-game text-sm font-bold text-ink-100">{a.title}</div>
                <div className="text-xs font-semibold text-ink-300">{a.event}</div>
                <p className="mt-0.5 text-xs text-ink-400">{a.detail}</p>
                {a.link ? <LinkButton link={a.link} size="sm" className="mt-1.5" /> : null}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-ink-400">
        <Award className="mr-1 inline h-3 w-3" />
        Hackathon builds are listed as participation; only named awards are shown as awards.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Server room: AI and infrastructure
// ---------------------------------------------------------------------------

export function ServerSection({ focus }: { focus?: string }) {
  const [id, setId] = useState(focus && SERVER_NODES.some((n) => n.id === focus) ? focus : SERVER_NODES[0].id);
  const node = SERVER_NODES.find((n) => n.id === id) ?? SERVER_NODES[0];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-5 gap-1.5 rounded-lg border-2 border-[#2a2350] bg-[#141228] p-2" role="tablist" aria-label="Server racks">
        {SERVER_NODES.map((n, i) => (
          <button key={n.id} type="button" role="tab" aria-selected={n.id === id} onClick={() => setId(n.id)} className={cx("flex flex-col items-stretch gap-1 rounded-md border-2 p-1.5 transition", n.id === id ? "border-amber-400 bg-[#262248]" : "border-[#3b3566] bg-[#1c1938] hover:bg-[#232046]")}>
            {[0, 1, 2, 3].map((r) => (
              <span key={r} className="flex h-2.5 items-center gap-0.5 rounded-[2px] bg-[#0c0a1c] px-0.5">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: n.color, animationDelay: `${(i * 4 + r) * 170}ms`, animationDuration: `${0.8 + ((i + r) % 3) * 0.4}s` }} />
                <span className="h-1 flex-1 rounded-full bg-[#2a2550]" />
              </span>
            ))}
            <span className="font-game truncate text-center text-[10px] font-bold leading-tight sm:text-[11px]" style={{ color: n.color }}>
              {n.label}
            </span>
          </button>
        ))}
      </div>
      {/* flowing data between racks */}
      <div className="relative h-2 overflow-hidden rounded-full bg-ink-700" aria-hidden>
        <span className="absolute inset-y-0 w-1/4 animate-[hq-flow_1.8s_linear_infinite] rounded-full" style={{ background: `linear-gradient(90deg, transparent, ${node.color}, transparent)` }} />
      </div>
      <div className="g-well space-y-2 p-3" aria-live="polite">
        <SectionTitle kicker="Rack">{node.label}</SectionTitle>
        <div>
          <div className="font-game text-xs font-bold text-ink-300">What it is</div>
          <p className="text-sm text-ink-200">{node.what}</p>
        </div>
        <div>
          <div className="font-game text-xs font-bold text-ink-300">How I use it</div>
          <p className="text-sm text-ink-200">{node.how}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {node.tools.map((t) => (
            <Tag key={t} color={node.color}>
              {t}
            </Tag>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Product roadmap board: backlog → deployed
// ---------------------------------------------------------------------------

const PROJECT_NAME: Record<string, string> = { ...Object.fromEntries(PROJECTS.map((p) => [p.id, p.name])), "startup-hq": "Gajanan Patange · Portfolio" };

export function DevBoardSection() {
  const [sel, setSel] = useState<string | null>(null);
  const task = BOARD_TASKS.find((t) => t.id === sel);
  return (
    <div className="space-y-3">
      <ol className="flex flex-wrap items-center gap-1 text-[11px]">
        {WORKFLOW.map((w, i) => (
          <li key={w.step} className="flex items-center gap-1" title={w.text}>
            <span className="font-game rounded-md border-2 border-[#2a2350] bg-ink-900 px-1.5 py-0.5 font-bold text-ink-100">{w.step}</span>
            {i < WORKFLOW.length - 1 ? <span className="text-ink-400">→</span> : null}
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {BOARD_COLUMNS.map((col) => (
          <section key={col.id} className="rounded-lg border-2 border-[#2a2350] bg-ink-800 p-1.5" aria-label={col.label}>
            <h4 className="font-game mb-1.5 flex items-center gap-1.5 rounded-md border-2 border-[#2a2350] px-1.5 py-0.5 text-xs font-bold text-[#2a2350]" style={{ background: col.color }}>
              {col.label}
              <span className="ml-auto opacity-70">{BOARD_TASKS.filter((t) => t.column === col.id).length}</span>
            </h4>
            <ul className="space-y-1.5">
              {BOARD_TASKS.filter((t) => t.column === col.id).map((t, i) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setSel(t.id === sel ? null : t.id)}
                    aria-pressed={t.id === sel}
                    className={cx("on-paper w-full rounded-sm border-2 border-[#2a2350] p-1.5 text-left shadow-[0_2px_0_#2a2350] transition hover:-translate-y-0.5", t.id === sel && "ring-2 ring-brand-500")}
                    style={{ background: ["#fde68a", "#bae6fd", "#fbcfe8", "#bbf7d0"][i % 4], transform: `rotate(${((i % 3) - 1) * 0.8}deg)` }}
                  >
                    <div className="font-game text-xs font-bold leading-tight text-[#2a2350]">{t.title}</div>
                    <div className="text-[10px] text-[#5b5182]">{PROJECT_NAME[t.projectId] ?? t.projectId}</div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="g-well min-h-[64px] p-3 text-sm text-ink-200" aria-live="polite">
        {task ? (
          <>
            <div className="font-game font-bold text-ink-100">
              {task.title} <span className="text-xs font-semibold text-ink-400">· {PROJECT_NAME[task.projectId]}</span>
            </div>
            <p>{task.detail}</p>
          </>
        ) : (
          <span className="text-ink-400">Click a card to see what it involves. Cards only reach Deployed once they are live.</span>
        )}
      </div>
    </div>
  );
}
