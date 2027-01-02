"use client";

import { Compass, MapPin, Mail, GraduationCap, Building2, Check } from "lucide-react";
import { EMAIL, LINKS, PROFILE } from "@/portfolio/content";
import { GUIDE, OBJECTS, PANEL_TITLES, ROOMS_CONFIG, type PanelRequest } from "@/portfolio/office";
import { usePortfolio } from "@/portfolio/store";
import { showInOffice } from "@/portfolio/runtime";
import { devFor } from "@/data/workspace";
import { PLAYER_ID } from "@/game/copy";
import { Avatar, GameButton } from "@/components/ui/primitives";
import { LinkButton, ResumeButton, SectionTitle, Tag } from "../common";

/** Pixel portrait of the founder, drawn by the same generator as the office characters. */
function FounderPortrait({ size = 88 }: { size?: number }) {
  return <Avatar dev={devFor(PLAYER_ID)} size={size} className="bg-ink-700" />;
}

export function AboutSection() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <FounderPortrait />
        <div className="min-w-0">
          <h3 className="g-title text-2xl leading-tight">{PROFILE.name}</h3>
          <div className="font-game text-sm font-semibold text-brand-700">{PROFILE.role}</div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-300">
            <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {PROFILE.company}</span>
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {PROFILE.location}</span>
            <span className="flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5" /> {PROFILE.education}</span>
          </div>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-ink-200">{PROFILE.intro}</p>
      <div>
        <SectionTitle kicker="Focus">What I work on</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {PROFILE.focus.map((f) => (
            <Tag key={f}>{f}</Tag>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <ResumeButton />
        {LINKS.filter((l) => l.kind !== "email").map((l) => (
          <LinkButton key={l.label} link={l} />
        ))}
      </div>
    </div>
  );
}

export function ContactSection() {
  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-ink-200">
        Thanks for visiting my portfolio. I&apos;m open to conversations about full-stack and AI engineering work. The fastest way to reach me is email or LinkedIn.
      </p>
      <a href={`mailto:${EMAIL}`} className="g-well flex items-center gap-3 p-3 transition hover:brightness-95">
        <Mail className="h-5 w-5 text-brand-600" />
        <span className="font-game min-w-0 truncate text-sm font-bold text-ink-100">{EMAIL}</span>
      </a>
      <div className="flex flex-wrap gap-2">
        <ResumeButton />
        {LINKS.map((l) => (
          <LinkButton key={l.label} link={l} />
        ))}
      </div>
      <p className="text-xs italic text-ink-400">Fun fact from my GitHub: &ldquo;{PROFILE.funFact}&rdquo;</p>
    </div>
  );
}

/** Reception: every destination, openable directly or shown on the map. */
export function GuideSection({ onOpen }: { onOpen: (req: PanelRequest) => void }) {
  const visited = usePortfolio((s) => s.visited);
  const inOffice = usePortfolio((s) => s.phase === "office");
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-300">
        Walk with <kbd className="g-key">W</kbd> <kbd className="g-key">A</kbd> <kbd className="g-key">S</kbd> <kbd className="g-key">D</kbd> and press <kbd className="g-key">E</kbd> near anything that glows. Or jump straight in:
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {GUIDE.map((g) => {
          const done = visited.includes(g.panel);
          return (
            <li key={g.panel} className="g-well flex items-center gap-2 p-2">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-[#2a2350] ${done ? "bg-emerald-400" : "bg-ink-900"}`}>
                {done ? <Check className="h-3.5 w-3.5" /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-game truncate text-sm font-bold text-ink-100">{PANEL_TITLES[g.panel]}</div>
                <div className="truncate text-[11px] text-ink-400">
                  {ROOMS_CONFIG[g.room].name} · {OBJECTS[g.poi].name}
                </div>
              </div>
              {inOffice ? (
                <GameButton size="sm" onClick={() => showInOffice(g.poi)} title="Show on the map" aria-label={`Show ${PANEL_TITLES[g.panel]} on the map`}>
                  <Compass className="h-3.5 w-3.5" />
                </GameButton>
              ) : null}
              <GameButton size="sm" tone="purple" onClick={() => onOpen({ id: g.panel })}>
                Open
              </GameButton>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
