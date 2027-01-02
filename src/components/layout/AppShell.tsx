"use client";

import { useEffect } from "react";
import { AlertTriangle, Loader2, RotateCw } from "lucide-react";
import { bootstrapRuntime, loadWorkspace } from "@/runtime/bootstrap";
import { useApp } from "@/store/appStore";
import { usePortfolio } from "@/portfolio/store";
import { TopBar } from "./TopBar";
import { PixelWorld } from "@/components/world/PixelWorld";
import { NotificationSystem } from "@/components/panels/NotificationSystem";
import { WelcomeScreen } from "@/components/portfolio/WelcomeScreen";
import { QuickPortfolio } from "@/components/portfolio/QuickPortfolio";

/**
 * Gajanan Patange · Portfolio shell: top navigation, the office world (always mounted so the
 * office keeps living), the welcome screen and the quick portfolio overlay.
 * The founder-game views (Startup, Journal, Team, Replay) remain in the
 * codebase but are not part of the portfolio navigation.
 */
export function AppShell() {
  const status = useApp((s) => s.workspaceStatus);
  const error = useApp((s) => s.workspaceError);
  const worldKey = useApp((s) => s.worldKey);
  const phase = usePortfolio((s) => s.phase);

  useEffect(() => {
    useApp.getState().setActivityPanelOpen(false);
    useApp.getState().setView("world");
    bootstrapRuntime();
  }, []);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-950">
      <TopBar />
      <div className="relative flex min-h-0 flex-1">
        <main className="relative min-w-0 flex-1">
          <div className={phase === "quick" ? "hidden" : "absolute inset-0"} aria-hidden={phase !== "office"}>
            {status === "ready" ? <PixelWorld key={worldKey} /> : null}
          </div>
          {status === "loading" ? (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-ink-950 text-sm text-ink-300">
              <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
              Opening Gajanan's portfolio…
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
          {phase === "welcome" ? <WelcomeScreen /> : null}
          {phase === "quick" ? <QuickPortfolio /> : null}
          <NotificationSystem />
        </main>
      </div>
    </div>
  );
}
