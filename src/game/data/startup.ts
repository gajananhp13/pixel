/**
 * MOCK DATA and game constants: the founder's starting position, fictional
 * startup ideas, recurring costs and the money helpers every screen uses.
 */
import type { MetricKey, Startup, StartupIdea, StatKey, Stats } from "../types";
import { EMPLOYEES } from "./bots";

// ---------------------------------------------------------------------------
// Campaign and clock
// ---------------------------------------------------------------------------

export const CAMPAIGN_DAYS = 30;
export const DAY_START_MINUTE = 9 * 60;
/** After this you can "work late" at the laptop. */
export const LATE_MINUTE = 20 * 60;
/** The office closes; the day ends automatically. */
export const HARD_STOP_MINUTE = 23 * 60 + 30;

// ---------------------------------------------------------------------------
// Starting position
// ---------------------------------------------------------------------------

/** Seed round in the bank on Day 1. */
export const STARTING_CASH = 10_00_000;
/** Equity sold in the seed round, %. */
export const SEED_EQUITY = 10;

export const STARTING_STATS: Stats = {
  cash: STARTING_CASH,
  energy: 100,
  quality: 10,
  reputation: 10,
  users: 0,
  customers: 0,
  waitlist: 0,
  revenue: 0,
  morale: 70,
};

/** Stats shown as 0-100 bars; the rest are counts or rupees. */
export const BOUNDED_STATS: StatKey[] = ["energy", "quality", "reputation", "morale"];

export const STAT_LABELS: Record<StatKey, string> = {
  cash: "Cash",
  energy: "Founder energy",
  quality: "Product quality",
  reputation: "Reputation",
  users: "Users",
  customers: "Paying customers",
  waitlist: "Waitlist",
  revenue: "Revenue",
  morale: "Team morale",
};

export const METRIC_LABELS: Record<MetricKey, string> = {
  ...STAT_LABELS,
  mrr: "Monthly revenue",
  monthlyBurn: "Monthly burn",
  runwayDays: "Runway",
  level: "Level",
  mvp: "MVP progress",
};

// ---------------------------------------------------------------------------
// Fictional startup ideas
// ---------------------------------------------------------------------------

export const IDEAS: StartupIdea[] = [
  {
    id: "tiffin",
    name: "TiffinTrack",
    pitch: "Orders, menus and payments for home tiffin services.",
    basePrice: 999,
    competition: 0.35,
    audiences: [
      { id: "homecooks", label: "Home cooks running tiffin services", fit: 0.9, hint: "Home cooks juggle 40 orders on WhatsApp every morning." },
      { id: "students", label: "Hostel students ordering tiffins", fit: 0.5, hint: "Students love it but won't pay much." },
      { id: "offices", label: "Office admins booking team lunches", fit: 0.3, hint: "Office admins already use catering apps." },
    ],
  },
  {
    id: "tuition",
    name: "TuitionPal",
    pitch: "Fees, attendance and parent updates for tuition teachers.",
    basePrice: 799,
    competition: 0.45,
    audiences: [
      { id: "teachers", label: "Independent tuition teachers", fit: 0.85, hint: "Teachers lose hours chasing fee payments." },
      { id: "parents", label: "Parents of school kids", fit: 0.45, hint: "Parents like updates but don't want another app." },
      { id: "schools", label: "Big coaching chains", fit: 0.3, hint: "Chains want custom ERP, not a small app." },
    ],
  },
  {
    id: "kirana",
    name: "KiranaKart",
    pitch: "WhatsApp ordering and credit book for neighbourhood kirana stores.",
    basePrice: 1499,
    competition: 0.55,
    audiences: [
      { id: "kiranas", label: "Kirana store owners", fit: 0.8, hint: "Store owners hate tracking credit in notebooks." },
      { id: "housing", label: "Housing-society residents", fit: 0.5, hint: "Residents want delivery, not a credit book." },
      { id: "distributors", label: "FMCG distributors", fit: 0.35, hint: "Distributors need bulk tools you don't have." },
    ],
  },
  {
    id: "gym",
    name: "GymBuddy AI",
    pitch: "An AI workout planner for busy techies.",
    basePrice: 599,
    competition: 0.8,
    audiences: [
      { id: "techies", label: "Desk-bound software engineers", fit: 0.7, hint: "Engineers want 20-minute plans they can follow." },
      { id: "gymowners", label: "Small gym owners", fit: 0.6, hint: "Gym owners would pay to keep members coming back." },
      { id: "students", label: "College students", fit: 0.35, hint: "Students love free apps. Free." },
    ],
  },
];

export const IDEA_BY_ID: Record<string, StartupIdea> = Object.fromEntries(IDEAS.map((i) => [i.id, i]));

export const STARTUP_NAME_SUGGESTIONS = ["Jugaad Labs", "Chai & Code", "Bootstrap Bros", "Runway Rockets", "Zero To One Pvt Ltd", "Garage Ventures"];

export function newStartup(founderName: string, startupName: string, ideaId: string): Startup {
  return {
    founderName: founderName.trim() || "Founder",
    name: startupName.trim() || IDEA_BY_ID[ideaId]?.name || "Untitled Startup",
    ideaId: IDEA_BY_ID[ideaId] ? ideaId : IDEAS[0].id,
    audienceId: null,
    audienceFit: 0.4,
    price: 0,
    extraBurn: 0,
    hostingFactor: 1,
    launchedOnDay: null,
    equitySold: SEED_EQUITY,
  };
}

// ---------------------------------------------------------------------------
// Money: recurring costs, revenue and runway
// ---------------------------------------------------------------------------

/** Fixed monthly costs, ₹. */
export const BASE_COSTS = [
  { id: "office", label: "Office rent", amount: 60_000 },
  { id: "tools", label: "Laptops, internet & tools", amount: 15_000 },
];

/** Monthly payroll for everyone still on the team, ₹. */
export function payroll(salaries: Record<string, number> | undefined, quit: string[] = []): number {
  return EMPLOYEES.filter((e) => !quit.includes(e.npcId)).reduce((sum, e) => sum + (salaries?.[e.npcId] ?? e.salary ?? 0), 0);
}

/** Hosting: a base fee once set up, plus a little per user. */
export const HOSTING_BASE = 500;
export const HOSTING_PER_USER = 3;

export interface BurnLine {
  label: string;
  amount: number;
}

export function burnBreakdown(stats: Stats, startup: Startup | null, hostingLive: boolean, team?: { salaries: Record<string, number>; quit: string[] }): BurnLine[] {
  const lines: BurnLine[] = [{ label: "Payroll", amount: payroll(team?.salaries, team?.quit) }, ...BASE_COSTS.map((c) => ({ label: c.label, amount: c.amount }))];
  if (hostingLive) lines.push({ label: "Hosting", amount: Math.round((HOSTING_BASE + stats.users * HOSTING_PER_USER) * (startup?.hostingFactor ?? 1)) });
  if (startup && startup.extraBurn > 0) lines.push({ label: "Contractors & extra tools", amount: startup.extraBurn });
  if (startup && startup.extraBurn < 0) lines.push({ label: "Cost cuts", amount: startup.extraBurn });
  return lines;
}

/** Estimated recurring monthly spending, ₹. */
export function monthlyBurn(stats: Stats, startup: Startup | null, hostingLive: boolean, team?: { salaries: Record<string, number>; quit: string[] }): number {
  return Math.max(0, burnBreakdown(stats, startup, hostingLive, team).reduce((sum, l) => sum + l.amount, 0));
}

/** Monthly recurring revenue: paying customers × monthly price. */
export function mrr(stats: Stats, startup: Startup | null): number {
  return Math.round(stats.customers * (startup?.price ?? 0));
}

/**
 * Runway in days: cash ÷ net daily burn, where
 *   net daily burn = (monthly burn − monthly recurring revenue) ÷ 30.
 * Infinity when revenue covers the burn.
 */
export function runwayDays(cash: number, burn: number, revenue: number): number {
  const netDaily = (burn - revenue) / 30;
  if (netDaily <= 0) return Infinity;
  return Math.max(0, Math.floor(cash / netDaily));
}

const INR = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ₹50,000 style. Negative values get a leading minus. */
export function formatINR(amount: number): string {
  const n = Math.round(amount);
  return `${n < 0 ? "−" : ""}₹${INR.format(Math.abs(n))}`;
}

/** Shorter form for tight spaces: ₹1.2L, ₹45k. */
export function formatINRShort(amount: number): string {
  const n = Math.round(amount);
  const a = Math.abs(n);
  const sign = n < 0 ? "−" : "";
  if (a >= 1_00_00_000) return `${sign}₹${(a / 1_00_00_000).toFixed(1)}Cr`;
  if (a >= 1_00_000) return `${sign}₹${(a / 1_00_000).toFixed(1)}L`;
  if (a >= 10_000) return `${sign}₹${Math.round(a / 1000)}k`;
  return formatINR(n);
}

export function formatRunway(days: number): string {
  if (!Number.isFinite(days)) return "Profitable";
  if (days >= 365) return "1 year+";
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function formatCount(n: number): string {
  return INR.format(Math.round(n));
}
