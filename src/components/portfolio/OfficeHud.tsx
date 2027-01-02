"use client";

import { useEffect, useState } from "react";
import { Compass, MapPin } from "lucide-react";
import { GUIDE } from "@/portfolio/office";
import { ROOMS_CONFIG } from "@/portfolio/office";
import { openPanel } from "@/portfolio/runtime";
import { usePortfolio } from "@/portfolio/store";
import { cx } from "@/components/ui/primitives";

/** Send a key to the world exactly as the keyboard would (used by touch controls). */
export function pressWorldKey(key: string, down: boolean) {
  window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { key }));
}

function Kbd({ children }: { children: string }) {
  return <kbd className="g-key">{children}</kbd>;
}

/** Location, exploration progress, the "[E] …" prompt and the control hints. */
export function OfficeHud() {
  const phase = usePortfolio((s) => s.phase);
  const prompt = usePortfolio((s) => s.prompt);
  const location = usePortfolio((s) => s.location);
  const visited = usePortfolio((s) => s.visited);
  const panel = usePortfolio((s) => s.panel);
  if (phase !== "office") return null;
  const explored = GUIDE.filter((g) => visited.includes(g.panel)).length;

  return (
    <>
      <div className="pointer-events-none absolute left-2 top-2 z-20 flex flex-col items-start gap-1">
        <span className="g-chip px-2 py-0.5 text-[10px] font-bold">
          <MapPin className="h-3 w-3 text-brand-600" />
          {location ? ROOMS_CONFIG[location].name : "Corridor"}
        </span>
        <button type="button" onClick={() => openPanel({ id: "guide" })} className="g-chip pointer-events-auto px-2 py-0.5 text-[10px] font-bold hover:brightness-95" title="Open the visitor guide">
          <Compass className="h-3 w-3 text-amber-600" />
          {explored}/{GUIDE.length} explored
          <span className="ml-1 flex gap-0.5" aria-hidden>
            {GUIDE.map((g) => (
              <span key={g.panel} className={cx("h-1.5 w-1 rounded-[1px] border border-[#2a2350]", visited.includes(g.panel) ? "bg-emerald-400" : "bg-ink-900")} />
            ))}
          </span>
        </button>
      </div>

      {panel ? null : prompt ? (
        <button
          type="button"
          onClick={() => {
            pressWorldKey("e", true);
            pressWorldKey("e", false);
          }}
          className="g-chip animate-pop absolute bottom-[60px] left-1/2 z-20 -translate-x-1/2 gap-1.5 whitespace-nowrap px-2.5 py-1 text-xs font-bold [@media(pointer:coarse)]:bottom-[172px]"
        >
          <kbd className="g-key on-paper bg-amber-300">E</kbd> {prompt}
        </button>
      ) : (
        <div className="g-chip pointer-events-none absolute bottom-[60px] left-1/2 z-10 hidden -translate-x-1/2 gap-3 px-3 py-1 text-[10px] [@media(pointer:fine)]:flex">
          <span className="flex items-center gap-1">
            <Kbd>W</Kbd>
            <Kbd>A</Kbd>
            <Kbd>S</Kbd>
            <Kbd>D</Kbd> <span className="ml-1">Walk</span>
          </span>
          <span className="flex items-center gap-1">
            <Kbd>⇧</Kbd> <span className="ml-1">Run</span>
          </span>
          <span className="flex items-center gap-1">
            <Kbd>E</Kbd> <span className="ml-1">Interact</span>
          </span>
          <span className="flex items-center gap-1">
            <Kbd>Esc</Kbd> <span className="ml-1">Close</span>
          </span>
        </div>
      )}
      <TouchControls />
    </>
  );
}

/** On-screen d-pad and E button for phones and tablets. */
function TouchControls() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const update = () => setTouch(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  if (!touch) return null;

  const pad = (key: string, label: string, cls: string) => (
    <button
      type="button"
      aria-label={label}
      className={cx("g-btn g-btn-stone absolute h-10 w-10 touch-none select-none p-0 text-base", cls)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pressWorldKey(key, true);
      }}
      onPointerUp={() => pressWorldKey(key, false)}
      onPointerCancel={() => pressWorldKey(key, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label === "Up" ? "▲" : label === "Down" ? "▼" : label === "Left" ? "◀" : "▶"}
    </button>
  );

  return (
    <>
      <div className="absolute bottom-4 left-4 z-30 h-[7.5rem] w-[7.5rem]">
        {pad("arrowup", "Up", "left-10 top-0")}
        {pad("arrowleft", "Left", "left-0 top-10")}
        {pad("arrowright", "Right", "left-20 top-10")}
        {pad("arrowdown", "Down", "left-10 top-20")}
      </div>
      <button
        type="button"
        aria-label="Interact"
        className="g-btn g-btn-gold absolute bottom-8 right-5 z-30 h-12 w-12 touch-none rounded-full p-0 text-xl"
        onPointerDown={() => pressWorldKey("e", true)}
        onPointerUp={() => pressWorldKey("e", false)}
      >
        E
      </button>
    </>
  );
}
