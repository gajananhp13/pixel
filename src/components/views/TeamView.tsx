"use client";

import { Users } from "lucide-react";
import { repoShort, useWorkspace } from "@/data/workspace";
import { useApp } from "@/store/appStore";
import { Avatar } from "@/components/ui/primitives";
import { DeveloperProfile } from "@/components/panels/DeveloperProfile";
import { ViewHeader } from "./ViewHeader";

export function TeamView() {
  const repoId = useApp((s) => s.repoId);
  const ws = useWorkspace();
  const inScope = (repoIds: string[]) => repoId === "all" || repoIds.includes(repoId);
  const team = ws.team.filter((d) => repoId === "all" || inScope(d.repoIds));
  const seated = new Set(ws.team.map((d) => d.id));
  const others = ws.mode === "github" ? ws.people.filter((d) => !seated.has(d.id) && inScope(d.repoIds)) : [];
  const scope = repoId === "all" ? "" : ` working in ${repoShort(repoId)}`;
  const subtitle =
    ws.mode === "mock"
      ? `${team.length} people at Lala Technologies${scope}. All fictional, all suspiciously familiar.`
      : `${team.length} people${scope} have a desk in the office.`;
  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <ViewHeader title="Colleagues" subtitle={subtitle} icon={<Users className="h-5 w-5" />} />
      {team.length === 0 ? <p className="rounded-xl border border-ink-700 bg-ink-850 py-12 text-center text-sm text-ink-400">Nobody here yet.</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {team.map((d) => (
          <section key={d.id} className="rounded-xl border border-ink-700 bg-ink-850 p-4">
            <DeveloperProfile dev={d} variant="card" />
          </section>
        ))}
      </div>
      {others.length ? (
        <section className="mt-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Also active ({others.length}) · no free desk</h2>
          <div className="flex flex-wrap gap-2">
            {others.map((d) => (
              <span key={d.id} className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-850 py-1 pl-1 pr-2.5 text-sm text-ink-200" title={d.role}>
                <Avatar dev={d} size={22} />
                {d.name}
                {d.isBot ? <span className="text-[10px] uppercase text-ink-500">bot</span> : null}
              </span>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
