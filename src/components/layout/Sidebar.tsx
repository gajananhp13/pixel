"use client";

import { Briefcase, Cctv, ClipboardList, Map, PanelLeftClose, PanelLeftOpen, Settings, Users } from "lucide-react";
import { useApp, type View } from "@/store/appStore";
import { cx } from "@/components/ui/primitives";
import { NAV_LABELS } from "@/game/copy";

const NAV: { id: View; label: string; icon: typeof Map }[] = [
  { id: "world", label: NAV_LABELS.world, icon: Map },
  { id: "repositories", label: NAV_LABELS.repositories, icon: Briefcase },
  { id: "activity", label: NAV_LABELS.activity, icon: ClipboardList },
  { id: "team", label: NAV_LABELS.team, icon: Users },
  { id: "replay", label: NAV_LABELS.replay, icon: Cctv },
  { id: "settings", label: NAV_LABELS.settings, icon: Settings },
];

/** Bottom tab bar for phones (the sidebar is hidden below the sm breakpoint). */
export function MobileNav() {
  const view = useApp((s) => s.view);
  const setView = useApp((s) => s.setView);
  return (
    <nav className="flex shrink-0 border-t border-ink-700 bg-ink-900 sm:hidden" aria-label="Sections">
      {NAV.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setView(id)}
          aria-label={label}
          className={cx("flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px]", view === id ? "text-brand-300" : "text-ink-400")}
        >
          <Icon className="h-5 w-5" />
          {label.split(" ")[0]}
        </button>
      ))}
    </nav>
  );
}

export function Sidebar() {
  const view = useApp((s) => s.view);
  const setView = useApp((s) => s.setView);
  const collapsed = useApp((s) => s.sidebarCollapsed);
  const setCollapsed = useApp((s) => s.setSidebarCollapsed);
  const events = useApp((s) => s.events.length);
  const unread = useApp((s) => s.notifications.filter((n) => !n.read).length);
  const running = useApp((s) => s.simulation.running);
  const mode = useApp((s) => s.mode);
  const connection = useApp((s) => s.connection);
  const live = mode === "github" ? connection === "live" : running;

  return (
    <nav className={cx("hidden shrink-0 flex-col border-r border-ink-700 bg-ink-900 transition-[width] duration-200 sm:flex", collapsed ? "w-[60px]" : "w-[60px] xl:w-56")}>
      <div className="flex-1 space-y-1 p-2">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              title={label}
              className={cx(
                "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-brand-500/15 text-white ring-1 ring-brand-500/40" : "text-ink-300 hover:bg-ink-800 hover:text-white",
              )}
            >
              <Icon className={cx("h-[18px] w-[18px] shrink-0", active ? "text-brand-300" : "text-ink-400 group-hover:text-ink-200")} />
              <span className={cx("truncate", collapsed ? "hidden" : "hidden xl:inline")}>{label}</span>
            </button>
          );
        })}
      </div>
      <div className="flex-1" />
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        className="m-2 hidden items-center justify-center gap-2 rounded-lg py-2 text-xs text-ink-400 hover:bg-ink-800 hover:text-ink-200 xl:flex"
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        {!collapsed ? "Collapse" : null}
      </button>
    </nav>
  );
}
