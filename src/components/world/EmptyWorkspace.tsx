"use client";

import { ExternalLink, FolderPlus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useWorkspace } from "@/data/workspace";
import { syncNow } from "@/runtime/actions";
import { cx } from "@/components/ui/primitives";

/** Shown in GitHub mode when the user can see no repositories yet. */
export function EmptyWorkspace({ inline = false }: { inline?: boolean }) {
  const ws = useWorkspace();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className={cx(inline ? "mb-4" : "absolute inset-0 z-20 flex items-center justify-center bg-ink-950/70 p-4 backdrop-blur-[2px]")}>
      <div className="max-w-md rounded-2xl border border-ink-600 bg-ink-900 p-5 shadow-2xl shadow-black/50">
        <div className="mb-2 flex items-center gap-2 text-white">
          <FolderPlus className="h-5 w-5 text-brand-300" />
          <h2 className="font-semibold">No repositories connected yet</h2>
        </div>
        <p className="text-sm text-ink-300">
          You are signed in as <span className="font-semibold text-ink-100">@{ws.user?.login}</span>, but the GitHub App isn&apos;t installed on any repository you can access. Install it on one or more
          repositories, then come back and sync.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {ws.installUrl ? (
            <a href={ws.installUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-400">
              <ExternalLink className="h-4 w-4" /> Install on repositories
            </a>
          ) : null}
          <button type="button" onClick={() => void syncNow().then(setMessage)} className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-3 py-2 text-sm text-ink-100 hover:bg-ink-600">
            <RefreshCw className="h-4 w-4" /> I installed it, sync now
          </button>
        </div>
        {message ? <p className="mt-2 text-xs text-ink-300">{message}</p> : null}
      </div>
    </div>
  );
}
