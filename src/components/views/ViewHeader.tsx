"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/primitives";
import { useApp } from "@/store/appStore";

/** mock: this page shows repository data, so label where it comes from. */
export function ViewHeader({ title, subtitle, icon, actions, mock = true }: { title: string; subtitle?: string; icon?: ReactNode; actions?: ReactNode; mock?: boolean }) {
  const mode = useApp((s) => s.mode);
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon ? <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/15 text-brand-300">{icon}</span> : null}
        <div>
          <h1 className="flex items-center gap-2 text-lg font-semibold text-white">
            {title}
            {mock ? mode === "github" ? <Badge tone="success">GitHub</Badge> : <Badge tone="mock">Mock data</Badge> : null}
          </h1>
          {subtitle ? <p className="mt-0.5 text-sm text-ink-400">{subtitle}</p> : null}
        </div>
      </div>
      {actions}
    </div>
  );
}
