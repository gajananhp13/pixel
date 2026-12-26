"use client";

import { Bell, BellRing, Briefcase, Check, ChevronDown, Clock, ExternalLink, Layers, LogOut, PanelRightClose, PanelRightOpen, Plus, RefreshCw, RotateCcw, Settings, Sparkles, User } from "lucide-react";
import { useState } from "react";
import { devName, repoShort, useWorkspace } from "@/data/workspace";
import { useApp } from "@/store/appStore";
import { focusEvent, setRepoScope, signOut, syncNow } from "@/runtime/actions";
import { eventManager } from "@/events/EventManager";
import { Badge, IconButton, SEVERITY_TEXT, cx, timeAgo, useNow, EventIcon } from "@/components/ui/primitives";
import { BRAND } from "@/game/copy";
import { useGame } from "@/game/store";
import { formatClock } from "@/game/rules";
import { dayPlan } from "@/game/data/missions";
import { restartGame } from "@/game/runtime";
import { MenuItem, Popover } from "@/components/ui/Popover";

const LANG_COLORS: Record<string, string> = {
  Go: "#00add8",
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  HCL: "#844fba",
  Python: "#3572a5",
  Java: "#b07219",
  Rust: "#dea584",
  Ruby: "#701516",
  "C#": "#178600",
  "Excel VBA": "#217346",
  PHP: "#4f5d95",
  Kotlin: "#a97bff",
  Swift: "#f05138",
};

function Logo() {
  const cells = ["#fb923c", "#fbbf24", "#fb923c", "#f8fafc", "#a16207", "#f8fafc", "#22c55e", "#16a34a", "#22c55e"];
  return (
    <div className="grid h-8 w-8 grid-cols-3 gap-[2px] rounded-lg bg-ink-800 p-[5px] ring-1 ring-ink-600">
      {cells.map((c, i) => (
        <span key={i} className="rounded-[1px]" style={{ background: c, opacity: i === 4 ? 1 : 0.85 }} />
      ))}
    </div>
  );
}

function RepoSelector() {
  const repoId = useApp((s) => s.repoId);
  const ws = useWorkspace();
  const current = ws.repos.find((r) => r.id === repoId);
  return (
    <Popover
      trigger={({ toggle, open }) => (
        <button
          type="button"
          onClick={toggle}
          className={cx(
            "flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition",
            open ? "border-brand-500/60 bg-ink-700" : "border-ink-700 bg-ink-850 hover:border-ink-500",
          )}
        >
          <Briefcase className="h-4 w-4 text-ink-300" />
          {ws.org ? <span className="hidden max-w-[140px] truncate text-ink-400 sm:inline">{ws.org} /</span> : null}
          <span className="max-w-[160px] truncate font-medium text-ink-100">{current ? repoShort(current.id) : "All projects"}</span>
          <ChevronDown className="h-4 w-4 text-ink-400" />
        </button>
      )}
      panelClassName="w-80"
    >
      {(close) => (
        <div>
          <div className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
            Client projects ({ws.repos.length})
          </div>
          <MenuItem
            active={repoId === "all"}
            onClick={() => {
              setRepoScope("all");
              close();
            }}
          >
            <Layers className="h-4 w-4 text-ink-300" />
            <span className="flex-1">All projects</span>
            {repoId === "all" ? <Check className="h-4 w-4" /> : null}
          </MenuItem>
          <div className="scroll-slim max-h-[50vh] overflow-y-auto">
            {ws.repos.map((r) => (
              <MenuItem
                key={r.id}
                active={repoId === r.id}
                onClick={() => {
                  setRepoScope(r.id);
                  close();
                }}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: LANG_COLORS[r.language] ?? "#94a3b8" }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{ws.mode === "mock" ? r.id : r.fullName}</span>
                  <span className="block truncate text-xs text-ink-400">{r.description || r.language || "No description"}</span>
                </span>
                {repoId === r.id ? <Check className="h-4 w-4" /> : null}
              </MenuItem>
            ))}
          </div>
          {ws.mode === "github" && ws.installUrl ? (
            <a href={ws.installUrl} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-2 border-t border-ink-700 px-2.5 py-2 text-xs text-brand-300 hover:text-brand-200">
              <Plus className="h-3.5 w-3.5" /> Add repositories on GitHub <ExternalLink className="ml-auto h-3 w-3" />
            </a>
          ) : ws.mode === "mock" ? (
            <div className="mt-1 border-t border-ink-700 px-2.5 py-2 text-xs text-ink-400">Fictional client projects of {BRAND.company}. Pick one to follow only its office buzz.</div>
          ) : null}
        </div>
      )}
    </Popover>
  );
}

function NotificationsMenu() {
  const notifications = useApp((s) => s.notifications);
  const markAllRead = useApp((s) => s.markAllRead);
  const markRead = useApp((s) => s.markRead);
  const clear = useApp((s) => s.clearNotifications);
  const now = useNow(15000);
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <Popover
      align="right"
      panelClassName="w-[360px] p-0"
      trigger={({ toggle, open }) => (
        <IconButton label={`Notifications${unread ? ` (${unread} unread)` : ""}`} onClick={toggle} active={open} className="relative">
          {unread ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
          {unread ? (
            <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-red-500 px-1 text-center text-[10px] font-bold leading-[18px] text-white">{unread > 99 ? "99+" : unread}</span>
          ) : null}
        </IconButton>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-ink-700 px-3 py-2.5">
            <span className="text-sm font-semibold">Office messages</span>
            <div className="flex gap-1">
              <button type="button" onClick={markAllRead} disabled={!unread} className="rounded-md px-2 py-1 text-xs text-brand-300 hover:bg-ink-700 disabled:opacity-40">
                Mark all read
              </button>
              <button type="button" onClick={clear} disabled={!notifications.length} className="rounded-md px-2 py-1 text-xs text-ink-300 hover:bg-ink-700 disabled:opacity-40">
                Clear
              </button>
            </div>
          </div>
          <div className="scroll-slim max-h-[420px] overflow-y-auto p-1.5">
            {notifications.length === 0 ? <p className="px-3 py-8 text-center text-sm text-ink-400">No messages yet. Boss messages, HR notices and gossip show up here.</p> : null}
            {notifications.map((n) => {
              const e = eventManager.getHistory().find((h) => h.id === n.eventId);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markRead(n.id);
                    if (e) focusEvent(e);
                    close();
                  }}
                  className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-ink-700"
                >
                  <span className="mt-0.5">
                    <EventIcon type={n.type} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx("block text-xs font-semibold", SEVERITY_TEXT[n.severity])}>{n.title}</span>
                    <span className="block truncate text-sm text-ink-200">{n.message}</span>
                    <span className="block truncate text-[11px] text-ink-400">
                      {devName(n.actorId)} · {repoShort(n.repoId)} · {timeAgo(n.at, now)}
                    </span>
                  </span>
                  {!n.read ? <span className="mt-1.5 h-2 w-2 rounded-full bg-brand-400" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Popover>
  );
}

function initials(name: string) {
  return (
    name
      .split(/[\s_-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

function ProfileMenu() {
  const ws = useWorkspace();
  const player = useGame((g) => g.player);
  const day = useGame((g) => g.day);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const name = player?.name ?? ws.user?.name ?? "New joinee";
  const avatar = initials(name);
  return (
    <Popover
      align="right"
      panelClassName="w-72"
      trigger={({ toggle, open }) => (
        <button type="button" onClick={toggle} aria-label="Employee profile" className={cx("flex h-9 items-center gap-2 rounded-lg border px-1.5 pr-2.5 transition", open ? "border-brand-500/60 bg-ink-700" : "border-ink-700 bg-ink-850 hover:border-ink-500")}>
          <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-brand-500 to-cyan-400 text-[11px] font-bold text-white">{avatar}</span>
          <span className="hidden max-w-[120px] truncate text-sm text-ink-200 lg:inline">{name}</span>
        </button>
      )}
    >
      {(close) => (
        <div className="p-1">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-brand-500 to-cyan-400 font-bold text-white">{avatar}</span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{name}</div>
              <div className="truncate text-xs text-ink-400">{player ? `${player.designation} · Desk B3` : "Not joined yet"}</div>
            </div>
          </div>
          {player ? (
            <div className="mx-2 mb-1 grid grid-cols-2 gap-1.5 text-xs">
              <div className="rounded-lg bg-ink-800 px-2 py-1.5">
                <div className="text-[10px] uppercase tracking-wider text-ink-400">Salary</div>
                <div className="font-semibold text-ink-100">₹{player.salary.toLocaleString("en-IN")}/mo</div>
              </div>
              <div className="rounded-lg bg-ink-800 px-2 py-1.5">
                <div className="text-[10px] uppercase tracking-wider text-ink-400">Joined</div>
                <div className="font-semibold text-ink-100">Day {player.joiningDay} · now Day {day}</div>
              </div>
            </div>
          ) : null}
          <div className="my-1 border-t border-ink-700" />
          {ws.mode === "github" ? (
            <>
              <MenuItem onClick={() => void syncNow().then(setSyncMessage)}>
                <RefreshCw className="h-4 w-4" /> Sync now
              </MenuItem>
              {syncMessage ? <div className="px-2.5 pb-1.5 text-xs text-ink-300">{syncMessage}</div> : null}
              {ws.installUrl ? (
                <a href={ws.installUrl} target="_blank" rel="noreferrer" className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-200 hover:bg-ink-700">
                  <Plus className="h-4 w-4" /> Add projects <ExternalLink className="ml-auto h-3.5 w-3.5 text-ink-400" />
                </a>
              ) : null}
              <MenuItem
                onClick={() => {
                  close();
                  void signOut();
                }}
              >
                <LogOut className="h-4 w-4" /> Sign out
              </MenuItem>
            </>
          ) : (
            <>
              <div className="flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs text-ink-300">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                <span>Your progress is saved in this browser. {BRAND.company} is fictional; any resemblance to your employer is your problem.</span>
              </div>
              {player ? (
                confirmRestart ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5">
                    <span className="flex-1 text-xs text-amber-200">Resign and start over?</span>
                    <button
                      type="button"
                      onClick={() => {
                        restartGame();
                        setConfirmRestart(false);
                        close();
                      }}
                      className="rounded-md bg-red-500/80 px-2 py-1 text-xs font-semibold text-white hover:bg-red-500"
                    >
                      Resign
                    </button>
                    <button type="button" onClick={() => setConfirmRestart(false)} className="rounded-md bg-ink-700 px-2 py-1 text-xs text-ink-100 hover:bg-ink-600">
                      Stay
                    </button>
                  </div>
                ) : (
                  <MenuItem onClick={() => setConfirmRestart(true)}>
                    <RotateCcw className="h-4 w-4" /> Restart game (resign)
                  </MenuItem>
                )
              ) : null}
            </>
          )}
        </div>
      )}
    </Popover>
  );
}

function DataSourceBadge() {
  const status = useApp((s) => s.workspaceStatus);
  const phase = useGame((g) => g.phase);
  const day = useGame((g) => g.day);
  const minute = useGame((g) => g.minute);
  if (status === "loading") return <span className="hidden text-xs text-ink-400 sm:inline">Loading…</span>;
  if (phase === "onboarding") {
    return (
      <Badge tone="mock" className="hidden sm:inline-flex">
        Joining today
      </Badge>
    );
  }
  return (
    <>
      <Badge tone="brand" className="hidden sm:inline-flex">
        Day {day}
      </Badge>
      <span className="hidden items-center gap-1.5 text-xs text-ink-300 lg:flex" title={dayPlan(day).objective}>
        <Clock className="h-3.5 w-3.5 text-ink-400" />
        {phase === "summary" ? "Day over" : formatClock(minute)}
        <span className="max-w-[220px] truncate text-ink-400">· {dayPlan(day).title.split("·")[1]?.trim()}</span>
      </span>
    </>
  );
}

export function TopBar() {
  const setView = useApp((s) => s.setView);
  const view = useApp((s) => s.view);
  const assistantOpen = useApp((s) => s.assistantOpen);
  const setAssistantOpen = useApp((s) => s.setAssistantOpen);
  const activityPanelOpen = useApp((s) => s.activityPanelOpen);
  const setActivityPanelOpen = useApp((s) => s.setActivityPanelOpen);

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-ink-700 bg-ink-900 px-3 sm:px-4">
      <div className="flex items-center gap-2.5">
        <Logo />
        <div className="hidden leading-tight md:block">
          <div className="text-sm font-bold tracking-tight text-white">{BRAND.product}</div>
          <div className="text-[11px] text-ink-400">{BRAND.tagline}</div>
        </div>
      </div>
      <div className="mx-1 hidden h-6 w-px bg-ink-700 md:block" />
      <RepoSelector />
      <DataSourceBadge />

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAssistantOpen(!assistantOpen)}
          className={cx(
            "flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition",
            assistantOpen ? "border-brand-500/60 bg-brand-500/20 text-brand-200" : "border-ink-700 bg-ink-850 text-ink-200 hover:border-ink-500",
          )}
        >
          <Sparkles className="h-4 w-4" />
          <span className="hidden sm:inline">Gossip</span>
        </button>
        {view === "world" ? (
          <IconButton label={activityPanelOpen ? "Hide status panel" : "Show status panel"} onClick={() => setActivityPanelOpen(!activityPanelOpen)} active={activityPanelOpen}>
            {activityPanelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </IconButton>
        ) : null}
        <NotificationsMenu />
        <IconButton label="Settings" onClick={() => setView("settings")} active={view === "settings"}>
          <Settings className="h-4 w-4" />
        </IconButton>
        <ProfileMenu />
      </div>
    </header>
  );
}
