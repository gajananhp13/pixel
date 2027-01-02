"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { PANEL_TITLES, type PanelRequest } from "@/portfolio/office";
import { closePanel, openPanel } from "@/portfolio/runtime";
import { usePortfolio } from "@/portfolio/store";
import { AboutSection, ContactSection, GuideSection } from "./sections/Profile";
import { ProjectsSection, SkillsSection, WhiteboardSection } from "./sections/Engineering";
import { ResumeButton } from "./common";
import { DemosSection } from "./sections/Demos";
import { ComputerSection } from "./sections/Computer";
import { GallerySection } from "./sections/Gallery";
import { AchievementsSection, DevBoardSection, ExperienceSection, ServerSection } from "./sections/Journey";

export function PanelBody({ req, onOpen }: { req: PanelRequest; onOpen: (r: PanelRequest) => void }) {
  switch (req.id) {
    case "about":
      return <AboutSection />;
    case "skills":
      return <SkillsSection />;
    case "projects":
      return <ProjectsSection focus={req.focus} />;
    case "whiteboard":
      return <WhiteboardSection focus={req.focus} />;
    case "experience":
      return <ExperienceSection />;
    case "achievements":
      return <AchievementsSection focus={req.focus} />;
    case "server":
      return <ServerSection focus={req.focus} />;
    case "devboard":
      return <DevBoardSection />;
    case "contact":
      return <ContactSection />;
    case "guide":
      return <GuideSection onOpen={onOpen} />;
    case "demos":
      return <DemosSection focus={req.focus} />;
    case "computer":
      return <ComputerSection focus={req.focus} />;
    case "resume":
      return (
        <div className="space-y-3">
          <ResumeButton size="md" />
          <iframe src="/resume.pdf#view=FitH" title="Gajanan Patange resume" className="h-[65vh] w-full rounded border-2 border-[#2a2350] bg-white" />
        </div>
      );
    case "gallery":
      return <GallerySection />;
  }
}

const WORLD_KEYS = new Set(["w", "a", "s", "d", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", "+", "=", "-", "_", "0", "shift"]);

/** The in-office interaction window. Escape or the X closes it. */
export function PortfolioPanel() {
  const panel = usePortfolio((s) => s.panel);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!panel) return;
    ref.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "escape") {
        e.stopPropagation();
        closePanel();
      } else if (WORLD_KEYS.has(k)) {
        // the visitor stays put while reading; arrows still scroll the panel
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [panel]);

  if (!panel) return null;
  const key = `${panel.id}:${panel.focus ?? ""}`;
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-[#2a2350]/35 p-2 sm:items-center sm:p-4" onPointerDown={(e) => e.target === e.currentTarget && closePanel()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={PANEL_TITLES[panel.id]}
        className="g-panel animate-pop flex max-h-[88%] w-full max-w-2xl flex-col outline-none"
      >
        <header className="flex items-center gap-2 border-b-2 border-[#2a2350] px-4 py-2.5">
          <span className="h-3 w-3 animate-pulse rounded-sm bg-emerald-400 ring-2 ring-[#2a2350]" aria-hidden />
          <h2 className="g-title min-w-0 flex-1 truncate text-lg">{PANEL_TITLES[panel.id]}</h2>
          <span className="hidden text-[11px] text-ink-400 sm:inline">
            <kbd className="g-key">Esc</kbd> close
          </span>
          <button type="button" onClick={closePanel} aria-label="Close" className="g-btn g-btn-red h-7 w-7 p-0">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="scroll-slim overflow-y-auto p-4">
          <PanelBody key={key} req={panel} onOpen={openPanel} />
        </div>
      </div>
    </div>
  );
}
