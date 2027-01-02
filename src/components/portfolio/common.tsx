"use client";

import { useEffect, type ReactNode } from "react";
import { Briefcase, Download, ExternalLink, Globe, Mail, Rocket } from "lucide-react";
import { RESUME, type LinkItem } from "@/portfolio/content";
import { checkResume } from "@/portfolio/runtime";
import { usePortfolio } from "@/portfolio/store";
import { cx, type GameTone } from "@/components/ui/primitives";

/** Brand marks (lucide no longer ships them). */
export function Github({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export function Linkedin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden>
      <path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854V1.146zm4.943 12.248V6.169H2.542v7.225h2.401zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248-.822 0-1.359.54-1.359 1.248 0 .694.521 1.248 1.327 1.248h.016zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225h2.4z" />
    </svg>
  );
}

const ICONS = { github: Github, linkedin: Linkedin, portfolio: Globe, email: Mail, live: Rocket, resume: Download, other: ExternalLink } as const;
const TONES: Record<LinkItem["kind"], GameTone> = { github: "stone", linkedin: "blue", portfolio: "purple", email: "gold", live: "green", resume: "gold", other: "stone" };

/** A link styled as a game button. External links open in a new tab. */
export function LinkButton({ link, size = "md", className }: { link: LinkItem; size?: "sm" | "md"; className?: string }) {
  const Icon = ICONS[link.kind];
  const external = link.href.startsWith("http");
  return (
    <a
      href={link.href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cx("g-btn", `g-btn-${TONES[link.kind]}`, size === "sm" ? "h-8 px-2.5 text-xs" : "h-10 px-4 text-sm", className)}
    >
      <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      {link.label}
    </a>
  );
}

/**
 * Downloads public/resume.pdf when it exists; otherwise opens the portfolio
 * site, so the button is never a broken link.
 */
export function ResumeButton({ size = "md", className, tone = "gold" }: { size?: "sm" | "md" | "lg"; className?: string; tone?: GameTone }) {
  const available = usePortfolio((s) => s.resumeAvailable);
  useEffect(() => {
    void checkResume();
  }, []);
  const sz = size === "sm" ? "h-7 px-2 text-[11px]" : size === "lg" ? "h-10 px-4 text-sm" : "h-8 px-3 text-xs";
  if (available) {
    return (
      <a href={RESUME.url} download={RESUME.fileName} className={cx("g-btn", `g-btn-${tone}`, sz, className)}>
        <Download className="h-4 w-4" /> Download Resume
      </a>
    );
  }
  return (
    <a href={RESUME.fallback} target="_blank" rel="noopener noreferrer" className={cx("g-btn", `g-btn-${tone}`, sz, className)} title="Resume on my portfolio site">
      <Briefcase className="h-4 w-4" /> Resume
    </a>
  );
}

export function Tag({ children, color, planned }: { children: ReactNode; color?: string; planned?: boolean }) {
  return (
    <span
      className={cx("font-game inline-flex items-center gap-1 rounded-md border-2 px-1.5 py-0.5 text-[11px] font-bold", planned ? "border-dashed border-ink-500 text-ink-400" : "border-[#2a2350] text-ink-100")}
      style={!planned && color ? { background: `color-mix(in oklab, ${color} 28%, var(--color-ink-900))` } : undefined}
    >
      {children}
    </span>
  );
}

export function SectionTitle({ children, kicker }: { children: ReactNode; kicker?: string }) {
  return (
    <div className="mb-2">
      {kicker ? <div className="font-game text-[11px] font-bold uppercase tracking-wider text-brand-600">{kicker}</div> : null}
      <h3 className="g-title text-lg leading-tight">{children}</h3>
    </div>
  );
}

/** Small pixel "screen" used as a project preview (drawn, not a photo). */
export function PixelScreen({ palette, label, className }: { palette: [string, string, string]; label: string; className?: string }) {
  const [bg, a, b] = palette;
  return (
    <div className={cx("relative overflow-hidden rounded-lg border-2 border-[#2a2350] [image-rendering:pixelated]", className)} style={{ background: bg }} aria-hidden>
      <div className="absolute inset-x-0 top-0 flex h-4 items-center gap-1 px-1.5" style={{ background: "rgb(255 255 255 / 0.08)" }}>
        <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
        <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        <span className="font-game ml-auto truncate text-[9px] font-bold text-white/70">{label}</span>
      </div>
      <div className="absolute left-3 right-3 top-7 space-y-1.5">
        <div className="h-2 w-2/3 rounded-sm" style={{ background: a }} />
        <div className="h-1.5 w-full rounded-sm opacity-40" style={{ background: a }} />
        <div className="h-1.5 w-5/6 rounded-sm opacity-40" style={{ background: a }} />
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <div className="h-6 rounded-sm" style={{ background: b, opacity: 0.85 }} />
          <div className="h-6 animate-pulse rounded-sm" style={{ background: a, opacity: 0.6 }} />
          <div className="h-6 rounded-sm" style={{ background: b, opacity: 0.5 }} />
        </div>
      </div>
    </div>
  );
}
