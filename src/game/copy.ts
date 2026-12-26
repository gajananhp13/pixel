/**
 * Central product copy for Lala Office Simulator.
 * Change the concept's wording here instead of inside components.
 */

export const BRAND = {
  product: "Lala Office Simulator",
  tagline: "Survive the week at Lala Technologies",
  company: "Lala Technologies Pvt. Ltd.",
  companyShort: "Lala Technologies",
  orgSlug: "lala-technologies",
  description: "A pixel-art Indian workplace survival game. Explore the office, handle absurd situations and survive the working week.",
};

export const NAV_LABELS = {
  world: "Office Floor",
  repositories: "Projects",
  activity: "Noticeboard",
  team: "Colleagues",
  replay: "CCTV Footage",
  settings: "Settings",
} as const;

export const FEED_LABELS = {
  all: "All",
  commits: "Work",
  prs: "Approvals",
  issues: "Notices",
  ci: "Systems",
} as const;

/** Text painted onto the office boards by the canvas engine. */
export const BOARD_TEXT = {
  branchTitle: "▶ DELIVERY",
  activityTitle: "DAILY UPDATES",
  activityLive: "LIVE",
  activityEmpty: "waiting for gossip…",
  noticesTitle: (open: number) => `NOTICES · ${open} pinned`,
  pipelineTitle: "SERVER STATUS",
  pipelineDown: "DOWN",
  pipelineUp: "UP",
  pipelineIdle: "no checks yet",
  reviewTitle: "LALA SIR'S TV",
  reviewEmpty: "Hard work = success",
  reviewPrefix: "REQ",
  mergeShort: "done",
  conflictShort: "clash",
  noRuns: "No checks yet",
};

/** Ambient lines NPCs say while wandering the office. */
export const CHAT_LINES = [
  "Chai pe chalein?",
  "Sir is coming, look busy!",
  "Lunch at 1:30?",
  "Who broke the printer again?",
  "Salary aaya kya?",
  "Client changed the scope… again.",
  "Bas 5 minute ka kaam hai.",
  "Weekend pe aana padega.",
  "Did you see Bunty's new car?",
  "Meeting ka kya hua?",
];

export const COFFEE_LINES = ["Cutting chai ☕", "Ek aur chai!", "Adrak wali please", "Bas 2 minute break"];

export const PLAYER_ID = "player";
export const PLAYER_DESK = "desk-b3";
