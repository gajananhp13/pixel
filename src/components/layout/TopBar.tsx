"use client";

import { BookOpen, Gamepad2, Mail, Moon, Sun } from "lucide-react";
import { LINKS, PROFILE } from "@/portfolio/content";
import { enterOffice, navigateTo, openQuickPortfolio } from "@/portfolio/runtime";
import { usePortfolio } from "@/portfolio/store";
import { useApp } from "@/store/appStore";
import type { PanelId } from "@/portfolio/office";
import { cx } from "@/components/ui/primitives";
import { Github, Linkedin, ResumeButton } from "@/components/portfolio/common";

const NAV: { id: PanelId; label: string }[] = [
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "achievements", label: "Achievements" },
  { id: "contact", label: "Contact" },
];

function Monogram() {
  return (
    <div className="font-game flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2 border-[#2a2350] bg-[#2a2350] text-xs font-bold text-[#ffc531] shadow-[0_2px_0_#7c3aed]">
      GP
    </div>
  );
}

/** Day / night switch for the world and the interface. */
function DayNightToggle() {
  const night = useApp((s) => s.settings.night);
  const label = night ? "Switch to day mode" : "Switch to night mode";
  return (
    <button type="button" aria-label={label} title={label} onClick={() => useApp.getState().setSettings({ night: !night })} className="g-btn g-btn-stone h-7 w-7 shrink-0 p-0">
      {night ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-brand-600" />}
    </button>
  );
}

/** Portfolio header: who this is, section links, socials and the resume. */
export function TopBar() {
  const phase = usePortfolio((s) => s.phase);
  const github = LINKS.find((l) => l.kind === "github");
  const linkedin = LINKS.find((l) => l.kind === "linkedin");
  const email = LINKS.find((l) => l.kind === "email");

  return (
    <header className="z-40 flex h-12 shrink-0 items-center gap-2 border-b-2 border-[#2a2350] bg-ink-900 px-3 sm:px-5">
      <button type="button" onClick={() => usePortfolio.setState({ phase: "welcome", panel: null })} className="flex min-w-0 items-center gap-2 text-left" title="Home">
        <Monogram />
        <div className="min-w-0">
          <div className="font-game truncate text-sm font-bold leading-none text-ink-100">{PROFILE.name}</div>
          <div className="truncate text-[10px] text-ink-400">{PROFILE.role}</div>
        </div>
      </button>

      <nav className="ml-auto hidden items-center gap-0.5 lg:flex" aria-label="Sections">
        {NAV.map((n) => (
          <button key={n.id} type="button" onClick={() => navigateTo({ id: n.id })} className="font-game rounded-md px-1.5 py-1 text-xs font-semibold xl:px-2 text-ink-200 transition hover:bg-ink-800 hover:text-brand-700">
            {n.label}
          </button>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1.5 lg:ml-2">
        <div className="hidden items-center gap-1 border-l-2 border-ink-700 pl-2 sm:flex">
          {github ? (
            <a href={github.href} target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub" className="rounded-md p-1.5 text-ink-200 hover:bg-ink-800 hover:text-ink-100">
              <Github className="h-4 w-4" />
            </a>
          ) : null}
          {linkedin ? (
            <a href={linkedin.href} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn" className="rounded-md p-1.5 text-ink-200 hover:bg-ink-800 hover:text-[#0a66c2]">
              <Linkedin className="h-4 w-4" />
            </a>
          ) : null}
          {email ? (
            <a href={email.href} aria-label="Email" title="Email" className="rounded-md p-1.5 text-ink-200 hover:bg-ink-800 hover:text-ink-100">
              <Mail className="h-4 w-4" />
            </a>
          ) : null}
        </div>
        <DayNightToggle />
        {phase === "office" ? (
          <button type="button" onClick={openQuickPortfolio} className={cx("g-btn g-btn-stone h-7 px-2 text-[11px]")} title="Read the portfolio as a page">
            <BookOpen className="h-3.5 w-3.5" /> <span className="hidden whitespace-nowrap sm:inline lg:hidden xl:inline">Read mode</span>
          </button>
        ) : (
          <button type="button" onClick={enterOffice} className="g-btn g-btn-green h-7 px-2 text-[11px]" title="Explore the pixel office">
            <Gamepad2 className="h-3.5 w-3.5" /> <span className="hidden whitespace-nowrap sm:inline lg:hidden xl:inline">Explore office</span>
          </button>
        )}
        <ResumeButton size="sm" />
      </div>
    </header>
  );
}
