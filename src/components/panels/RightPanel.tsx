"use client";

import { Activity, X } from "lucide-react";
import { useApp } from "@/store/appStore";
import { RepositoryPanel } from "./RepositoryPanel";
import { ActivityFeed } from "./ActivityFeed";

/** Right-hand panel beside the world: repository summary + live activity. */
export function RightPanel() {
  const setOpen = useApp((s) => s.setActivityPanelOpen);
  return (
    <aside className="absolute inset-y-0 right-0 z-30 flex w-[min(340px,100%)] flex-col border-l border-ink-700 bg-ink-900 shadow-2xl shadow-black/50 lg:static lg:z-auto lg:w-[340px] lg:shadow-none" aria-label="Repository activity">
      <RepositoryPanel />
      <div className="flex items-center justify-between px-3 pb-2 pt-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-100">
          <Activity className="h-4 w-4 text-brand-300" /> Live activity
        </h2>
        <button type="button" onClick={() => setOpen(false)} className="rounded-md p-1 text-ink-400 hover:bg-ink-700 hover:text-white lg:hidden" aria-label="Close activity panel">
          <X className="h-4 w-4" />
        </button>
      </div>
      <ActivityFeed className="flex-1" />
    </aside>
  );
}
