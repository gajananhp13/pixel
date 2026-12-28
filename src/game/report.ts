/**
 * Founder report: the campaign outcome and founder personality, derived from
 * what actually happened in the run (stats, counters and decisions). Nothing
 * here is random, and nothing is claimed that the state doesn't support.
 */
import type { GameState } from "./rules";
import { burnOf, currentLevel, mrrOf, stageOf } from "./rules";
import { EMPLOYEES, NPC_BY_ID } from "./data/bots";
import { CAMPAIGN_DAYS, IDEA_BY_ID, formatCount, formatINR } from "./data/startup";

export interface FounderReport {
  startupName: string;
  ideaName: string;
  daysSurvived: number;
  finalCash: number;
  users: number;
  customers: number;
  revenue: number;
  mrr: number;
  burned: number;
  stage: string;
  levelsCleared: number;
  investors: number;
  equitySold: number;
  decisionsMade: number;
  teamMorale: number;
  teamLeft: string[];
  outcome: { label: string; text: string };
  personality: { label: string; text: string };
  decisions: string[];
  shareText: string;
}

const c = (s: GameState, k: keyof GameState["counters"]) => s.counters[k] ?? 0;

function outcomeOf(s: GameState): { label: string; text: string } {
  const ending = s.summary?.ending?.kind;
  const features = c(s, "featuresBuilt");
  const talks = c(s, "userTalks");
  const launched = s.flags.includes("launched");
  if (launched && mrrOf(s) >= burnOf(s) && s.stats.customers > 0) {
    return { label: "Profitable Founder", text: `Revenue of ${formatINR(mrrOf(s))}/month covers your ${formatINR(burnOf(s))}/month burn, payroll included. Default alive.` };
  }
  if (ending === "bankrupt") {
    return { label: "Runway Speedrunner", text: `You spent ${formatINR(s.totalSpent)} and ran out of cash on day ${s.day}${s.stats.customers ? ` with ${s.stats.customers} paying customers` : ""}.` };
  }
  if (s.team.quit.length >= 3) return { label: "Revolving Door", text: `${s.team.quit.length} of your ${EMPLOYEES.length} department heads quit. The company survived; the team didn't.` };
  if (ending === "burnout" || !launched) {
    return {
      label: "The Almost Founder",
      text: ending === "burnout" ? "Burnout ended the run before the startup could stand on its own." : `The product never launched. MVP progress reached ${s.progress.mvp ?? 0}%.`,
    };
  }
  if (c(s, "pivots") >= 2) return { label: "Serial Pivotter", text: `${c(s, "pivots")} pivots in ${s.day} days. You know a lot of audiences now.` };
  if (features >= 8 && talks < features / 2) return { label: "The Feature Factory", text: `Built ${features} features, talked to ${talks} users. The product is big; the customer list isn't.` };
  if (c(s, "campaigns") >= 8 && s.stats.customers < 5) return { label: "Marketing Machine", text: `${c(s, "campaigns")} campaigns and ${formatINR(c(s, "adSpend"))} on ads brought ${formatCount(s.stats.users)} users, but only ${s.stats.customers} pay.` };
  if (s.stats.customers >= 5 && talks >= 6) return { label: "Customer Whisperer", text: `${talks} conversations with users turned into ${s.stats.customers} paying customers.` };
  if (s.stats.morale >= 70 && s.team.quit.length === 0) return { label: "The People's Founder", text: `Still standing after ${s.day} days, all ${EMPLOYEES.length} people still on board and morale at ${s.stats.morale}.` };
  return { label: "Seed-Stage Survivor", text: `Still standing after ${s.day} days with ${formatINR(s.stats.cash)} in the bank and ${EMPLOYEES.length - s.team.quit.length} people on payroll.` };
}

function personalityOf(s: GameState): { label: string; text: string } {
  const features = c(s, "featuresBuilt");
  const talks = c(s, "userTalks");
  const scores: { label: string; score: number; text: string }[] = [
    { label: "The Customer Whisperer", score: talks * 3, text: `Talked to ${talks} users. Listened to most of them.` },
    { label: "The Hustler", score: c(s, "salesPushes") * 3 + c(s, "networking") * 2 + c(s, "lateNights"), text: `${c(s, "salesPushes")} sales pushes, ${c(s, "networking")} networking events, ${c(s, "lateNights")} late nights.` },
    { label: "The Engineer", score: features * 2 + c(s, "bugsFixed") + c(s, "botTasks"), text: `${features} features, ${c(s, "bugsFixed")} bugs fixed, ${c(s, "botTasks")} jobs for the bots.` },
    { label: "The Marketing Genius", score: c(s, "campaigns") * 3 + c(s, "adSpend") / 2000, text: `${c(s, "campaigns")} campaigns, ${formatINR(c(s, "adSpend"))} on ads.` },
    { label: "The Overthinker", score: c(s, "experiments") * 3 + c(s, "pitches") + (s.flags.includes("launched") ? 0 : 6), text: `${c(s, "experiments")} experiments${s.flags.includes("launched") ? "" : " and still no launch"}.` },
    { label: "The Serial Pivotter", score: c(s, "pivots") * 7, text: `${c(s, "pivots")} pivots. Every direction, briefly.` },
    { label: "The Feature Factory", score: c(s, "vanityFeatures") * 4 + Math.max(0, features - talks) * 2, text: `Built ${features} features. Forgot to ask what customers wanted.` },
  ];
  const best = scores.reduce((a, b) => (b.score > a.score ? b : a));
  if (best.score <= 0) return { label: "The Hustler", text: "You tried a bit of everything." };
  return { label: best.label, text: best.text };
}

export function buildReport(s: GameState): FounderReport {
  const outcome = outcomeOf(s);
  const personality = personalityOf(s);
  const days = s.summary?.ending?.kind === "campaign" ? CAMPAIGN_DAYS : s.day;
  const name = s.startup?.name ?? "My startup";
  const r: Omit<FounderReport, "shareText"> = {
    startupName: name,
    ideaName: IDEA_BY_ID[s.startup?.ideaId ?? ""]?.name ?? "",
    daysSurvived: days,
    finalCash: s.stats.cash,
    users: s.stats.users,
    customers: s.stats.customers,
    revenue: s.stats.revenue,
    mrr: mrrOf(s),
    burned: s.totalSpent,
    stage: stageOf(s),
    levelsCleared: Math.max(0, currentLevel(s) - 1),
    investors: 1 + (s.flags.includes("raised") ? 1 : 0),
    decisionsMade: Object.keys(s.answered).length,
    teamMorale: s.stats.morale,
    teamLeft: s.team.quit.map((id) => NPC_BY_ID[id]?.name ?? id),
    equitySold: s.startup?.equitySold ?? 0,
    outcome,
    personality,
    decisions: s.decisions.slice(-6).map((d) => `Day ${d.day}: ${d.text}`),
  };
  const shareText = [
    `I ran ${name} for ${days} day${days === 1 ? "" : "s"} with a team of ${EMPLOYEES.length}.`,
    `${r.decisionsMade} decisions · team morale ${r.teamMorale}${r.teamLeft.length ? ` · ${r.teamLeft.length} quit` : ""}`,
    `${formatCount(r.users)} users · ${r.customers} paying customer${r.customers === 1 ? "" : "s"} · ${formatINR(r.revenue)} revenue`,
    `${formatINR(r.burned)} burned`,
    `Founder type: ${personality.label}`,
    personality.text,
    `Outcome: ${outcome.label} · #FounderDecisions`,
  ].join("\n");
  return { ...r, shareText };
}
