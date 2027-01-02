"use client";

import { Lock, Send, Sparkles, X } from "lucide-react";
import { LEVELS } from "@/game/data/levels";
import { formatINR, formatRunway } from "@/game/data/startup";
import { burnOf, mrrOf, objectiveDone, runwayOf, type GameState } from "@/game/rules";
import { useGame } from "@/game/store";
import { useApp } from "@/store/appStore";
import { Badge } from "@/components/ui/primitives";

const FUTURE_PROMPTS = ["Should I launch now?", "Is my price too low?", "How do I get my first customer?", "Should I raise money?"];

type Tip = { tone: "warn" | "info" | "good"; text: string };

/** Advice from plain rules over the real game state. No AI model yet. */
function adviceFor(g: GameState): Tip[] {
  if (!g.startup) return [{ tone: "info", text: "Start a campaign first. Pick the idea you'd actually use yourself." }];
  const tips: Tip[] = [];
  const runway = runwayOf(g);
  const level = LEVELS.find((l) => g.missions[l.missionId] === "active");
  const nextTask = level?.objectives.find((o) => !objectiveDone(g, o));
  if (nextTask) tips.push({ tone: "info", text: `Next step: ${nextTask.label}.` });
  if (Number.isFinite(runway) && runway < 20) tips.push({ tone: "warn", text: `Runway is ${formatRunway(runway)}. Cut costs, sell harder, or talk to Varma VC Bot.` });
  if (g.stats.energy < 30) tips.push({ tone: "warn", text: `Energy is ${g.stats.energy}. Take a break or end the day early: tired founders make worse work.` });
  if (g.flags.includes("launched") && g.stats.quality < 40) tips.push({ tone: "warn", text: `Quality ${g.stats.quality} means users quietly leave overnight. Fix bugs with Anagha before more marketing.` });
  if (g.flags.includes("launched") && g.stats.users >= 20 && g.stats.customers === 0) tips.push({ tone: "info", text: "Lots of users, nobody paying. Do a sales push or talk to users about what they'd pay for." });
  if ((g.counters.featuresBuilt ?? 0) > (g.counters.userTalks ?? 0) * 2 + 2) tips.push({ tone: "info", text: "You've built more than you've listened. Talk to Gargi, the Customer Bot." });
  if (mrrOf(g) > 0 && mrrOf(g) >= burnOf(g)) tips.push({ tone: "good", text: `Revenue ${formatINR(mrrOf(g))}/month covers your burn. You're default alive.` });
  if (!tips.length) tips.push({ tone: "good", text: "Nothing on fire. Keep shipping and keep talking to users." });
  return tips;
}

/** Guru Bot's advice panel. Rule-based today; the brain seam lets an AI model take over later. */
export function AssistantPanel() {
  const setOpen = useApp((s) => s.setAssistantOpen);
  const g = useGame();
  const tips = adviceFor(g);
  const tone = { warn: "border-amber-400/40 bg-amber-400/10 text-amber-700", info: "border-ink-600 bg-ink-850 text-ink-200", good: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700" } as const;

  return (
    <aside className="absolute inset-y-0 right-0 z-40 flex w-[min(360px,100%)] flex-col border-l-2 border-[#2a2350] bg-ink-900 shadow-2xl shadow-[#2a2350]/20 xl:static xl:z-auto xl:shadow-none" aria-label="Guru Bot advice">
      <div className="flex items-center gap-2 border-b-2 border-[#2a2350] px-3 py-3">
        <span className="g-btn g-btn-purple pointer-events-none h-10 w-10">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="g-title text-lg">Guru Bot</div>
          <div className="text-[11px] text-ink-400">Your mentor. Reads your numbers, not your mind.</div>
        </div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close Guru Bot" className="g-btn g-btn-red h-8 w-8 p-0">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="scroll-slim flex-1 space-y-2 overflow-y-auto p-3">
        {tips.map((t, i) => (
          <p key={i} className={`rounded-xl border-2 p-3 text-sm ${tone[t.tone]}`}>
            {t.text}
          </p>
        ))}
        <div className="pt-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs text-ink-400">
            <Lock className="h-3.5 w-3.5" /> Asking Guru Bot questions comes later
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FUTURE_PROMPTS.map((p) => (
              <Badge key={p} className="opacity-60">
                {p}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-ink-700 p-3">
        <div className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 opacity-60">
          <input disabled placeholder="Chat with Guru Bot (coming with AI bots)" className="min-w-0 flex-1 bg-transparent text-sm text-ink-300 placeholder:text-ink-500 focus:outline-none" aria-label="Message to Guru Bot (disabled)" />
          <Send className="h-4 w-4 text-ink-500" />
        </div>
      </div>
    </aside>
  );
}
