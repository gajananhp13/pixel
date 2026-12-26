"use client";

import { ChevronDown, DoorOpen, History, Pause, Play, Radio, Users, Zap, User } from "lucide-react";
import { useGame } from "@/game/store";
import { openExitDoor } from "@/game/runtime";
import { DEV_EVENT_TYPES, EVENT_LABELS } from "@/events/types";
import { devFor, useWorkspace } from "@/data/workspace";
import { rebuildOfficeWithNewTeam } from "@/runtime/bootstrap";
import { useApp } from "@/store/appStore";
import { setSimulationRunning, setSimulationSpeed, triggerEvent } from "@/runtime/actions";
import { Avatar, EventIcon, cx } from "@/components/ui/primitives";
import { MenuItem, Popover } from "@/components/ui/Popover";
import { useState } from "react";

const SPEEDS = [0.5, 1, 2, 4];

/** GitHub mode toolbar: connection state, replay shortcut, and seating new teammates. */
function LiveControls() {
  const connection = useApp((s) => s.connection);
  const teamChanged = useApp((s) => s.teamChanged);
  const setView = useApp((s) => s.setView);
  const lastEvent = useApp((s) => s.events[0]);
  const live = connection === "live";
  return (
    <div className="absolute bottom-3 left-1/2 z-30 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1.5 rounded-xl border border-ink-600 bg-ink-900/92 p-1.5 shadow-xl shadow-black/40 backdrop-blur">
      <span className={cx("flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold", live ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300")} title={lastEvent ? `Last event: ${new Date(lastEvent.timestamp).toLocaleString()}` : undefined}>
        <Radio className={cx("h-4 w-4", live && "animate-pulse")} />
        <span className="hidden sm:inline">{live ? "Live from GitHub" : connection === "connecting" ? "Connecting…" : "Reconnecting…"}</span>
      </span>
      {teamChanged ? (
        <button type="button" onClick={() => void rebuildOfficeWithNewTeam()} className="flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-brand-500/85 px-3 text-sm font-semibold text-white hover:bg-brand-500" title="The most active contributors changed: give the newcomers a desk">
          <Users className="h-4 w-4" /> Seat new teammates
        </button>
      ) : null}
      <button type="button" onClick={() => setView("replay")} className="flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm text-ink-200 hover:bg-ink-800">
        <History className="h-4 w-4" /> <span className="hidden md:inline">Replay history</span>
      </button>
    </div>
  );
}

/** Bottom toolbar: office buzz controls, office drama and ending the workday. */
export function EventControls() {
  const mode = useApp((s) => s.mode);
  return mode === "github" ? <LiveControls /> : <MockControls />;
}

function MockControls() {
  const ws = useWorkspace();
  const running = useApp((s) => s.simulation.running);
  const speed = useApp((s) => s.simulation.speed);
  const [actorId, setActorId] = useState<string>("");
  const actor = actorId ? devFor(actorId) : undefined;
  const phase = useGame((g) => g.phase);
  const pending = useGame((g) => g.pendingEvent);
  const colleagues = ws.team.filter((d) => !d.isPlayer && d.repoIds.length > 0);

  return (
    <div className="absolute bottom-3 left-1/2 z-30 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1.5 rounded-xl border border-ink-600 bg-ink-900/92 p-1.5 shadow-xl shadow-black/40 backdrop-blur">
      <button
        type="button"
        onClick={() => setSimulationRunning(!running)}
        className={cx(
          "flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition",
          running ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25" : "bg-ink-700 text-ink-100 hover:bg-ink-600",
        )}
        title={running ? "Pause the office buzz (colleagues stop generating updates)" : "Resume the office buzz"}
      >
        {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        <span className="hidden md:inline">{running ? "Buzz on" : "Buzz off"}</span>
      </button>

      <div className="hidden items-center rounded-lg bg-ink-800 p-0.5 sm:flex" role="group" aria-label="Simulation speed">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSimulationSpeed(s)}
            className={cx("h-8 rounded-md px-2 text-xs font-semibold transition", speed === s ? "bg-ink-600 text-white" : "text-ink-400 hover:text-ink-200")}
            title={`Office drama ${s}x as often`}
          >
            {s}x
          </button>
        ))}
      </div>

      <div className="mx-0.5 h-6 w-px bg-ink-700" />

      <Popover
        side="top"
        align="center"
        panelClassName="w-72"
        trigger={({ toggle, open }) => (
          <button
            type="button"
            onClick={toggle}
            className={cx("flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-white transition", open ? "bg-brand-500" : "bg-brand-500/85 hover:bg-brand-500")}
          >
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">Stir up drama</span>
            <ChevronDown className="h-4 w-4 opacity-70" />
          </button>
        )}
      >
        {(close) => (
          <div>
            <div className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
              Office happening {actor ? `starring ${actor.name.split(" ")[0]}` : "(random colleague)"}
            </div>
            {DEV_EVENT_TYPES.map((t) => (
              <MenuItem
                key={t}
                onClick={() => {
                  triggerEvent(t, actorId || undefined);
                  close();
                }}
              >
                <EventIcon type={t} />
                <span className="flex-1">{EVENT_LABELS[t]}</span>
              </MenuItem>
            ))}
          </div>
        )}
      </Popover>

      <Popover
        side="top"
        align="right"
        panelClassName="w-60"
        trigger={({ toggle, open }) => (
          <button
            type="button"
            onClick={toggle}
            className={cx("flex h-9 items-center gap-2 rounded-lg px-2 text-sm transition", open ? "bg-ink-700" : "hover:bg-ink-800")}
            title="Who triggers the event"
          >
            {actor ? <Avatar dev={actor} size={24} /> : <User className="h-4 w-4 text-ink-300" />}
            <span className="hidden text-ink-200 lg:inline">{actor ? actor.name.split(" ")[0] : "Random"}</span>
            <ChevronDown className="h-4 w-4 text-ink-400" />
          </button>
        )}
      >
        {(close) => (
          <div className="scroll-slim max-h-80 overflow-y-auto">
            <MenuItem
              active={!actorId}
              onClick={() => {
                setActorId("");
                close();
              }}
            >
              <User className="h-4 w-4" /> Random colleague
            </MenuItem>
            {colleagues.map((d) => (
              <MenuItem
                key={d.id}
                active={actorId === d.id}
                onClick={() => {
                  setActorId(d.id);
                  close();
                }}
              >
                <Avatar dev={d} size={24} />
                <span className="flex-1">
                  <span className="block">{d.name}</span>
                  <span className="block text-[11px] text-ink-400">{d.role}</span>
                </span>
              </MenuItem>
            ))}
          </div>
        )}
      </Popover>

      <div className="mx-0.5 h-6 w-px bg-ink-700" />
      <button
        type="button"
        onClick={openExitDoor}
        disabled={phase !== "playing" || !!pending}
        className="flex h-9 items-center gap-2 rounded-lg bg-amber-500/15 px-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
        title="Go to the main door to punch out"
      >
        <DoorOpen className="h-4 w-4" />
        <span className="hidden md:inline">End day</span>
      </button>
    </div>
  );
}
