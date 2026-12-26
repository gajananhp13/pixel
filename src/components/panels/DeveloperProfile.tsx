"use client";

import { Crosshair, GitCommitHorizontal, LocateFixed, Video, VideoOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Developer } from "@/data/types";
import { EVENT_CATEGORY, EVENT_LABELS } from "@/events/types";
import { getWorldEngine } from "@/engine/worldRef";
import { focusCharacter, focusEvent, triggerEvent } from "@/runtime/actions";
import { useApp } from "@/store/appStore";
import { repoShort, useWorkspace } from "@/data/workspace";
import { Avatar, Badge, EventIcon, cx, timeAgo, useNow } from "@/components/ui/primitives";

/** Developer profile: compact (world popup) or card (Team page). */
export function DeveloperProfile({ dev, variant = "popup", onClose }: { dev: Developer; variant?: "popup" | "card"; onClose?: () => void }) {
  const status = useApp((s) => s.characterStatus[dev.id]);
  const ws = useWorkspace();
  const isMock = ws.mode === "mock";
  const seated = ws.team.some((d) => d.id === dev.id);
  const events = useApp((s) => s.events);
  const now = useNow(10000);
  const [following, setFollowing] = useState(false);
  const mine = events.filter((e) => e.actorId === dev.id);
  const recent = mine.slice(0, variant === "popup" ? 3 : 5);
  const counts = {
    commits: mine.filter((e) => EVENT_CATEGORY[e.type] === "commits").length,
    prs: mine.filter((e) => EVENT_CATEGORY[e.type] === "prs").length,
    issues: mine.filter((e) => EVENT_CATEGORY[e.type] === "issues").length,
    ci: mine.filter((e) => EVENT_CATEGORY[e.type] === "ci").length,
  };

  useEffect(() => {
    if (variant !== "popup") return;
    const t = setInterval(() => setFollowing(getWorldEngine()?.isFollowing(dev.id) ?? false), 300);
    return () => clearInterval(t);
  }, [dev.id, variant]);

  return (
    <div className={cx(variant === "popup" ? "w-[300px]" : "w-full")}>
      <div className="flex items-start gap-3">
        <Avatar dev={dev} size={variant === "popup" ? 46 : 56} ring />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-white">{dev.name}</h3>
          </div>
          <div className="text-xs text-ink-300">{dev.role}</div>
          <div className="text-[11px] text-ink-400">
            {isMock || dev.id.startsWith("~") ? (
              `@${dev.handle}${isMock ? " · mock profile" : " · git author"}`
            ) : (
              <a href={`https://github.com/${encodeURIComponent(dev.handle)}`} target="_blank" rel="noreferrer" className="hover:text-ink-200 hover:underline">
                @{dev.handle} on GitHub
              </a>
            )}
          </div>
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-ink-400 hover:bg-ink-700 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-lg bg-ink-800 px-2.5 py-2 text-xs">
        <span className={cx("h-2 w-2 shrink-0 rounded-full", status?.eventBusy ? "animate-pulse bg-amber-400" : status?.seated ? "bg-emerald-400" : "bg-sky-400")} />
        <span className="truncate text-ink-200">{seated ? (status?.status ?? "Coding at desk") : dev.isBot ? "Automation · no desk" : "Not in the office (no free desk)"}</span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1">
        {dev.repoIds.slice(0, 6).map((r) => (
          <Badge key={r} tone="neutral" className="normal-case tracking-normal">
            {repoShort(r)}
          </Badge>
        ))}
      </div>

      {variant === "card" ? (
        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          {(
            [
              ["Commits", counts.commits],
              ["PRs", counts.prs],
              ["Issues", counts.issues],
              ["CI runs", counts.ci],
            ] as const
          ).map(([label, n]) => (
            <div key={label} className="rounded-lg bg-ink-800 py-1.5">
              <div className="text-sm font-semibold text-white">{n}</div>
              <div className="text-[10px] text-ink-400">{label}</div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-3">
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Recent activity</div>
        {recent.length === 0 ? <p className="text-xs text-ink-400">No activity recorded yet.</p> : null}
        <ul className="space-y-0.5">
          {recent.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => focusEvent(e)} className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs hover:bg-ink-700">
                <EventIcon type={e.type} className="h-3.5 w-3.5 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-ink-200">
                  <span className="text-ink-400">{EVENT_LABELS[e.type]}: </span>
                  {e.title}
                </span>
                <span className="shrink-0 text-[10px] text-ink-500">{timeAgo(e.timestamp, now)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {variant === "popup" ? (
          <button
            type="button"
            onClick={() => {
              const e = getWorldEngine();
              if (!e) return;
              e.follow(following ? null : dev.id);
              setFollowing(!following);
            }}
            className={cx("flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium", following ? "bg-sky-500/20 text-sky-200" : "bg-ink-700 text-ink-100 hover:bg-ink-600")}
          >
            {following ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
            {following ? "Stop following" : "Follow"}
          </button>
        ) : !seated ? null : (
          <button type="button" onClick={() => focusCharacter(dev.id)} className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-2.5 py-1.5 text-xs font-medium text-ink-100 hover:bg-ink-600">
            <LocateFixed className="h-3.5 w-3.5" /> Locate in world
          </button>
        )}
        {isMock ? (
        <button
          type="button"
          onClick={() => {
            triggerEvent("commit_pushed", dev.id);
            if (variant === "card") focusCharacter(dev.id, true);
          }}
          className="flex items-center gap-1.5 rounded-lg bg-brand-500/85 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-500"
          title="Simulate a commit pushed by this developer"
        >
          <GitCommitHorizontal className="h-3.5 w-3.5" /> Push mock commit
        </button>
        ) : null}
        {variant === "popup" ? (
          <button
            type="button"
            onClick={() => getWorldEngine()?.focusTarget({ kind: "actor", actorId: dev.id }, 2.4)}
            className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-2.5 py-1.5 text-xs font-medium text-ink-100 hover:bg-ink-600"
          >
            <Crosshair className="h-3.5 w-3.5" /> Zoom
          </button>
        ) : null}
      </div>
    </div>
  );
}
