"use client";

import { X } from "lucide-react";
import { useApp } from "@/store/appStore";
import { FounderPanel } from "./FounderPanel";

/** Right-hand panel beside the world: startup health and the current level's tasks. */
export function RightPanel() {
  const setOpen = useApp((s) => s.setActivityPanelOpen);
  return (
    <aside className="absolute inset-y-0 right-0 z-30 flex w-[min(220px,100%)] flex-col border-l-2 border-[#2a2350] bg-ink-900 shadow-2xl shadow-[#2a2350]/20 lg:static lg:z-auto lg:w-[220px] lg:shadow-none" aria-label="Startup dashboard">
      <button type="button" onClick={() => setOpen(false)} className="g-btn g-btn-red absolute right-2 top-2 z-10 h-7 w-7 p-0 lg:hidden" aria-label="Close dashboard">
        <X className="h-4 w-4" />
      </button>
      <FounderPanel />
    </aside>
  );
}
