"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./primitives";

/** Minimal popover: a trigger plus a panel that closes on outside click / Escape. */
export function Popover({
  trigger,
  children,
  align = "left",
  side = "bottom",
  className,
  panelClassName,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "left" | "right" | "center";
  side?: "bottom" | "top";
  className?: string;
  panelClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className={cx("relative", className)}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open ? (
        <div
          className={cx(
            "animate-pop absolute z-50 min-w-[220px] rounded-xl border border-ink-600 bg-ink-850 p-1.5 shadow-2xl shadow-black/60",
            side === "bottom" ? "top-full mt-2" : "bottom-full mb-2",
            align === "left" ? "left-0" : align === "right" ? "right-0" : "left-1/2 -translate-x-1/2",
            panelClassName,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

export function MenuItem({ children, onClick, disabled, active, className }: { children: ReactNode; onClick?: () => void; disabled?: boolean; active?: boolean; className?: string }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition",
        active ? "bg-brand-500/15 text-brand-200" : "text-ink-200 hover:bg-ink-700 hover:text-white",
        "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent",
        className,
      )}
    >
      {children}
    </button>
  );
}
