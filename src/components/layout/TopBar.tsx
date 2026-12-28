"use client";

import { Bell, BellRing, Clock, Coins, PanelRightClose, PanelRightOpen, RotateCcw, Sparkles, User, Zap } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/store/appStore";
import { GameButton, IconButton, cx } from "@/components/ui/primitives";
import { BRAND } from "@/game/copy";
import { useGame } from "@/game/store";
import { formatClock, stageOf } from "@/game/rules";
import { dayPlan } from "@/game/data/levels";
import { CAMPAIGN_DAYS, IDEA_BY_ID, formatINR } from "@/game/data/startup";
import { restartGame } from "@/game/runtime";
import { MenuItem, Popover } from "@/components/ui/Popover";

function Logo() {
  const cells = ["#22d3ee", "#a78bfa", "#22d3ee", "#f8fafc", "#fbbf24", "#f8fafc", "#4ade80", "#16a34a", "#4ade80"];
  return (
    <div className="grid h-10 w-10 grid-cols-3 gap-[2px] rounded-lg border-2 border-[#2a2350] bg-ink-800 p-[5px] shadow-[inset_0_0_0_1.5px_#d9d0ee,0_3px_0_#2a2350]">
      {cells.map((c, i) => (
        <span key={i} className="rounded-[1px]" style={{ background: c, opacity: i === 4 ? 1 : 0.85 }} />
      ))}
    </div>
  );
}

function Resource({ icon, value, label, tone }: { icon: React.ReactNode; value: string; label: string; tone?: "bad" | "warn" }) {
  return (
    <div className="g-chip h-9 px-2.5 pr-3 text-sm font-bold" title={label}>
      {icon}
      <span className={cx(tone === "bad" ? "text-red-600" : tone === "warn" ? "text-amber-700" : "text-ink-100")}>{value}</span>
    </div>
  );
}

/** HUD resources: cash, energy and the in-game day and clock. */
function Resources() {
  const status = useApp((s) => s.workspaceStatus);
  const phase = useGame((g) => g.phase);
  const day = useGame((g) => g.day);
  const minute = useGame((g) => g.minute);
  const cash = useGame((g) => g.stats.cash);
  const energy = useGame((g) => g.stats.energy);
  if (status === "loading" || phase === "onboarding") return null;
  return (
    <div className="flex items-center gap-2">
      <Resource icon={<Coins className="h-4 w-4 text-amber-700" />} value={formatINR(cash)} label="Cash" tone={cash < 10000 ? "bad" : cash < 20000 ? "warn" : undefined} />
      <Resource icon={<Zap className="h-4 w-4 text-yellow-700" />} value={`${energy}`} label="Founder energy" tone={energy < 20 ? "bad" : energy < 40 ? "warn" : undefined} />
      <span className="hidden md:inline-flex">
        <Resource icon={<Clock className="h-4 w-4 text-sky-600" />} value={`Day ${day} · ${phase === "playing" ? formatClock(minute) : "night"}`} label={`Day ${day} of ${CAMPAIGN_DAYS}`} />
      </span>
    </div>
  );
}

/** Founder inbox: level-ups, warnings and setbacks from the game log. */
function InboxMenu() {
  const log = useGame((g) => g.log);
  const [seen, setSeen] = useState<string | null>(null);
  const items = log.filter((l) => l.tone !== "info").slice(0, 30);
  const unread = seen ? items.findIndex((l) => l.id === seen) : items.length;
  const count = unread < 0 ? items.length : unread;
  return (
    <Popover
      align="right"
      panelClassName="w-[360px] p-0"
      trigger={({ toggle, open }) => (
        <IconButton
          label={`Founder inbox${count ? ` (${count} new)` : ""}`}
          onClick={() => {
            toggle();
            if (items[0]) setSeen(items[0].id);
          }}
          active={open}
          className="relative"
        >
          {count ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
          {count ? <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-red-500 px-1 text-center text-[10px] font-bold leading-[18px] text-white">{count > 99 ? "99+" : count}</span> : null}
        </IconButton>
      )}
    >
      {() => (
        <div>
          <div className="g-title px-3 pb-1 pt-2.5 text-base">Founder inbox</div>
          <div className="scroll-slim max-h-[420px] overflow-y-auto p-1.5">
            {items.length === 0 ? <p className="px-3 py-8 text-center text-sm text-ink-400">Nothing yet. Level-ups, warnings and setbacks land here.</p> : null}
            {items.map((l) => (
              <div key={l.id} className="rounded-lg px-2.5 py-2">
                <span className={cx("block text-[11px] font-semibold", l.tone === "success" ? "text-emerald-600" : l.tone === "warning" ? "text-amber-700" : "text-red-600")}>
                  Day {l.day} · {formatClock(l.minute)}
                </span>
                <span className="block text-sm text-ink-200">{l.text}</span>
              </div>
            ))}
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
  const startup = useGame((g) => g.startup);
  const day = useGame((g) => g.day);
  const cash = useGame((g) => g.stats.cash);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const name = startup?.founderName ?? "Founder";
  const avatar = initials(name);
  return (
    <Popover
      align="right"
      panelClassName="w-72"
      trigger={({ toggle, open }) => (
        <button type="button" onClick={toggle} aria-label="Founder profile" className={cx("g-btn h-10 w-10 p-0 text-sm", open ? "g-btn-gold" : "g-btn-blue")}>
          {avatar}
        </button>
      )}
    >
      {(close) => (
        <div className="p-1">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="g-btn g-btn-blue pointer-events-none h-10 w-10">{avatar}</span>
            <div className="min-w-0">
              <div className="font-game truncate text-base font-bold">{name}</div>
              <div className="truncate text-xs text-ink-400">{startup ? `Founder of ${startup.name}` : "No startup yet"}</div>
            </div>
          </div>
          {startup ? (
            <div className="mx-2 mb-1 grid grid-cols-2 gap-1.5 text-xs">
              <div className="rounded-lg bg-ink-800 px-2 py-1.5">
                <div className="text-[10px] uppercase tracking-wider text-ink-400">Idea</div>
                <div className="truncate font-semibold text-ink-100">{IDEA_BY_ID[startup.ideaId]?.name}</div>
              </div>
              <div className="rounded-lg bg-ink-800 px-2 py-1.5">
                <div className="text-[10px] uppercase tracking-wider text-ink-400">Day · Cash</div>
                <div className="font-semibold text-ink-100">
                  {day}/{CAMPAIGN_DAYS} · {formatINR(cash)}
                </div>
              </div>
            </div>
          ) : null}
          <div className="my-1 border-t border-ink-700" />
          <div className="flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs text-ink-300">
            <User className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
            <span>Your campaign is saved in this browser. Everything is fictional: no real money, no real customers.</span>
          </div>
          {startup ? (
            confirmRestart ? (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5">
                <span className="flex-1 text-xs text-amber-700">Shut down and start over?</span>
                <button
                  type="button"
                  onClick={() => {
                    restartGame();
                    setConfirmRestart(false);
                    close();
                  }}
                  className="g-btn g-btn-red h-8 px-2.5 text-xs"
                >
                  Restart
                </button>
                <button type="button" onClick={() => setConfirmRestart(false)} className="g-btn g-btn-stone h-8 px-2.5 text-xs">
                  Keep going
                </button>
              </div>
            ) : (
              <MenuItem onClick={() => setConfirmRestart(true)}>
                <RotateCcw className="h-4 w-4" /> New campaign
              </MenuItem>
            )
          ) : null}
        </div>
      )}
    </Popover>
  );
}

export function TopBar() {
  const view = useApp((s) => s.view);
  const assistantOpen = useApp((s) => s.assistantOpen);
  const setAssistantOpen = useApp((s) => s.setAssistantOpen);
  const activityPanelOpen = useApp((s) => s.activityPanelOpen);
  const setActivityPanelOpen = useApp((s) => s.setActivityPanelOpen);
  const startup = useGame((g) => g.startup);
  const level = useGame((g) => (g.startup ? stageOf(g) : null));
  const day = useGame((g) => g.day);
  const plan = dayPlan(day);

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b-2 border-[#2a2350] bg-ink-900 px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <Logo />
        <div className="hidden min-w-0 leading-tight md:block">
          <div className="g-title truncate text-lg">{startup?.name ?? BRAND.product}</div>
          <div className="truncate text-[11px] text-ink-400" title={plan.objective}>
            {startup ? `${level} · ${plan.title.split("·")[1]?.trim() ?? ""}` : BRAND.shortTagline}
          </div>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Resources />
        <div className="mx-1 hidden h-8 w-[2px] rounded bg-ink-700 sm:block" />
        <GameButton tone={assistantOpen ? "gold" : "purple"} onClick={() => setAssistantOpen(!assistantOpen)} className="px-3" aria-label="Guru Bot advice">
          <Sparkles className="h-4 w-4" />
          <span className="hidden lg:inline">Guru Bot</span>
        </GameButton>
        {view === "world" ? (
          <IconButton label={activityPanelOpen ? "Hide stats" : "Show stats"} onClick={() => setActivityPanelOpen(!activityPanelOpen)} active={activityPanelOpen}>
            {activityPanelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </IconButton>
        ) : null}
        <InboxMenu />
        <ProfileMenu />
      </div>
    </header>
  );
}
