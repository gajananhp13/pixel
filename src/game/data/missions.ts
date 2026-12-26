/** MOCK DATA — missions and the day-by-day plan. New days are added here, not in screens. */
import type { DayPlan, Mission } from "../types";

const m = (x: Omit<Mission, "status">): Mission => ({ ...x, status: "locked" });

export const MISSIONS: Mission[] = [
  // ---------------------------------------------------------------- Day 1
  m({
    missionId: "m_first_day",
    title: "Your First Day",
    description: "Find your desk, meet your manager and log in to your computer.",
    category: "onboarding",
    objective: "Settle in without getting lost.",
    objectives: [
      { id: "checkin", label: "Check in at Reception", flag: "checked_in" },
      { id: "desk", label: "Find your desk (B3, Work Floor)", flag: "desk_found" },
      { id: "manager", label: "Meet your manager Rakesh", flag: "met_manager" },
      { id: "login", label: "Log in to your computer", flag: "logged_in" },
    ],
    deadline: { day: 1, minute: 18 * 60 },
    successEffects: { productivity: 5, mentalHealth: 5 },
    failureEffects: { bossReputation: -10 },
    reward: "Official ID card (laminated, slightly wrong name)",
  }),
  m({
    missionId: "m_login_bug",
    title: "The Login Button",
    description: "Sharma Sweets' ERP login button does nothing. Rakesh promised the client it's 'a 5 minute fix'.",
    category: "task",
    objective: "Fix it at your computer, then submit it to Rakesh.",
    objectives: [
      { id: "work", label: "Work on the fix at your computer", progress: { key: "login_bug", target: 100 } },
      { id: "submit", label: "Submit the fix to Rakesh", flag: "login_bug_submitted" },
    ],
    deadline: { day: 1, minute: 19 * 60 },
    successEffects: { bossReputation: 10, productivity: 10 },
    failureEffects: { bossReputation: -10, mentalHealth: -5 },
    reward: "Rakesh says 'good' (once)",
  }),
  m({
    missionId: "m_chai",
    title: "Chai Pe Charcha",
    description: "Every real decision at Lala Technologies happens at the chai counter.",
    category: "survival",
    objective: "Take a chai break in the pantry.",
    objectives: [{ id: "chai", label: "Take a chai break", flag: "chai" }],
    deadline: null,
    successEffects: { energy: 5 },
    failureEffects: {},
    reward: "Gossip",
    optional: true,
  }),

  // ---------------------------------------------------------------- Day 2
  m({
    missionId: "m_demo",
    title: "Client Demo Panic",
    description: "Lala Sir promised Sharma Sweets a demo at 4 PM. Nobody told the team until 9:31 AM.",
    category: "task",
    objective: "Attend the meeting, build the demo, get Lala Sir's approval.",
    objectives: [
      { id: "meeting", label: "Attend the status meeting", flag: "meeting_attended" },
      { id: "build", label: "Build the demo at your computer", progress: { key: "demo", target: 100 } },
      { id: "approval", label: "Get Lala Sir's approval", flag: "demo_approved" },
    ],
    deadline: { day: 2, minute: 16 * 60 },
    successEffects: { bossReputation: 15, productivity: 5 },
    failureEffects: { bossReputation: -15, mentalHealth: -10 },
    reward: "Lala Sir mentions you in the WhatsApp group",
  }),
  m({
    missionId: "m_nephew",
    title: "The Nephew Problem",
    description: "Bunty has 'some small work' for you. It is never small.",
    category: "politics",
    objective: "Deal with Bunty's request somehow.",
    objectives: [{ id: "bunty", label: "Handle Bunty's favour", flag: "bunty_handled" }],
    deadline: null,
    successEffects: { mentalHealth: 3 },
    failureEffects: {},
    reward: "Survival",
    optional: true,
  }),

  // ---------------------------------------------------------------- Day 3
  m({
    missionId: "m_salary",
    title: "Salary Day… Maybe",
    description: "It is the salary date. The salary has not heard about it.",
    category: "survival",
    objective: "Ask Accounts and HR what is going on.",
    objectives: [
      { id: "accounts", label: "Ask Iyer Uncle at the Accounts Desk", flag: "asked_accounts_salary" },
      { id: "hr", label: "Ask Neha (HR) about the policy", flag: "asked_hr_policy" },
    ],
    deadline: { day: 3, minute: 18 * 60 + 30 },
    successEffects: { salarySatisfaction: 10 },
    failureEffects: { salarySatisfaction: -10 },
    reward: "50% salary now, 50% 'next week'",
  }),
  m({
    missionId: "m_excel",
    title: "Lala Sir's Excel Report",
    description: "Lala Sir wants 'one small Excel' with every project's status, colour-coded, by evening.",
    category: "task",
    objective: "Build the report at your computer and hand it to Lala Sir.",
    objectives: [
      { id: "build", label: "Prepare the Excel at your computer", progress: { key: "excel", target: 100 } },
      { id: "submit", label: "Submit it in Lala Sir's cabin", flag: "excel_submitted" },
    ],
    deadline: { day: 3, minute: 18 * 60 + 30 },
    successEffects: { bossReputation: 12 },
    failureEffects: { bossReputation: -12 },
    reward: "Lala Sir asks for 'one more column'",
  }),

  // ---------------------------------------------------------------- Repeatable (day 4+)
  m({
    missionId: "r_deploy",
    title: "Saturday Deployment",
    description: "The release is 'just a small deployment'. It is scheduled for the weekend, obviously.",
    category: "task",
    objective: "Prepare the release and get Vikram's sign-off.",
    objectives: [
      { id: "build", label: "Prepare the release at your computer", progress: { key: "deploy", target: 100 } },
      { id: "signoff", label: "Get Vikram (IT) to sign off", flag: "deploy_signed_off" },
    ],
    deadline: { day: 0, minute: 19 * 60 },
    successEffects: { bossReputation: 10, productivity: 5 },
    failureEffects: { bossReputation: -10 },
    reward: "Compensatory off (never approved)",
  }),
  m({
    missionId: "r_client_call",
    title: "The 7 PM Client Call",
    description: "The client is in another timezone. Your evening is now their morning.",
    category: "task",
    objective: "Fix the client's comments and join the evening call.",
    objectives: [
      { id: "fix", label: "Fix the client's comments", progress: { key: "client_fixes", target: 60 } },
      { id: "call", label: "Join the client call in the meeting room (after 5 PM)", flag: "client_call_done" },
    ],
    deadline: { day: 0, minute: 21 * 60 },
    successEffects: { bossReputation: 12 },
    failureEffects: { bossReputation: -12, salarySatisfaction: -5 },
    reward: "'Great job team' email (you are cc'd)",
  }),
  m({
    missionId: "r_appraisal",
    title: "Appraisal Season",
    description: "Write a self-review, then hear what Lala Sir thinks of you. Brace.",
    category: "politics",
    objective: "Submit your self-review to HR and collect Lala Sir's feedback.",
    objectives: [
      { id: "review", label: "Submit your self-review to Neha (HR)", flag: "self_review_submitted" },
      { id: "feedback", label: "Get feedback from Lala Sir", flag: "lala_feedback" },
    ],
    deadline: { day: 0, minute: 19 * 60 },
    successEffects: { salarySatisfaction: 5, bossReputation: 5 },
    failureEffects: { bossReputation: -8 },
    reward: "A 3% hike 'effective next year'",
  }),
];

export const MISSION_BY_ID: Record<string, Mission> = Object.fromEntries(MISSIONS.map((x) => [x.missionId, x]));

export const DAYS: DayPlan[] = [
  {
    day: 1,
    title: "Day 1 · Joining Day",
    objective: "Find your desk, meet Rakesh, log in and finish your first task.",
    missions: ["m_first_day", "m_chai"],
    nextDayPrompt: "Tomorrow: Lala Sir has promised a client something. Nobody knows what.",
  },
  {
    day: 2,
    title: "Day 2 · Client Demo Panic",
    objective: "Survive the surprise demo for Sharma Sweets.",
    missions: ["m_demo", "m_nephew", "m_chai"],
    nextDayPrompt: "Tomorrow is salary day. Probably.",
  },
  {
    day: 3,
    title: "Day 3 · Salary Day… Maybe",
    objective: "Chase your salary and finish Lala Sir's Excel.",
    missions: ["m_salary", "m_excel", "m_chai"],
    nextDayPrompt: "Tomorrow: business as usual. Which is the problem.",
  },
];

/** Missions that rotate from day 4 onward. */
export const REPEATABLE_MISSIONS = ["r_deploy", "r_client_call", "r_appraisal"];

export function dayPlan(day: number): DayPlan {
  const authored = DAYS.find((d) => d.day === day);
  if (authored) return authored;
  const missionId = REPEATABLE_MISSIONS[(day - 4) % REPEATABLE_MISSIONS.length];
  const mission = MISSION_BY_ID[missionId];
  return {
    day,
    title: `Day ${day} · ${mission.title}`,
    objective: mission.objective,
    missions: [missionId, "m_chai"],
    nextDayPrompt: "Tomorrow: another day, another 'urgent' requirement.",
  };
}
