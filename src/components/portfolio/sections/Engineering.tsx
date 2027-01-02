"use client";

import { useState } from "react";
import { ArrowLeft, Award, Network } from "lucide-react";
import { ARCHITECTURES, LAYER_COLOR, LAYER_LABEL, PROJECTS, SKILLS, type Architecture, type Project } from "@/portfolio/content";
import { cx, GameButton } from "@/components/ui/primitives";
import { LinkButton, PixelScreen, SectionTitle, Tag } from "../common";

// ---------------------------------------------------------------------------
// Developer workstation: skills on four "monitors"
// ---------------------------------------------------------------------------

export function SkillsSection() {
  const [active, setActive] = useState(SKILLS[0].id);
  const group = SKILLS.find((g) => g.id === active) ?? SKILLS[0];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label="Skill categories">
        {SKILLS.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g.id === active}
            onClick={() => setActive(g.id)}
            className={cx("group rounded-lg border-2 border-[#2a2350] p-1.5 text-left transition", g.id === active ? "-translate-y-0.5 shadow-[0_3px_0_#2a2350]" : "opacity-80 hover:opacity-100")}
            style={{ background: "#1e1b3a" }}
          >
            <div className="flex h-12 items-end gap-0.5 rounded-sm px-1 pb-1" style={{ background: `linear-gradient(180deg, ${g.color}33, #0f0d24)` }}>
              {g.skills.map((s, i) => (
                <span key={s.name} className={cx("w-full rounded-[1px]", g.id === active && "animate-pulse")} style={{ height: `${30 + ((i * 37) % 60)}%`, background: g.color, animationDelay: `${i * 120}ms` }} />
              ))}
            </div>
            <div className="font-game mt-1 truncate text-xs font-bold" style={{ color: g.color }}>
              {g.title}
            </div>
          </button>
        ))}
      </div>
      <div className="rounded-lg border-2 border-[#2a2350] bg-[#141228] p-3 font-mono text-[13px] text-emerald-200">
        <div className="mb-2 text-[11px] text-slate-400">~/skills/{group.id} $ ls</div>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {group.skills.map((s) => (
            <li key={s.name} className="flex flex-wrap items-baseline gap-x-2">
              <span style={{ color: group.color }}>▸</span>
              <span className="font-semibold text-white">{s.name}</span>
              {s.usedIn?.length ? <span className="text-[11px] text-slate-400">used in {s.usedIn.join(", ")}</span> : null}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-[11px] text-ink-400">No made-up percentages: where a skill was used in real work or a project, it says so.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Interactive architecture diagram (whiteboard + project pages)
// ---------------------------------------------------------------------------

export function ArchitectureDiagram({ arch }: { arch: Architecture }) {
  const [selected, setSelected] = useState<string | null>(arch.nodes[0]?.id ?? null);
  const byId = Object.fromEntries(arch.nodes.map((n) => [n.id, n]));
  const node = selected ? byId[selected] : null;
  const W = 100;
  const H = 60;
  return (
    <div className="space-y-2">
      {arch.note ? <div className="rounded-md border-2 border-dashed border-amber-500 bg-amber-50 px-2 py-1 text-xs text-amber-800">{arch.note}</div> : null}
      <div className="relative overflow-hidden on-paper rounded-lg border-2 border-[#2a2350] bg-[#fbfaf5]" style={{ backgroundImage: "radial-gradient(#d9d3c2 1px, transparent 1px)", backgroundSize: "14px 14px" }}>
        <div className="aspect-[4/3] w-full sm:aspect-[2/1]" />
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label={`${arch.title} architecture diagram`}>
          <defs>
            <marker id={`arrow-${arch.id}`} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="2.4" markerHeight="2.4" markerUnits="userSpaceOnUse" orient="auto">
              <path d="M0,0 L6,3 L0,6 z" fill="#2a2350" />
            </marker>
          </defs>
          {arch.edges.map((e, i) => {
            const a = byId[e.from];
            const b = byId[e.to];
            if (!a || !b) return null;
            const hot = selected === e.from || selected === e.to;
            return (
              <g key={i}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={hot ? "#7c3aed" : "#2a2350"} strokeWidth={hot ? 2.5 : 1.5} vectorEffect="non-scaling-stroke" strokeDasharray={a.planned || b.planned ? "1.5 1" : undefined} markerEnd={`url(#arrow-${arch.id})`} opacity={hot ? 1 : 0.55} />
                {/* data flowing along the edge */}
                <circle r="0.8" fill={LAYER_COLOR[a.layer]}>
                  <animateMotion dur={`${2.2 + (i % 3) * 0.6}s`} repeatCount="indefinite" path={`M${a.x},${a.y} L${b.x},${b.y}`} />
                </circle>
              </g>
            );
          })}
        </svg>
        {arch.edges.map((e, i) => {
          const a = byId[e.from];
          const b = byId[e.to];
          if (!a || !b || !e.label) return null;
          return (
            <span key={`l${i}`} className="font-game pointer-events-none absolute -translate-x-1/2 -translate-y-[130%] rounded bg-[#fbfaf5] px-0.5 text-[10px] text-ink-300" style={{ left: `${((a.x + b.x) / 2 / W) * 100}%`, top: `${((a.y + b.y) / 2 / H) * 100}%` }}>
              {e.label}
            </span>
          );
        })}
        {/* nodes are real buttons laid over the SVG, so they are keyboard and screen-reader friendly */}
        {arch.nodes.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => setSelected(n.id)}
            aria-pressed={selected === n.id}
            className={cx(
              "font-game absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border-2 px-1.5 py-0.5 text-[10px] font-bold text-[#2a2350] shadow-[0_2px_0_#2a2350] transition sm:text-xs",
              n.planned ? "border-dashed border-[#2a2350]" : "border-[#2a2350]",
              selected === n.id && "scale-110 ring-2 ring-amber-400",
            )}
            style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%`, background: `color-mix(in oklab, ${LAYER_COLOR[n.layer]} ${n.planned ? 18 : 40}%, white)` }}
          >
            {n.label}
          </button>
        ))}
      </div>
      {node ? (
        <div className="g-well p-3" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-game text-sm font-bold text-ink-100">{node.label}</span>
            <Tag color={LAYER_COLOR[node.layer]}>{LAYER_LABEL[node.layer]}</Tag>
            {node.planned ? <Tag planned>Planned</Tag> : null}
          </div>
          <p className="mt-1 text-sm text-ink-200">{node.detail}</p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-1.5">
        {Array.from(new Set(arch.nodes.map((n) => n.layer))).map((l) => (
          <span key={l} className="flex items-center gap-1 text-[11px] text-ink-400">
            <span className="h-2.5 w-2.5 rounded-sm border border-[#2a2350]" style={{ background: LAYER_COLOR[l] }} /> {LAYER_LABEL[l]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function WhiteboardSection({ focus }: { focus?: string }) {
  const [id, setId] = useState(focus && ARCHITECTURES.some((a) => a.id === focus) ? focus : ARCHITECTURES[0].id);
  const arch = ARCHITECTURES.find((a) => a.id === id) ?? ARCHITECTURES[0];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Diagrams">
        {ARCHITECTURES.map((a) => (
          <GameButton key={a.id} size="sm" tone={a.id === id ? "purple" : "stone"} role="tab" aria-selected={a.id === id} onClick={() => setId(a.id)}>
            {a.title}
          </GameButton>
        ))}
      </div>
      <p className="text-xs text-ink-400">Click any component to see what it is responsible for. Dots show data flowing between components.</p>
      <ArchitectureDiagram key={arch.id} arch={arch} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Projects: showcase list → detailed interactive page
// ---------------------------------------------------------------------------

const STATUS_STYLE: Record<Project["status"], string> = {
  live: "bg-emerald-400",
  shipped: "bg-sky-400",
  planned: "bg-amber-300",
};

function ProjectCard({ p, onOpen }: { p: Project; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="g-well group flex flex-col gap-2 p-2.5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_3px_0_#2a2350]">
      <PixelScreen palette={p.palette} label={`PROJECT ${p.number}`} className="h-24 w-full" />
      <div className="flex items-center gap-2">
        <span className="font-game text-base font-bold text-ink-100">{p.name}</span>
        <span className={cx("font-game rounded border-2 border-[#2a2350] px-1.5 text-[10px] font-bold", STATUS_STYLE[p.status])}>{p.statusLabel}</span>
      </div>
      <p className="text-xs text-ink-300">{p.tagline}</p>
      {p.achievement ? (
        <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700">
          <Award className="h-3.5 w-3.5" /> {p.achievement}
        </div>
      ) : null}
      <span className="font-game mt-auto text-xs font-bold text-brand-600 group-hover:underline">Open project →</span>
    </button>
  );
}

const TABS = ["Overview", "Architecture", "Decisions"] as const;

function ProjectDetail({ p, onBack }: { p: Project; onBack: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const arch = ARCHITECTURES.find((a) => a.id === p.architectureId);
  return (
    <div className="space-y-3">
      <GameButton size="sm" onClick={onBack}>
        <ArrowLeft className="h-3.5 w-3.5" /> All projects
      </GameButton>
      <div className="flex flex-col gap-3 sm:flex-row">
        <PixelScreen palette={p.palette} label={p.name.toUpperCase()} className="h-28 w-full shrink-0 sm:w-44" />
        <div className="min-w-0">
          <div className="font-game text-[11px] font-bold uppercase tracking-wider text-brand-600">Project {p.number}</div>
          <h3 className="g-title text-2xl leading-tight">{p.name}</h3>
          <p className="text-sm text-ink-300">{p.tagline}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {p.links.map((l) => (
              <LinkButton key={l.href} link={l} size="sm" />
            ))}
            {!p.links.length ? <span className="text-xs italic text-ink-400">No public repository yet.</span> : null}
          </div>
        </div>
      </div>
      <div className="flex gap-1.5" role="tablist" aria-label={`${p.name} sections`}>
        {TABS.map((t) => (
          <GameButton key={t} size="sm" tone={t === tab ? "blue" : "stone"} role="tab" aria-selected={t === tab} onClick={() => setTab(t)} disabled={t === "Architecture" && !arch}>
            {t === "Architecture" ? <Network className="h-3.5 w-3.5" /> : null}
            {t}
          </GameButton>
        ))}
      </div>
      {tab === "Overview" ? (
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="g-well p-3">
              <SectionTitle kicker="Problem">Why it exists</SectionTitle>
              <p className="text-sm text-ink-200">{p.problem}</p>
            </div>
            <div className="g-well p-3">
              <SectionTitle kicker="Solution">What it does</SectionTitle>
              <p className="text-sm text-ink-200">{p.description}</p>
            </div>
          </div>
          <div>
            <SectionTitle kicker="Features">{p.status === "planned" ? "Planned scope" : "What's built"}</SectionTitle>
            <ul className="space-y-1">
              {p.features.map((f) => (
                <li key={f.text} className="flex items-start gap-2 text-sm text-ink-200">
                  <span className={cx("mt-1 h-2.5 w-2.5 shrink-0 rounded-sm border-2 border-[#2a2350]", f.planned ? "bg-ink-900" : "bg-emerald-400")} />
                  <span>
                    {f.text}
                    {f.planned ? <span className="ml-1 text-[11px] font-semibold text-amber-700">(planned)</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <SectionTitle kicker="Stack">Technology</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {p.stack.map((s) => (
                <Tag key={s} planned={p.status === "planned"}>
                  {s}
                </Tag>
              ))}
            </div>
          </div>
          {p.achievement ? (
            <div className="flex items-center gap-2 rounded-lg border-2 border-[#2a2350] bg-amber-100 p-2.5 text-sm font-semibold text-amber-900">
              <Award className="h-5 w-5" /> {p.achievement}
            </div>
          ) : null}
        </div>
      ) : null}
      {tab === "Architecture" && arch ? <ArchitectureDiagram arch={arch} /> : null}
      {tab === "Decisions" ? (
        <ul className="space-y-2">
          {p.decisions.map((d) => (
            <li key={d.title} className="g-well p-3">
              <div className="font-game text-sm font-bold text-ink-100">{d.title}</div>
              <p className="text-sm text-ink-200">{d.why}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ProjectsSection({ focus }: { focus?: string }) {
  const [openId, setOpenId] = useState<string | null>(focus && PROJECTS.some((p) => p.id === focus) ? focus : null);
  const open = PROJECTS.find((p) => p.id === openId);
  if (open) return <ProjectDetail p={open} onBack={() => setOpenId(null)} />;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {PROJECTS.map((p) => (
        <ProjectCard key={p.id} p={p} onOpen={() => setOpenId(p.id)} />
      ))}
    </div>
  );
}
