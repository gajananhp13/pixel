"use client";

import { CircleCheck, CircleX, GitBranch, GitCommitHorizontal, GitPullRequest, Bug, Server } from "lucide-react";
import { devFor, repoFor, repoShort, useScopedSnapshots, useWorkspace } from "@/data/workspace";
import { eventMatchesRepo } from "@/runtime/bootstrap";
import { focusTarget } from "@/runtime/actions";
import { useApp } from "@/store/appStore";
import { Avatar, Badge, cx, timeAgo, useNow } from "@/components/ui/primitives";

function Stat({ icon, label, value, tone, onClick }: { icon: React.ReactNode; label: string; value: React.ReactNode; tone?: string; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-start rounded-lg bg-ink-800 px-2.5 py-2 text-left transition hover:bg-ink-700" title={onClick ? `Show ${label.toLowerCase()} in the office` : undefined}>
      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
        {icon}
        {label}
      </span>
      <span className={cx("mt-0.5 text-lg font-semibold leading-tight text-white", tone)}>{value}</span>
    </button>
  );
}

/** Summary of the selected repository (or all of them): PRs, issues, CI, latest commit. */
export function RepositoryPanel() {
  const repoId = useApp((s) => s.repoId);
  const events = useApp((s) => s.events);
  const now = useNow(15000);
  const snaps = useScopedSnapshots(repoId);
  const ws = useWorkspace();
  const repo = repoFor(repoId);

  const prs = snaps.reduce((n, s) => n + s.pullRequests.length, 0);
  const issues = snaps.reduce((n, s) => n + s.issues.length, 0);
  const failing = snaps.filter((s) => s.ci.status === "failure");
  const dayAgo = Date.now() - 24 * 3600_000;
  const commitsToday = events.filter((e) => e.type === "commit_pushed" && eventMatchesRepo(e, repoId) && Date.parse(e.timestamp) > dayAgo).length;
  const last = snaps
    .map((s) => s.lastCommit)
    .filter(Boolean)
    .sort((a, b) => Date.parse(b!.at) - Date.parse(a!.at))[0];
  const lastCi = snaps.filter((s) => s.ci.at).sort((a, b) => Date.parse(b.ci.at!) - Date.parse(a.ci.at!))[0];

  return (
    <div className="border-b border-ink-700 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">{repo ? repo.fullName : `${ws.org} · all repositories`}</div>
          <div className="truncate text-xs text-ink-400">{repo ? [repo.description, repo.language].filter(Boolean).join(" · ") || "No description" : `${ws.repos.length} repositor${ws.repos.length === 1 ? "y" : "ies"}${ws.mode === "mock" ? " in this mock workspace" : ""}`}</div>
        </div>
        {ws.mode === "mock" ? <Badge tone="mock">Mock</Badge> : <Badge tone="success">GitHub</Badge>}
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1.5">
        <Stat icon={<GitCommitHorizontal className="h-3 w-3" />} label="Commits" value={commitsToday} onClick={() => focusTarget({ kind: "poi", id: "branchBoard" })} />
        <Stat icon={<GitPullRequest className="h-3 w-3" />} label="PRs" value={prs} onClick={() => focusTarget({ kind: "room", id: "review" })} />
        <Stat icon={<Bug className="h-3 w-3" />} label="Issues" value={issues} tone={issues > 8 ? "text-amber-300" : undefined} onClick={() => focusTarget({ kind: "poi", id: "issueBoard" })} />
        <Stat
          icon={<Server className="h-3 w-3" />}
          label="CI"
          value={failing.length ? <CircleX className="mt-1 h-5 w-5 text-red-400" /> : <CircleCheck className="mt-1 h-5 w-5 text-emerald-400" />}
          onClick={() => focusTarget({ kind: "room", id: "server" })}
        />
      </div>

      <div className="mt-2.5 space-y-1.5 text-xs">
        {failing.length ? (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-red-200">
            <span className="font-semibold">Deploy status: failing</span> in {failing.map((f) => repoShort(f.repoId)).join(", ")}
            <div className="truncate text-red-300/80">{failing[0].ci.reason}</div>
          </div>
        ) : (
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-emerald-200">
            <span className="font-semibold">{lastCi ? "Deploy status: healthy" : "No CI runs yet"}</span>
            {lastCi ? <span className="text-emerald-300/80"> · {lastCi.ci.workflow} {timeAgo(lastCi.ci.at!, now)}</span> : null}
          </div>
        )}
        {last ? (
          <div className="flex items-center gap-2 text-ink-300">
            <Avatar dev={devFor(last.actorId)} size={18} />
            <span className="font-mono text-[11px] text-ink-400">{last.sha.slice(0, 7)}</span>
            <span className="min-w-0 flex-1 truncate">{last.message}</span>
            <span className="shrink-0 text-[10px] text-ink-500">{timeAgo(last.at, now)}</span>
          </div>
        ) : null}
        {repo ? (
          <div className="flex flex-wrap items-center gap-1 text-ink-400">
            <GitBranch className="h-3 w-3" />
            {snaps[0]?.branches.slice(0, 5).map((b) => (
              <span key={b} className="rounded bg-ink-800 px-1.5 py-px font-mono text-[10.5px] text-ink-300">
                {b}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
