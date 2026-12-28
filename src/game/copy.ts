/**
 * Central product copy for Solo Founder Simulator.
 * Change the concept's wording here instead of inside components.
 */

export const BRAND = {
  product: "Solo Founder Simulator",
  tagline: "Everyone wants to be a founder. Until ten people need an answer from you.",
  shortTagline: "30 days. Ten people. Every decision is yours.",
  /** Shown before the player names their startup. */
  company: "Your Startup",
  companyShort: "Founder HQ",
  orgSlug: "founder-hq",
  sign: "FOUNDER HQ",
  description: "A pixel-art founder decision game. Your ten department heads stop you with questions; your answers decide whether the company survives 30 days.",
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
  branchTitle: "▶ STRATEGY",
  activityTitle: "FOUNDER LOG",
  activityLive: "LIVE",
  activityEmpty: "nothing logged yet…",
  noticesTitle: (open: number) => `FEEDBACK · ${open} pinned`,
  pipelineTitle: "HOSTING",
  pipelineDown: "DOWN",
  pipelineUp: "UP",
  pipelineIdle: "not set up",
  reviewTitle: "DASHBOARD",
  reviewEmpty: "Ship. Sell. Sleep.",
  reviewPrefix: "FEAT",
  mergeShort: "shipped",
  conflictShort: "stuck",
  noRuns: "No checks yet",
};

/** Ambient lines the bots say while wandering the office. */
export const CHAT_LINES = [
  "Have you talked to a user today?",
  "Runway check?",
  "Ship it!",
  "Is this a feature or a bug?",
  "Pricing is a feature.",
  "Do things that don't scale.",
  "My context window is full.",
  "Who moved the whiteboard?",
  "Retention > vanity metrics.",
  "Beep. Growth hack detected.",
];

export const COFFEE_LINES = ["Chai ☕ loading…", "One more chai!", "Caffeine = runway", "2-minute break"];

export const PLAYER_ID = "player";
export const PLAYER_DESK = "desk-b3";
