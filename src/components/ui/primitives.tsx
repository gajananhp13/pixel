"use client";

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { CircleCheck, ClipboardPen, Hourglass, Pin, Stamp, TriangleAlert, Truck, Wifi, WifiOff } from "lucide-react";
import type { DevEventType, Severity } from "@/events/types";
import type { Developer } from "@/data/types";
import { renderPortrait } from "@/engine/render/SpriteFactory";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export type GameTone = "gold" | "green" | "red" | "blue" | "purple" | "stone";

/** Chunky 3D game button. `tone` picks the colour; it presses down on click. */
export function GameButton({
  tone = "stone",
  size = "md",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: GameTone; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      type="button"
      className={cx("g-btn", `g-btn-${tone}`, size === "sm" ? "h-8 px-2.5 text-xs" : size === "lg" ? "h-12 px-5 text-base" : "h-10 px-4 text-sm", className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  active,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx("g-btn h-7 w-7 shrink-0 !rounded-md p-0", active ? "g-btn-gold" : "g-btn-stone", className)} {...rest}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "mock" | "success" | "error" | "info" | "warning" | "brand"; className?: string }) {
  const tones = {
    neutral: "bg-ink-700 text-ink-100",
    mock: "bg-amber-400 text-amber-950",
    success: "bg-emerald-500 text-emerald-950",
    error: "bg-red-500 text-white",
    info: "bg-sky-400 text-sky-950",
    warning: "bg-amber-400 text-amber-950",
    brand: "bg-brand-500 text-white",
  };
  return (
    <span className={cx("font-game inline-flex items-center gap-1 rounded-md border-2 border-[#2a2350] px-2 py-0.5 text-[11px] font-bold shadow-[inset_0_-2px_0_rgb(0_0_0/0.25)]", tones[tone], className)}>
      {children}
    </span>
  );
}

export const SEVERITY_TEXT: Record<Severity, string> = {
  info: "text-sky-600",
  success: "text-emerald-600",
  warning: "text-amber-700",
  error: "text-red-600",
};

export function EventIcon({ type, className = "h-4 w-4" }: { type: DevEventType; className?: string }) {
  switch (type) {
    case "commit_pushed":
      return <ClipboardPen className={cx(className, "text-sky-600")} />;
    case "pr_opened":
      return <Hourglass className={cx(className, "text-sky-600")} />;
    case "pr_approved":
      return <Stamp className={cx(className, "text-emerald-600")} />;
    case "pr_merged":
      return <Truck className={cx(className, "text-brand-600")} />;
    case "merge_conflict":
      return <TriangleAlert className={cx(className, "text-red-600")} />;
    case "issue_created":
      return <Pin className={cx(className, "text-amber-700")} />;
    case "issue_closed":
      return <CircleCheck className={cx(className, "text-emerald-600")} />;
    case "ci_success":
      return <Wifi className={cx(className, "text-emerald-600")} />;
    case "ci_failure":
      return <WifiOff className={cx(className, "text-red-600")} />;
  }
}

const portraitCache = new Map<string, string>();

export function Avatar({ dev, size = 28, ring = false, className }: { dev?: Developer; size?: number; ring?: boolean; className?: string }) {
  const [src, setSrc] = useState<string | null>(() => (dev ? portraitCache.get(dev.id) ?? null : null));
  useEffect(() => {
    if (!dev) return;
    let url = portraitCache.get(dev.id);
    if (!url) {
      url = renderPortrait(dev.appearance, 3);
      portraitCache.set(dev.id, url);
    }
    setSrc(url);
  }, [dev]);
  return (
    <span
      className={cx("relative inline-flex shrink-0 items-end justify-center overflow-hidden rounded-lg border-2 border-[#2a2350] bg-ink-600", ring && "ring-2", className)}
      style={{ width: size, height: size, ...(ring && dev ? { ["--tw-ring-color" as string]: dev.color } : {}) }}
      title={dev?.name}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={dev?.name ?? ""} className="pixelated h-[115%] w-auto max-w-none translate-y-[6%]" draggable={false} />
      ) : null}
    </span>
  );
}

/** Re-render every `ms` so relative timestamps stay fresh. */
export function useNow(ms = 15000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function timeAgo(iso: string | number, now = Date.now()) {
  const t = typeof iso === "number" ? iso : Date.parse(iso);
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function Panel({ title, icon, actions, children, className }: { title: ReactNode; icon?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("g-panel", className)}>
      <header className="flex items-center justify-between gap-2 px-4 pb-1 pt-3.5">
        <h2 className="g-title flex items-center gap-2 text-base">
          {icon}
          {title}
        </h2>
        {actions}
      </header>
      <div className="p-4 pt-2">{children}</div>
    </section>
  );
}

/** Game switch with ON/OFF printed on the track. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="g-switch">
      <span />
    </button>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span>
        <span className="font-game block text-sm font-semibold text-ink-100">{label}</span>
        {description ? <span className="mt-0.5 block text-xs text-ink-400">{description}</span> : null}
      </span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
