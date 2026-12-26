"use client";

import { useEffect, useRef } from "react";
import { getWorldEngine } from "@/engine/worldRef";
import { devFor } from "@/data/workspace";
import { useApp } from "@/store/appStore";
import { DeveloperProfile } from "@/components/panels/DeveloperProfile";
import { LocationCard } from "./LocationCard";

/** Floating card anchored to the selected character, object or room. */
export function SelectionPopup() {
  const selection = useApp((s) => s.selection);
  const setSelection = useApp((s) => s.setSelection);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selection) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const engine = getWorldEngine();
      const el = ref.current;
      if (!engine || !el) return;
      const p = engine.screenPosOf(engine.selectionTarget(selection));
      const parent = el.parentElement;
      if (!p || !parent) return;
      const pw = parent.clientWidth;
      const ph = parent.clientHeight;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      let x = p.x - w / 2;
      let y = p.y - h - 14;
      if (y < 56) y = p.y + 70; // not enough room above: show below the anchor
      x = Math.max(8, Math.min(pw - w - 60, x));
      y = Math.max(56, Math.min(ph - h - 64, y));
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      el.style.opacity = "1";
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [selection]);

  if (!selection) return null;
  const close = () => {
    setSelection(null);
    getWorldEngine()?.select(null);
  };

  return (
    <div ref={ref} className="absolute left-0 top-0 z-20 rounded-xl border border-ink-600 bg-ink-900/95 p-3.5 shadow-2xl shadow-black/60 backdrop-blur" style={{ opacity: 0 }}>
      {selection.kind === "character" && devFor(selection.id) ? (
        <DeveloperProfile dev={devFor(selection.id)!} onClose={close} />
      ) : selection.kind === "poi" || selection.kind === "room" ? (
        <LocationCard sel={selection} onClose={close} />
      ) : null}
    </div>
  );
}
