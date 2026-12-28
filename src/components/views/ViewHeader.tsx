"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/primitives";

/** mock: this page shows company data, so label it as fictional. */
export function ViewHeader({ title, subtitle, icon, actions, mock = true }: { title: string; subtitle?: string; icon?: ReactNode; actions?: ReactNode; mock?: boolean }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon ? <span className="g-btn g-btn-purple pointer-events-none h-11 w-11">{icon}</span> : null}
        <div>
          <h1 className="g-title flex items-center gap-2 text-2xl">
            {title}
            {mock ? <Badge tone="mock">Fictional</Badge> : null}
          </h1>
          {subtitle ? <p className="mt-0.5 text-sm text-ink-400">{subtitle}</p> : null}
        </div>
      </div>
      {actions}
    </div>
  );
}
