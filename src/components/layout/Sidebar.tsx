"use client";

import { Bot, ClipboardList, Map, Rocket, Settings } from "lucide-react";
import { useApp, type View } from "@/store/appStore";
import { cx } from "@/components/ui/primitives";
import { NAV_LABELS } from "@/game/copy";

/** Game menu entries. Each one gets its own colour, like a console home screen. */
const NAV: { id: View; label: string; icon: typeof Map; tone: string }[] = [
  { id: "world", label: NAV_LABELS.world, icon: Map, tone: "g-btn-green" },
  { id: "repositories", label: NAV_LABELS.repositories, icon: Rocket, tone: "g-btn-gold" },
  { id: "activity", label: NAV_LABELS.activity, icon: ClipboardList, tone: "g-btn-blue" },
  { id: "team", label: NAV_LABELS.team, icon: Bot, tone: "g-btn-purple" },
  { id: "settings", label: NAV_LABELS.settings, icon: Settings, tone: "g-btn-red" },
];

/** Bottom tab bar for phones (the sidebar is hidden below the sm breakpoint). */
export function MobileNav() {
  const view = useApp((s) => s.view);
  const setView = useApp((s) => s.setView);
  return (
    <nav className="flex shrink-0 gap-1.5 border-t-2 border-[#2a2350] bg-ink-900 px-2 pb-2 pt-2 sm:hidden" aria-label="Sections">
      {NAV.map(({ id, label, icon: Icon, tone }) => (
        <button key={id} type="button" onClick={() => setView(id)} aria-label={label} className={cx("g-btn h-12 flex-1 flex-col gap-0 text-[10px]", view === id ? tone : "g-btn-stone")}>
          <Icon className="h-5 w-5" />
          {label.split(" ")[0]}
        </button>
      ))}
    </nav>
  );
}

/** Left game menu: big square tiles with an icon and a short label. */
export function Sidebar() {
  const view = useApp((s) => s.view);
  const setView = useApp((s) => s.setView);

  return (
    <nav className="hidden w-[84px] shrink-0 flex-col items-center gap-3 border-r-2 border-[#2a2350] bg-ink-900 py-3 sm:flex" aria-label="Game menu">
      {NAV.map(({ id, label, icon: Icon, tone }) => {
        const active = view === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            title={label}
            aria-current={active ? "page" : undefined}
            className={cx("g-btn h-[62px] w-[62px] flex-col gap-1 text-[11px]", active ? tone : "g-btn-stone", active && "scale-105")}
          >
            <Icon className="h-6 w-6" strokeWidth={2.4} />
            <span className="leading-none">{label.split(" ")[0]}</span>
          </button>
        );
      })}
    </nav>
  );
}
