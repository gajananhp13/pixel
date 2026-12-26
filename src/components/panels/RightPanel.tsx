"use client";

import { X } from "lucide-react";
import { useApp } from "@/store/appStore";
import { EmployeePanel } from "./EmployeePanel";

/** Right-hand panel beside the world: your stats and today's to-do list. Office updates live on the Noticeboard page. */
export function RightPanel() {
  const setOpen = useApp((s) => s.setActivityPanelOpen);
  return (
    <aside className="absolute inset-y-0 right-0 z-30 flex w-[min(280px,100%)] flex-col border-l border-ink-700 bg-ink-900 shadow-2xl shadow-black/50 lg:static lg:z-auto lg:w-[280px] lg:shadow-none" aria-label="Your status">
      <button type="button" onClick={() => setOpen(false)} className="absolute right-2 top-2 rounded-md p-1 text-ink-400 hover:bg-ink-700 hover:text-white lg:hidden" aria-label="Close status panel">
        <X className="h-4 w-4" />
      </button>
      <EmployeePanel />
    </aside>
  );
}
