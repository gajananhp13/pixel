"use client";

import { useState } from "react";
import { Bell, Briefcase, Gamepad2, RotateCcw, Settings, Webhook } from "lucide-react";
import { restartGame, syncWorldWithGame } from "@/game/runtime";
import { useGame } from "@/game/store";
import { mockEventSource } from "@/events/sources/MockEventSource";
import { getWorldEngine } from "@/engine/worldRef";
import { useApp } from "@/store/appStore";
import { Badge, Panel, Toggle } from "@/components/ui/primitives";
import { BRAND } from "@/game/copy";
import { ViewHeader } from "./ViewHeader";

export function SettingsView() {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const [resetDone, setResetDone] = useState(false);
  const player = useGame((g) => g.startup);
  const day = useGame((g) => g.day);
  const [confirmRestart, setConfirmRestart] = useState(false);

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      <ViewHeader title="Settings" subtitle="Saved in this browser." icon={<Settings className="h-5 w-5" />} mock={false} />

      <div className="space-y-4">
        <Panel title="Office" icon={<Gamepad2 className="h-4 w-4 text-brand-600" />}>
          <Toggle checked={settings.showNames} onChange={(v) => setSettings({ showNames: v })} label="Name tags" description="Show names and status above every character." />
          <Toggle checked={settings.showRoomLabels} onChange={(v) => setSettings({ showRoomLabels: v })} label="Room labels" description="Show room names on the floor." />
          <Toggle checked={settings.ambient} onChange={(v) => setSettings({ ambient: v })} label="Office life" description="Bots take chai breaks and wander around the office." />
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
              className="g-btn g-btn-stone h-9 px-3 text-sm"
            >
              <RotateCcw className="h-4 w-4" /> {resetDone ? "Done" : "Reset"}
            </button>
          </div>
        </Panel>

        <Panel title="Office buzz" icon={<Webhook className="h-4 w-4 text-amber-700" />} actions={<Badge tone="mock">Simulated</Badge>}>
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

        <Panel title="Notifications" icon={<Bell className="h-4 w-4 text-sky-600" />}>
          <Toggle checked={settings.toasts} onChange={(v) => setSettings({ toasts: v })} label="Pop-up toasts" description="Show a toast when the bots' office buzz is running. Your founder inbox keeps game messages either way." />
        </Panel>

        <Panel title="Your campaign" icon={<Briefcase className="h-4 w-4 text-brand-600" />} actions={player ? <Badge tone="brand">Day {day}</Badge> : <Badge>Not started</Badge>}>
          <div className="flex items-center justify-between gap-4 py-1">
            <p className="text-xs text-ink-400">
              {player ? `${player.founderName}, founder of ${player.name}. Progress is saved in this browser.` : "No campaign yet. Start one from the Office."}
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
                    className="g-btn g-btn-red h-9 px-3 text-sm"
                  >
                    Shut down
                  </button>
                  <button type="button" onClick={() => setConfirmRestart(false)} className="g-btn g-btn-stone h-9 px-3 text-sm">
                    Cancel
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmRestart(true)} className="g-btn g-btn-red h-9 shrink-0 px-3 text-sm">
                  <RotateCcw className="h-4 w-4" /> Restart campaign
                </button>
              )
            ) : null}
          </div>
        </Panel>
      </div>
    </div>
  );
}
