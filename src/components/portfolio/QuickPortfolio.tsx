"use client";

import { useEffect, useRef } from "react";
import { BRAND } from "@/game/copy";
import { PANEL_TITLES, type PanelId, type PanelRequest } from "@/portfolio/office";
import { PanelBody } from "./PortfolioPanel";

const SECTIONS: { id: PanelId; label: string }[] = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "whiteboard", label: "Architecture" },
  { id: "server", label: "AI & Infra" },
  { id: "experience", label: "Experience" },
  { id: "achievements", label: "Achievements" },
  { id: "devboard", label: "Roadmap" },
  { id: "contact", label: "Contact" },
];

/** Conventional, scrollable portfolio for visitors who don't want to play. */
export function QuickPortfolio() {
  const scroller = useRef<HTMLDivElement>(null);
  const jump = (id: PanelId) => scroller.current?.querySelector(`#qp-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const open = (r: PanelRequest) => jump(r.id);

  useEffect(() => {
    scroller.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={scroller} tabIndex={-1} className="scroll-slim absolute inset-0 z-50 overflow-y-auto bg-ink-950 outline-none">
      <header className="sticky top-0 z-10 border-b-2 border-[#2a2350] bg-ink-900/95 backdrop-blur">
        <nav className="scroll-slim mx-auto flex max-w-4xl gap-1.5 overflow-x-auto px-4 py-2" aria-label="Portfolio sections">
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" onClick={() => jump(s.id)} className="g-btn g-btn-stone h-7 shrink-0 px-2 text-[11px]">
              {s.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-5">
        {SECTIONS.map((s) => (
          <section key={s.id} id={`qp-${s.id}`} className="g-panel scroll-mt-16 p-4 sm:p-5">
            <h2 className="g-title mb-3 text-xl">
              {s.label}
              <span className="ml-2 align-middle text-[11px] font-normal text-ink-400">in the office: {PANEL_TITLES[s.id]}</span>
            </h2>
            <PanelBody req={{ id: s.id }} onOpen={open} />
          </section>
        ))}
        <footer className="pb-6 text-center text-xs text-ink-400">
          {BRAND.product} · {BRAND.tagline}
        </footer>
      </main>
    </div>
  );
}
