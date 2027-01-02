"use client";

import { BookOpen, Building2, Gamepad2, MapPin } from "lucide-react";
import { BRAND } from "@/game/copy";
import { LINKS, PROFILE, PROJECTS } from "@/portfolio/content";
import { enterOffice, navigateTo, openQuickPortfolio } from "@/portfolio/runtime";
import { useApp } from "@/store/appStore";
import { Avatar, GameButton } from "@/components/ui/primitives";
import { devFor } from "@/data/workspace";
import { PLAYER_ID } from "@/game/copy";
import { LinkButton, ResumeButton } from "./common";

/** Portfolio hero over the live office: who I am first, the game second. */
export function WelcomeScreen() {
  const ready = useApp((s) => s.worldReady);
  return (
    <div className="absolute inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#2a2350]/45 p-3 sm:items-center sm:p-6">
      <div className="g-panel animate-pop grid w-full max-w-4xl overflow-hidden md:grid-cols-[1.25fr_1fr]">
        {/* identity */}
        <div className="p-6 sm:p-8">
          <div className="font-game inline-flex items-center gap-1.5 rounded-full border-2 border-[#2a2350] bg-emerald-300 px-2.5 py-0.5 text-[11px] font-bold text-[#2a2350]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-700" /> Open to conversations
          </div>
          <p className="font-game mt-4 text-sm font-semibold text-brand-600">Hi, I&apos;m</p>
          <h1 className="g-title text-4xl leading-tight sm:text-5xl">{PROFILE.name}</h1>
          <p className="font-game mt-1 text-lg font-semibold text-ink-200">{PROFILE.role}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-400">
            <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {PROFILE.company}</span>
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {PROFILE.location}</span>
          </div>
          <p className="mt-4 max-w-prose text-sm leading-relaxed text-ink-200">{PROFILE.intro}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {PROFILE.focus.slice(0, 5).map((f) => (
              <span key={f} className="font-game rounded-md border-2 border-ink-600 bg-ink-850 px-2 py-0.5 text-[11px] font-bold text-ink-200">
                {f}
              </span>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <ResumeButton />
            {LINKS.filter((l) => l.kind === "github" || l.kind === "linkedin").map((l) => (
              <LinkButton key={l.label} link={l} />
            ))}
          </div>
        </div>

        {/* the office */}
        <div className="flex flex-col gap-3 border-t-2 border-[#2a2350] bg-ink-800 p-6 sm:p-8 md:border-l-2 md:border-t-0">
          <div className="flex items-center gap-3">
            <Avatar dev={devFor(PLAYER_ID)} size={52} />
            <div>
              <div className="g-title text-xl leading-none">Walk my portfolio</div>
              <div className="text-xs text-ink-400">An interactive pixel office in Pune</div>
            </div>
          </div>
          <p className="text-sm text-ink-300">Welcome to my workspace. Walk around the pixel office in Pune and explore what I build: every desk, kiosk and wall opens a part of my portfolio. Visit the Project Showcase and the Gallery in the east wing.</p>
          <GameButton tone="green" size="lg" onClick={enterOffice} disabled={!ready} autoFocus className="w-full">
            <Gamepad2 className="h-5 w-5" /> {ready ? "Explore my portfolio" : "Opening the office…"}
          </GameButton>
          <GameButton tone="blue" onClick={openQuickPortfolio} className="w-full">
            <BookOpen className="h-4 w-4" /> Quick Portfolio (no game)
          </GameButton>
          <div className="mt-1">
            <div className="font-game mb-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-400">Featured projects</div>
            <ul className="space-y-1.5">
              {PROJECTS.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => navigateTo({ id: "projects", focus: p.id })} className="g-well flex w-full items-center gap-2 px-2.5 py-1.5 text-left hover:brightness-95">
                    <span className="font-game text-xs font-bold text-brand-600">{p.number}</span>
                    <span className="font-game text-sm font-bold text-ink-100">{p.name}</span>
                    <span className="ml-auto text-[11px] text-ink-400">{p.statusLabel}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-auto text-[11px] text-ink-400">
            <kbd className="g-key">WASD</kbd> walk · <kbd className="g-key">E</kbd> interact · <kbd className="g-key">Esc</kbd> close
          </p>
        </div>
      </div>
    </div>
  );
}
