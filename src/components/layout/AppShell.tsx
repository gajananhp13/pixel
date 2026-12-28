"use client";

import { useEffect } from "react";
import { AlertTriangle, Loader2, RotateCw } from "lucide-react";
import { bootstrapRuntime, loadWorkspace } from "@/runtime/bootstrap";
import { useApp } from "@/store/appStore";
import { TopBar } from "./TopBar";
import { MobileNav, Sidebar } from "./Sidebar";
import { PixelWorld } from "@/components/world/PixelWorld";
import { RightPanel } from "@/components/panels/RightPanel";
import { AssistantPanel } from "@/components/panels/AssistantPanel";
import { NotificationSystem } from "@/components/panels/NotificationSystem";
import { RepositoriesView } from "@/components/views/RepositoriesView";
import { ActivityView } from "@/components/views/ActivityView";
import { TeamView } from "@/components/views/TeamView";
import { ReplayView } from "@/components/views/ReplayView";
import { SettingsView } from "@/components/views/SettingsView";

export function AppShell() {
  const view = useApp((s) => s.view);
  const activityPanelOpen = useApp((s) => s.activityPanelOpen);
  const assistantOpen = useApp((s) => s.assistantOpen);
  const status = useApp((s) => s.workspaceStatus);
  const error = useApp((s) => s.workspaceError);
  const worldKey = useApp((s) => s.worldKey);

  useEffect(() => {
    // the activity panel would cover the whole world on small screens
    if (window.innerWidth < 1024) useApp.getState().setActivityPanelOpen(false);
    bootstrapRuntime();
  }, []);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950">
      <TopBar />
      <div className="relative flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative min-w-0 flex-1">
          {/* The world stays mounted so characters keep living while other pages are open. */}
          <div className={view === "world" ? "absolute inset-0" : "hidden"} aria-hidden={view !== "world"}>
            {status === "ready" ? <PixelWorld key={worldKey} /> : null}
          </div>
          {status === "loading" ? (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-ink-950 text-sm text-ink-300">
              <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
              Loading your workspace…
            </div>
          ) : null}
          {status === "error" ? (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink-950 p-4">
              <div className="g-panel max-w-sm p-5 text-center">
                <AlertTriangle className="mx-auto h-6 w-6 text-red-600" />
                <h2 className="mt-2 font-semibold text-ink-100">Couldn&apos;t load the office</h2>
                <p className="mt-1 text-sm text-ink-300">{error}</p>
                <button type="button" onClick={() => void loadWorkspace()} className="g-btn g-btn-green mx-auto mt-4 h-10 px-4 text-sm">
                  <RotateCw className="h-4 w-4" /> Try again
                </button>
              </div>
            </div>
          ) : null}
          {view !== "world" && status === "ready" ? (
            <div className="scroll-slim absolute inset-0 overflow-y-auto">
              {view === "repositories" && <RepositoriesView />}
              {view === "activity" && <ActivityView />}
              {view === "team" && <TeamView />}
              {view === "replay" && <ReplayView />}
              {view === "settings" && <SettingsView />}
            </div>
          ) : null}
          <NotificationSystem />
        </main>
        {view === "world" && activityPanelOpen ? <RightPanel /> : null}
        {assistantOpen ? <AssistantPanel /> : null}
      </div>
      <MobileNav />
    </div>
  );
}
