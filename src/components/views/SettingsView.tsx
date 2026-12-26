"use client";

import { useState } from "react";
import { Bell, Briefcase, ExternalLink, Gamepad2, LogOut, RefreshCw, RotateCcw, Settings, Webhook } from "lucide-react";
import { useWorkspace } from "@/data/workspace";
import { signIn, signOut, syncNow } from "@/runtime/actions";
import { restartGame, syncWorldWithGame } from "@/game/runtime";
import { useGame } from "@/game/store";
import { mockEventSource } from "@/events/sources/MockEventSource";
import { getWorldEngine } from "@/engine/worldRef";
import { useApp } from "@/store/appStore";
import { Badge, GithubMark, Panel, Toggle, timeAgo } from "@/components/ui/primitives";
import { BRAND } from "@/game/copy";
import { ViewHeader } from "./ViewHeader";

export function SettingsView() {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const [resetDone, setResetDone] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const ws = useWorkspace();
  const player = useGame((g) => g.player);
  const day = useGame((g) => g.day);
  const [confirmRestart, setConfirmRestart] = useState(false);

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      <ViewHeader title="Settings" subtitle={ws.mode === "github" ? "Saved to your account." : "Saved in this browser."} icon={<Settings className="h-5 w-5" />} mock={false} />

      <div className="space-y-4">
        <Panel title="Office" icon={<Gamepad2 className="h-4 w-4 text-brand-300" />}>
          <Toggle checked={settings.showNames} onChange={(v) => setSettings({ showNames: v })} label="Name tags" description="Show names and status above every character." />
          <Toggle checked={settings.showRoomLabels} onChange={(v) => setSettings({ showRoomLabels: v })} label="Room labels" description="Show room names on the floor." />
          <Toggle checked={settings.ambient} onChange={(v) => setSettings({ ambient: v })} label="Office life" description="Colleagues take chai breaks, gossip and wander around between happenings." />
          <Toggle checked={settings.reduceMotion} onChange={(v) => setSettings({ reduceMotion: v })} label="Reduce motion" description="No confetti or screen-shake style effects; the camera jumps instead of gliding." />
          <div className="py-2">
            <div className="flex items-center justify-between text-sm font-medium text-ink-100">
              Character speed <span className="font-mono text-xs text-ink-400">{settings.animationSpeed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={settings.animationSpeed}
              onChange={(e) => setSettings({ animationSpeed: Number(e.target.value) })}
              className="mt-2 w-full accent-brand-500"
              aria-label="Character speed"
            />
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-ink-700 pt-3">
            <div>
              <div className="text-sm font-medium text-ink-100">Reset the office</div>
              <div className="text-xs text-ink-400">Send everyone back to their desks and clear alerts. Your game progress stays.</div>
            </div>
            <button
              type="button"
              onClick={() => {
                getWorldEngine()?.resetWorld();
                syncWorldWithGame();
                setResetDone(true);
                setTimeout(() => setResetDone(false), 2000);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-3 py-1.5 text-sm text-ink-100 hover:bg-ink-600"
            >
              <RotateCcw className="h-4 w-4" /> {resetDone ? "Done" : "Reset"}
            </button>
          </div>
        </Panel>

        {ws.mode === "mock" ? (
        <Panel title="Office buzz" icon={<Webhook className="h-4 w-4 text-amber-300" />} actions={<Badge tone="mock">Simulated</Badge>}>
          <div className="py-2">
            <div className="flex items-center justify-between text-sm font-medium text-ink-100">
              Average time between office happenings <span className="font-mono text-xs text-ink-400">{(settings.intervalMs / 1000).toFixed(0)}s</span>
            </div>
            <input
              type="range"
              min={3000}
              max={30000}
              step={1000}
              value={settings.intervalMs}
              onChange={(e) => {
                const ms = Number(e.target.value);
                setSettings({ intervalMs: ms });
                mockEventSource.setBaseInterval(ms);
              }}
              className="mt-2 w-full accent-brand-500"
              aria-label="Average time between office happenings"
            />
            <p className="mt-1 text-xs text-ink-400">The speed buttons in the world toolbar multiply this rate.</p>
          </div>
        </Panel>
        ) : null}

        <Panel title="Notifications" icon={<Bell className="h-4 w-4 text-sky-300" />}>
          <Toggle checked={settings.toasts} onChange={(v) => setSettings({ toasts: v })} label="Pop-up toasts" description="Show a toast for deliveries, scope clashes, outages and other office drama. The bell keeps every message either way." />
        </Panel>

        <Panel title="Your career" icon={<Briefcase className="h-4 w-4 text-brand-300" />} actions={player ? <Badge tone="brand">Day {day}</Badge> : <Badge>Not joined</Badge>}>
          <div className="flex items-center justify-between gap-4 py-1">
            <p className="text-xs text-ink-400">
              {player ? `${player.name}, ${player.designation} at ${BRAND.company}. Progress is saved in this browser.` : `You haven't joined ${BRAND.company} yet.`}
            </p>
            {player ? (
              confirmRestart ? (
                <span className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      restartGame();
                      setConfirmRestart(false);
                    }}
                    className="rounded-lg bg-red-500/80 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500"
                  >
                    Resign
                  </button>
                  <button type="button" onClick={() => setConfirmRestart(false)} className="rounded-lg bg-ink-700 px-3 py-1.5 text-sm text-ink-100 hover:bg-ink-600">
                    Cancel
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmRestart(true)} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-ink-700 px-3 py-1.5 text-sm text-ink-100 hover:bg-ink-600">
                  <RotateCcw className="h-4 w-4" /> Restart game
                </button>
              )
            ) : null}
          </div>
        </Panel>
        {ws.mode === "github" ? (
        <Panel
          title="GitHub"
          icon={<GithubMark className="h-4 w-4 text-ink-200" />}
          actions={ws.mode === "github" ? <Badge tone="success">Connected</Badge> : ws.signInAvailable ? <Badge>Not signed in</Badge> : <Badge tone="warning">Not set up</Badge>}
        >
          {ws.mode === "github" ? (
            <div className="space-y-3 py-1">
              <div className="text-sm text-ink-200">
                Signed in as <span className="font-semibold text-white">@{ws.user?.login}</span>. {ws.repos.length} repositor{ws.repos.length === 1 ? "y" : "ies"} ·{" "}
                {ws.syncing ? "syncing…" : ws.syncedAt ? `last synced ${timeAgo(ws.syncedAt)}` : "not synced yet"}.
              </div>
              <p className="text-xs text-ink-400">
                Live events come from the GitHub App&apos;s webhooks. History (7 days of commits, pull requests, issues and workflow runs) is fetched when a repository is added and every few hours.
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void syncNow().then(setSyncMessage)} className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-3 py-1.5 text-sm text-ink-100 hover:bg-ink-600">
                  <RefreshCw className="h-4 w-4" /> Sync now
                </button>
                {ws.installUrl ? (
                  <a href={ws.installUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-3 py-1.5 text-sm text-ink-100 hover:bg-ink-600">
                    <ExternalLink className="h-4 w-4" /> Choose repositories
                  </a>
                ) : null}
                <button type="button" onClick={() => void signOut()} className="flex items-center gap-1.5 rounded-lg border border-ink-700 px-3 py-1.5 text-sm text-ink-300 hover:border-ink-500 hover:text-white">
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
              {syncMessage ? <p className="text-xs text-ink-300">{syncMessage}</p> : null}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4 py-1">
              <p className="text-xs text-ink-400">
                {ws.signInAvailable
                  ? "Sign in to replace the sample office with your own repositories and contributors, updated live from GitHub webhooks."
                  : "The server has no GitHub App configured, so sign-in is unavailable. Follow docs/GITHUB_SETUP.md, then restart the server."}
              </p>
              <button
                type="button"
                onClick={signIn}
                disabled={!ws.signInAvailable}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-sm font-semibold text-ink-950 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <GithubMark className="h-4 w-4" /> Sign in
              </button>
            </div>
          )}
        </Panel>
        ) : null}
      </div>
    </div>
  );
}
