"use client";

import { CircleCheck, CircleDashed, CircleX, ExternalLink, FolderGit2, GitBranch, GitPullRequest, Bug, Lock, Map, Star } from "lucide-react";
import { devFor, getSnapshot, useWorkspace } from "@/data/workspace";
import { EmptyWorkspace } from "@/components/world/EmptyWorkspace";
import { setRepoScope } from "@/runtime/actions";
import { useApp } from "@/store/appStore";
import { Avatar, Badge, cx, timeAgo, useNow } from "@/components/ui/primitives";
import { ViewHeader } from "./ViewHeader";

const LANG_COLORS: Record<string, string> = { Go: "#00add8", TypeScript: "#3178c6", JavaScript: "#f1e05a", HCL: "#844fba", Python: "#3572a5", Java: "#b07219", Rust: "#dea584" };

export function RepositoriesView() {
  const ws = useWorkspace();
  const repoId = useApp((s) => s.repoId);
  const events = useApp((s) => s.events);
  const setView = useApp((s) => s.setView);
  const now = useNow(15000);
  const dayAgo = Date.now() - 24 * 3600_000;

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <ViewHeader
        title="Repositories"
        subtitle={ws.mode === "mock" ? "Fictional repositories driven by the simulator. Sign in with GitHub to see your own." : `Repositories where the GitHub App is installed and you have access${ws.syncing ? " · syncing…" : ""}.`}
        icon={<FolderGit2 className="h-5 w-5" />}
      />
      {ws.mode === "github" && ws.repos.length === 0 ? <EmptyWorkspace inline /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {ws.repos.map((r) => {
          const snap = getSnapshot(r.id);
          const commits = events.filter((e) => e.repoId === r.id && e.type === "commit_pushed" && Date.parse(e.timestamp) > dayAgo).length;
          const contributors = [...new Set(events.filter((e) => e.repoId === r.id).map((e) => e.actorId))].slice(0, 6);
          const selected = repoId === r.id;
          return (
            <section key={r.id} className={cx("rounded-xl border bg-ink-850 p-4", selected ? "border-brand-500/60" : "border-ink-700")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-1.5 truncate font-semibold text-white">
                    {r.private ? <Lock className="h-3.5 w-3.5 shrink-0 text-ink-400" /> : null}
                    <span className="truncate">{r.fullName}</span>
                    {r.url ? (
                      <a href={r.url} target="_blank" rel="noreferrer" className="text-ink-400 hover:text-white" aria-label="Open on GitHub">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-400">{r.description || "No description"}</p>
                  <div className="mt-2 flex items-center gap-3 text-xs text-ink-400">
                    <span className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLORS[r.language] ?? "#94a3b8" }} />
                      {r.language || "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5" />
                      {r.baseline.stars}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitBranch className="h-3.5 w-3.5" />
                      {snap?.branches.length ?? 0} branches
                    </span>
                  </div>
                </div>
                {snap?.ci.status === "failure" ? (
                  <Badge tone="error">
                    <CircleX className="h-3 w-3" /> CI failing
                  </Badge>
                ) : snap?.ci.status === "success" ? (
                  <Badge tone="success">
                    <CircleCheck className="h-3 w-3" /> CI passing
                  </Badge>
                ) : (
                  <Badge>
                    <CircleDashed className="h-3 w-3" /> No CI runs
                  </Badge>
                )}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-ink-800 py-2">
                  <div className="text-lg font-semibold text-white">{commits}</div>
                  <div className="text-[11px] text-ink-400">commits (24h)</div>
                </div>
                <div className="rounded-lg bg-ink-800 py-2">
                  <div className="text-lg font-semibold text-white">{snap?.pullRequests.length ?? 0}</div>
                  <div className="text-[11px] text-ink-400">open PRs</div>
                </div>
                <div className="rounded-lg bg-ink-800 py-2">
                  <div className="text-lg font-semibold text-white">{snap?.issues.length ?? 0}</div>
                  <div className="text-[11px] text-ink-400">open issues</div>
                </div>
              </div>

              {snap?.ci.status === "failure" ? <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-200">{snap.ci.workflow}: {snap.ci.reason}</p> : null}

              <div className="mt-3 space-y-1">
                {snap?.pullRequests.slice(0, 3).map((pr) => (
                  <div key={pr.number} className="flex items-center gap-2 text-xs">
                    <GitPullRequest className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                    <span className="font-mono text-ink-400">#{pr.number}</span>
                    <span className="min-w-0 flex-1 truncate text-ink-200">{pr.title}</span>
                    <Avatar dev={devFor(pr.authorId)} size={18} />
                    <Badge tone={pr.state === "approved" ? "success" : pr.state === "conflict" ? "error" : "info"}>{pr.state}</Badge>
                  </div>
                ))}
                {snap?.issues.slice(-2).map((i) => (
                  <div key={i.number} className="flex items-center gap-2 text-xs">
                    <Bug className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span className="font-mono text-ink-400">#{i.number}</span>
                    <span className="min-w-0 flex-1 truncate text-ink-200">{i.title}</span>
                    <span className="text-[10px] text-ink-500">{timeAgo(i.openedAt, now)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex -space-x-1.5">
                  {contributors.map((id) => (
                    <Avatar key={id} dev={devFor(id)} size={24} className="ring-2 ring-ink-850" />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRepoScope(r.id);
                    setView("world");
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-brand-500/85 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-500"
                >
                  <Map className="h-3.5 w-3.5" /> View in world
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
