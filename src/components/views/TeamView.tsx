"use client";

import { Heart, Users } from "lucide-react";
import { useWorkspace } from "@/data/workspace";
import { EMPLOYEES } from "@/game/data/bots";
import { DECISIONS } from "@/game/data/decisions";
import { formatINR } from "@/game/data/startup";
import { employeesWithQuestions, isOnTeam, payrollOf, personalMood } from "@/game/rules";
import { focusEmployee } from "@/game/runtime";
import { useGame } from "@/game/store";
import { Avatar, GameButton, cx } from "@/components/ui/primitives";
import { ViewHeader } from "./ViewHeader";

/** Your ten department heads: salary, mood and the decisions they've brought you. */
export function TeamView() {
  const ws = useWorkspace();
  const g = useGame();
  const asking = new Set(g.startup ? employeesWithQuestions(g) : []);
  const subtitle = `${EMPLOYEES.length} department heads on a ${formatINR(payrollOf(g))}/month payroll. Walk up to anyone with a "!" in the Office and they'll ask for a decision. The bots run on scripted mock lines for now; each has a seam for an AI brain later.`;
  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <ViewHeader title="Team" subtitle={subtitle} icon={<Users className="h-5 w-5" />} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {EMPLOYEES.map((e) => {
          const dev = ws.team.find((d) => d.id === e.npcId);
          const gone = !isOnTeam(g, e.npcId);
          const mood = personalMood(g, e.npcId);
          const mine = DECISIONS.filter((d) => d.employeeId === e.npcId);
          const answered = mine.filter((d) => g.answered[d.id] !== undefined).length;
          const salary = g.team.salaries[e.npcId] ?? e.salary ?? 0;
          return (
            <section key={e.npcId} className={cx("g-panel flex flex-col p-4", gone && "opacity-60")}>
              <div className="flex items-center gap-3">
                {dev ? <Avatar dev={dev} size={44} ring /> : null}
                <div className="min-w-0 flex-1">
                  <div className="g-title truncate text-lg">
                    {e.name}
                    {asking.has(e.npcId) ? <span className="g-chip ml-2 bg-amber-300 px-1.5 align-middle text-xs font-black text-[#2a2350]">! question</span> : null}
                  </div>
                  <div className="truncate text-xs text-ink-400">{e.role}</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
                <div className="g-well px-1 py-1.5">
                  <div className="text-[10px] text-ink-400">Salary</div>
                  <div className="font-game text-sm font-bold text-ink-100">{gone ? "—" : formatINR(salary)}</div>
                </div>
                <div className="g-well px-1 py-1.5">
                  <div className="text-[10px] text-ink-400">Mood</div>
                  <div className={cx("flex items-center justify-center gap-1 font-game text-sm font-bold", gone ? "text-red-600" : mood >= 70 ? "text-emerald-600" : mood >= 40 ? "text-amber-600" : "text-red-600")}>
                    {gone ? "Quit" : <><Heart className="h-3.5 w-3.5 fill-current" />{mood}</>}
                  </div>
                </div>
                <div className="g-well px-1 py-1.5">
                  <div className="text-[10px] text-ink-400">Decisions</div>
                  <div className="font-game text-sm font-bold text-ink-100">{answered}/{mine.length}</div>
                </div>
              </div>
              {e.workLines?.length ? <p className="mt-2 text-xs italic text-ink-300">&ldquo;{e.workLines[0]}&rdquo;</p> : null}
              <div className="mt-auto pt-3">
                <GameButton tone="stone" size="sm" disabled={gone} onClick={() => focusEmployee(e.npcId)} className="w-full">
                  Find in office
                </GameButton>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
