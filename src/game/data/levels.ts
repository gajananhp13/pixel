/**
 * MOCK DATA — the campaign's levels. Each level is a startup stage with tasks;
 * clearing one starts the next. Progress depends on what you do, never on the
 * day number. Day plans only add pacing hints for the 30-day campaign.
 */
import type { DayPlan, Mission } from "../types";
import { CAMPAIGN_DAYS } from "./startup";

export const STAGES = ["Idea", "Building", "MVP ready", "Launched", "Early traction", "Revenue", "Growing", "Sustainable"] as const;
export type Stage = (typeof STAGES)[number];

export const LEVELS: Mission[] = [
  {
    missionId: "l1_idea",
    level: 1,
    title: "Level 1 · Find a real problem",
    description: "An idea is cheap. Find out who has the problem before writing code.",
    category: "level",
    unlocksStage: "Building",
    objective: "Pick an audience, talk to people and get a reality check.",
    objectives: [
      { id: "audience", label: "Decide the target audience (Gargi or the whiteboard)", flag: "audience_set" },
      { id: "interviews", label: "Do 3 user interviews (Gargi, Bhumika's walk-ins, calls)", progress: { key: "interviews", target: 3 } },
      { id: "mentor", label: "Get a reality check (Harsh's budget talk or Guru Bot)", flag: "mentor_idea" },
    ],
    deadline: null,
    status: "locked",
    successEffects: { reputation: 3, energy: 5 },
    failureEffects: {},
    reward: "Stage: Building",
    next: "l2_build",
    giverId: "guru",
  },
  {
    missionId: "l2_build",
    level: 2,
    title: "Level 2 · Build the MVP",
    description: "The smallest thing that solves the problem. Not the app of your dreams.",
    category: "level",
    unlocksStage: "MVP ready",
    objective: "Get the MVP to 100%, choose a price and set up hosting.",
    objectives: [
      { id: "mvp", label: "MVP progress 100% (Arya's scope and sprints, your laptop)", progress: { key: "mvp", target: 100 } },
      { id: "price", label: "Decide pricing with Om (or the whiteboard)", flag: "price_set" },
      { id: "hosting", label: "Decide hosting with Sarthak", flag: "hosting" },
    ],
    deadline: null,
    status: "locked",
    successEffects: { quality: 5, reputation: 2 },
    failureEffects: {},
    reward: "Stage: MVP ready",
    next: "l3_launch",
    giverId: "kodi",
  },
  {
    missionId: "l3_launch",
    level: 3,
    title: "Level 3 · Launch",
    description: "Ship it before you're comfortable. But maybe fix the crash on login first.",
    category: "level",
    unlocksStage: "Launched",
    objective: "Reach decent quality, prepare a launch post and launch.",
    objectives: [
      { id: "quality", label: "Product quality 35+ (Anagha's tests, Vishakha, bug fixes)", metric: { key: "quality", atLeast: 35 } },
      { id: "post", label: "Approve the launch post with Aditya", flag: "launch_post_ready" },
      { id: "launch", label: "Give Aditya the go to launch (or use the kiosk)", flag: "launched" },
    ],
    deadline: null,
    status: "locked",
    successEffects: { reputation: 4 },
    failureEffects: {},
    reward: "Stage: Launched",
    next: "l4_traction",
    giverId: "hype",
  },
  {
    missionId: "l4_traction",
    level: 4,
    title: "Level 4 · Early traction",
    description: "Launch day is over. Now people have to actually use it.",
    category: "level",
    unlocksStage: "Early traction",
    objective: "Grow to 50 users, collect feedback and ship an update.",
    objectives: [
      { id: "users", label: "Reach 50 users", metric: { key: "users", atLeast: 50 } },
      { id: "feedback", label: "Review user feedback twice (Gargi)", progress: { key: "feedback", target: 2 } },
      { id: "update", label: "Ship an update (Anagha or your laptop)", flag: "update_shipped" },
    ],
    deadline: null,
    status: "locked",
    successEffects: { reputation: 4, quality: 2 },
    failureEffects: {},
    reward: "Stage: Early traction",
    next: "l5_revenue",
    giverId: "priya",
  },
  {
    missionId: "l5_revenue",
    level: 5,
    title: "Level 5 · First revenue",
    description: "Users are nice. Paying customers keep the lights on.",
    category: "level",
    unlocksStage: "Revenue",
    objective: "Turn a user into a paying customer.",
    objectives: [
      { id: "customer", label: "Get your first paying customer", metric: { key: "customers", atLeast: 1 } },
      { id: "reputation", label: "Reputation 30+", metric: { key: "reputation", atLeast: 30 } },
    ],
    deadline: null,
    status: "locked",
    successEffects: { energy: 10, reputation: 3 },
    failureEffects: {},
    reward: "Stage: Revenue",
    next: "l6_growth",
    giverId: "munim",
  },
  {
    missionId: "l6_growth",
    level: 6,
    title: "Level 6 · Grow",
    description: "One customer is luck. Twenty-five is a business.",
    category: "level",
    unlocksStage: "Growing",
    objective: "Reach 25 paying customers with a solid product.",
    objectives: [
      { id: "customers", label: "Reach 25 paying customers (Om, Aditya)", metric: { key: "customers", atLeast: 25 } },
      { id: "quality", label: "Product quality 60+", metric: { key: "quality", atLeast: 60 } },
    ],
    deadline: null,
    status: "locked",
    successEffects: { reputation: 5 },
    failureEffects: {},
    reward: "Stage: Growing",
    next: "l7_sustainable",
    giverId: "arjun",
  },
  {
    missionId: "l7_sustainable",
    level: 7,
    title: "Level 7 · Sustainable",
    description: "Real revenue: ₹1 lakh a month and climbing.",
    category: "level",
    unlocksStage: "Sustainable",
    objective: "Reach ₹1,00,000 in monthly revenue.",
    objectives: [{ id: "mrr", label: "Monthly revenue ₹1,00,000+", metric: { key: "mrr", atLeast: 100000 } }],
    deadline: null,
    status: "locked",
    successEffects: { energy: 15, reputation: 8 },
    failureEffects: {},
    reward: "Stage: Sustainable",
    giverId: "guru",
  },
];

export const MISSION_BY_ID: Record<string, Mission> = Object.fromEntries(LEVELS.map((x) => [x.missionId, x]));
export const FIRST_LEVEL = LEVELS[0].missionId;

/** Pacing hints for the 30-day campaign. They suggest, they never script results. */
const BEATS: { from: number; title: string; objective: string }[] = [
  { from: 1, title: "Day one", objective: "Meet your team. Walk up to them: they have questions." },
  { from: 3, title: "Build week", objective: "Is the MVP getting closer, or getting bigger?" },
  { from: 5, title: "Launch window", objective: "Launch when it's good enough, not perfect." },
  { from: 10, title: "Traction check", objective: "Are people using it? Do they come back?" },
  { from: 15, title: "Runway pressure", objective: "Halfway through. Payroll is due whether you sell or not." },
  { from: 20, title: "Money time", objective: "Someone has to pay for this." },
  { from: 25, title: "Big decisions", objective: "Pivot, partner, raise, or grind?" },
  { from: CAMPAIGN_DAYS, title: "Final day", objective: "Make it count. The founder report comes tonight." },
];

export function dayPlan(day: number): DayPlan {
  const beat = [...BEATS].reverse().find((b) => day >= b.from) ?? BEATS[0];
  const left = CAMPAIGN_DAYS - day;
  return {
    day,
    title: `Day ${day} · ${beat.title}`,
    objective: beat.objective,
    nextDayPrompt: left <= 0 ? "That's the campaign. Time for the founder report." : left === 1 ? "Tomorrow is the last day of the campaign." : `${left} days left in the campaign. Salaries are due whether you sell or not.`,
  };
}
