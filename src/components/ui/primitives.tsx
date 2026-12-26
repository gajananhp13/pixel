"use client";

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import {
  CircleCheck,
  CircleDot,
  CircleX,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  GitPullRequestArrow,
  TriangleAlert,
  Bug,
} from "lucide-react";
import type { DevEventType, Severity } from "@/events/types";
import type { Developer } from "@/data/types";
import { renderPortrait } from "@/engine/render/SpriteFactory";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function IconButton({
  label,
  active,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg border text-ink-200 transition",
        active ? "border-brand-500/60 bg-brand-500/20 text-brand-300" : "border-ink-700 bg-ink-850/90 hover:border-ink-500 hover:bg-ink-700 hover:text-white",
        "disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "mock" | "success" | "error" | "info" | "warning" | "brand"; className?: string }) {
  const tones = {
    neutral: "bg-ink-700 text-ink-200 border-ink-600",
    mock: "bg-amber-400/10 text-amber-300 border-amber-400/30",
    success: "bg-emerald-400/10 text-emerald-300 border-emerald-400/30",
    error: "bg-red-400/10 text-red-300 border-red-400/30",
    info: "bg-sky-400/10 text-sky-300 border-sky-400/30",
    warning: "bg-amber-400/10 text-amber-300 border-amber-400/30",
    brand: "bg-brand-500/15 text-brand-300 border-brand-500/30",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide", tones[tone], className)}>{children}</span>;
}

export const SEVERITY_TEXT: Record<Severity, string> = {
  info: "text-sky-300",
  success: "text-emerald-300",
  warning: "text-amber-300",
  error: "text-red-300",
};

export function EventIcon({ type, className = "h-4 w-4" }: { type: DevEventType; className?: string }) {
  switch (type) {
    case "commit_pushed":
      return <GitCommitHorizontal className={cx(className, "text-sky-300")} />;
    case "pr_opened":
      return <GitPullRequest className={cx(className, "text-sky-300")} />;
    case "pr_approved":
      return <GitPullRequestArrow className={cx(className, "text-emerald-300")} />;
    case "pr_merged":
      return <GitMerge className={cx(className, "text-brand-300")} />;
    case "merge_conflict":
      return <TriangleAlert className={cx(className, "text-red-300")} />;
    case "issue_created":
      return <Bug className={cx(className, "text-amber-300")} />;
    case "issue_closed":
      return <CircleDot className={cx(className, "text-emerald-300")} />;
    case "ci_success":
      return <CircleCheck className={cx(className, "text-emerald-300")} />;
    case "ci_failure":
      return <CircleX className={cx(className, "text-red-300")} />;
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
      className={cx("relative inline-flex shrink-0 items-end justify-center overflow-hidden rounded-lg bg-ink-700", ring && "ring-2", className)}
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
    <section className={cx("rounded-xl border border-ink-700 bg-ink-850", className)}>
      <header className="flex items-center justify-between gap-2 border-b border-ink-700 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-100">
          {icon}
          {title}
        </h2>
        {actions}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
      <span>
        <span className="block text-sm font-medium text-ink-100">{label}</span>
        {description ? <span className="mt-0.5 block text-xs text-ink-400">{description}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx("relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition", checked ? "bg-brand-500" : "bg-ink-600")}
      >
        <span className={cx("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </label>
  );
}

/** GitHub's mark (lucide-react ships no brand icons). */
export function GithubMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
