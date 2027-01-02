import { COFFEE_CHAT, OFFICE_CHAT } from "@/portfolio/office";

/**
 * Central product copy for Solo Founder Simulator.
 * Change the concept's wording here instead of inside components.
 */

export const BRAND = {
  product: "Gajanan Patange · Portfolio",
  tagline: "AI engineer who builds and ships real products.",
  shortTagline: "Gajanan Patange · interactive portfolio",
  company: "Gajanan Patange",
  companyShort: "Gajanan's Portfolio",
  orgSlug: "gajanan-portfolio",
  sign: "GAJANAN PATANGE",
  signLine: "Portfolio · AI Engineer",
  description: "Gajanan Patange, Forward Deployed Engineer. An interactive pixel-art portfolio: walk the office to explore projects, experience, skills and photos.",
};

export const NAV_LABELS = {
  world: "Office",
  repositories: "Startup",
  activity: "Journal",
  team: "Team",
  replay: "Replay",
  settings: "Settings",
} as const;

export const FEED_LABELS = {
  all: "All",
  commits: "Product",
  prs: "Reviews",
  issues: "Customers",
  ci: "Hosting",
} as const;

/** Text painted onto the office boards by the canvas engine. */
export const BOARD_TEXT = {
  branchTitle: "▶ ARCHITECTURE",
  activityTitle: "SHIP LOG",
  activityLive: "LIVE",
  activityEmpty: "nothing shipped yet…",
  noticesTitle: (open: number) => `ROADMAP · ${open} tasks`,
  pipelineTitle: "AI · INFRA",
  pipelineDown: "DOWN",
  pipelineUp: "UP",
  pipelineIdle: "booting…",
  reviewTitle: "GAJANAN PATANGE",
  reviewEmpty: "Forward Deployed Engineer",
  reviewPrefix: "PROJ",
  mergeShort: "shipped",
  conflictShort: "stuck",
  noRuns: "No checks yet",
};

/** Ambient lines the bots say while wandering the office. */
export const CHAT_LINES = OFFICE_CHAT;

export const COFFEE_LINES = COFFEE_CHAT;

export const PLAYER_ID = "player";
export const PLAYER_DESK = "desk-b3";
