"use client";

import { Bot, Crosshair, X } from "lucide-react";
import type { DevEventType } from "@/events/types";
import type { PoiId, RoomId } from "@/animation/types";
import { POI_BY_ID, ROOM_BY_ID, roomAt } from "@/engine/world/officeLayout";
import { getWorldEngine } from "@/engine/worldRef";
import { devFor, repoShort, useScopedSnapshots } from "@/data/workspace";
import { focusCharacter, focusEvent, triggerEvent } from "@/runtime/actions";
import { useApp } from "@/store/appStore";
import { Avatar, Badge, EventIcon, cx, timeAgo, useNow } from "@/components/ui/primitives";

type Sel = { kind: "poi"; id: PoiId } | { kind: "room"; id: RoomId };

function topic(sel: Sel): "branch" | "activity" | "review" | "issues" | "server" | "people" | "ai" {
  const id = sel.id;
  if (id === "branchBoard") return "branch";
  if (id === "activityBoard") return "activity";
  if (id === "reviewScreen" || id === "reviewTable" || id === "review") return "review";
  if (id === "issueBoard" || id === "meeting" || id === "meetingSofa") return "issues";
  if (id === "serverRacks" || id === "serverConsole" || id === "server") return "server";
  if (id === "aiTerminal") return "ai";
  return "people";
}

const ACTIONS: Record<string, { label: string; type: DevEventType }[]> = {
  branch: [
    { label: "Push a commit", type: "commit_pushed" },
    { label: "Merge a PR", type: "pr_merged" },
  ],
  activity: [{ label: "Push a commit", type: "commit_pushed" }],
  review: [
    { label: "Open a PR", type: "pr_opened" },
    { label: "Approve a PR", type: "pr_approved" },
    { label: "Merge conflict", type: "merge_conflict" },
  ],
  issues: [
    { label: "File an issue", type: "issue_created" },
    { label: "Close an issue", type: "issue_closed" },
  ],
  server: [
    { label: "CI succeeds", type: "ci_success" },
    { label: "CI fails", type: "ci_failure" },
  ],
};

export function LocationCard({ sel, onClose }: { sel: Sel; onClose: () => void }) {
  const repoId = useApp((s) => s.repoId);
  const mode = useApp((s) => s.mode);
  const events = useApp((s) => s.events);
  const statuses = useApp((s) => s.characterStatus);
  const setAssistantOpen = useApp((s) => s.setAssistantOpen);
  const now = useNow(10000);

  const poi = sel.kind === "poi" ? POI_BY_ID[sel.id] : undefined;
  const room = sel.kind === "room" ? ROOM_BY_ID[sel.id] : ROOM_BY_ID[poi!.room];
  const name = poi?.name ?? room.name;
  const description = poi?.description ?? room.description;
  const kind = topic(sel);
  const snapshots = useScopedSnapshots(repoId);
  const inScope = events.filter((e) => repoId === "all" || e.repoId === repoId);

  // who is currently inside this room
  const engine = getWorldEngine();
  const present = engine
    ? engine.characters.characters.filter((c) => roomAt(c.x, c.y)?.id === room.id).map((c) => c.dev)
    : [];

  return (
    <div className="w-[300px]">
      <div className="flex items-start gap-2">
        <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: room.accent }} />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-white">{name}</h3>
          <p className="text-xs text-ink-400">{description}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-ink-400 hover:bg-ink-700 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-1.5 text-xs">
        {kind === "branch" ? (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Latest commits</div>
            {inScope
              .filter((e) => e.type === "commit_pushed" || e.type === "pr_merged")
              .slice(0, 4)
              .map((e) => (
                <button key={e.id} type="button" onClick={() => focusEvent(e)} className="flex w-full items-center gap-2 rounded-md px-1 py-0.5 text-left hover:bg-ink-700">
                  <EventIcon type={e.type} className="h-3.5 w-3.5" />
                  <span className="font-mono text-[11px] text-ink-400">{e.type === "pr_merged" ? `#${e.ref?.number}` : e.ref?.id.slice(0, 7)}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-200">{e.title}</span>
                </button>
              ))}
            <div className="pt-1 text-[11px] font-semibold uppercase tracking-wider text-ink-400">Active branches</div>
            <div className="flex flex-wrap gap-1">
              {snapshots.flatMap((s) => s.branches.slice(1).map((b) => `${s.repoId}:${b}`)).slice(0, 8).map((b) => (
                <Badge key={b} className="normal-case tracking-normal">
                  {b.split(":")[1]}
                </Badge>
              ))}
            </div>
          </>
        ) : null}

        {kind === "activity" ? (
          <>
            {inScope.slice(0, 5).map((e) => (
              <button key={e.id} type="button" onClick={() => focusEvent(e)} className="flex w-full items-center gap-2 rounded-md px-1 py-0.5 text-left hover:bg-ink-700">
                <EventIcon type={e.type} className="h-3.5 w-3.5" />
                <span className="min-w-0 flex-1 truncate text-ink-200">{e.title}</span>
                <span className="text-[10px] text-ink-500">{timeAgo(e.timestamp, now)}</span>
              </button>
            ))}
          </>
        ) : null}

        {kind === "review" ? (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Open pull requests</div>
            {snapshots.flatMap((s) => s.pullRequests).length === 0 ? <p className="text-ink-400">No open PRs.</p> : null}
            {snapshots
              .flatMap((s) => s.pullRequests)
              .slice(0, 5)
              .map((pr) => (
                <div key={`${pr.repoId}-${pr.number}`} className="flex items-center gap-2">
                  <Avatar dev={devFor(pr.authorId)} size={20} />
                  <span className="font-mono text-[11px] text-ink-400">#{pr.number}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-200">{pr.title}</span>
                  <Badge tone={pr.state === "approved" ? "success" : pr.state === "conflict" ? "error" : "info"}>{pr.state}</Badge>
                </div>
              ))}
          </>
        ) : null}

        {kind === "issues" ? (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Open issues ({snapshots.flatMap((s) => s.issues).length})</div>
            {snapshots
              .flatMap((s) => s.issues)
              .slice(-5)
              .reverse()
              .map((i) => (
                <div key={`${i.repoId}-${i.number}`} className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-amber-300">#{i.number}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-200">{i.title}</span>
                  <span className="max-w-[30%] truncate text-[10px] text-ink-500">{repoShort(i.repoId)}</span>
                </div>
              ))}
          </>
        ) : null}

        {kind === "server" ? (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Latest CI/CD run per repository</div>
            {snapshots.map((s) => (
              <div key={s.repoId} className="flex items-center gap-2">
                <span className={cx("h-2 w-2 rounded-full", s.ci.status === "failure" ? "bg-red-400" : s.ci.status === "success" ? "bg-emerald-400" : "bg-ink-500")} />
                <span className="w-28 truncate text-ink-200">{repoShort(s.repoId)}</span>
                <span className={cx("min-w-0 flex-1 truncate", s.ci.status === "failure" ? "text-red-300" : "text-ink-400")}>{s.ci.status === "failure" ? s.ci.reason : s.ci.workflow ?? "No runs yet"}</span>
              </div>
            ))}
          </>
        ) : null}

        {kind === "ai" ? (
          <div className="rounded-lg border border-brand-500/30 bg-brand-500/10 p-2.5 text-ink-200">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-brand-200">
              <Bot className="h-4 w-4" /> AI developer assistant
            </div>
            This terminal is a placeholder. In Phase 3 it becomes a repository-aware assistant that can explain events and investigate failures.
            <button type="button" onClick={() => setAssistantOpen(true)} className="mt-2 block rounded-md bg-brand-500/85 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-500">
              Open assistant panel
            </button>
          </div>
        ) : null}

        <div className="pt-1 text-[11px] font-semibold uppercase tracking-wider text-ink-400">In this room</div>
        {present.length === 0 ? <p className="text-ink-400">Nobody right now.</p> : null}
        <div className="flex flex-wrap gap-1.5">
          {present.map((d) => (
            <button key={d.id} type="button" onClick={() => focusCharacter(d.id)} className="flex items-center gap-1.5 rounded-md bg-ink-800 py-0.5 pl-0.5 pr-2 hover:bg-ink-700" title={statuses[d.id]?.status}>
              <Avatar dev={d} size={20} />
              <span className="text-ink-200">{d.name.split(" ")[0]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => getWorldEngine()?.focusTarget(sel.kind === "poi" ? { kind: "poi", id: sel.id } : { kind: "room", id: sel.id })}
          className="flex items-center gap-1.5 rounded-lg bg-ink-700 px-2.5 py-1.5 text-xs font-medium text-ink-100 hover:bg-ink-600"
        >
          <Crosshair className="h-3.5 w-3.5" /> Focus
        </button>
        {(mode === "mock" ? (ACTIONS[kind] ?? []) : []).map((a) => (
          <button
            key={a.type}
            type="button"
            onClick={() => triggerEvent(a.type)}
            className="rounded-lg bg-brand-500/85 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-500"
            title="Simulate this event (mock)"
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
