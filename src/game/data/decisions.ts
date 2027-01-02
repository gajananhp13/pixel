/**
 * MOCK DATA — the questions your department heads stop you with. Walk near an
 * employee who has one and the dialog opens on its own; your answer is the
 * decision. Each question has a free "not now" so you're never stuck.
 *
 * Level-critical questions carry priority 15+ so they come first. An AI brain
 * can later write questions in this same shape.
 */
import type { ActionOutcome, Choice, Cost, Decision } from "../types";
import { formatINR } from "./startup";
import { AUDIENCE_CHOICES, PRICE_CHOICES } from "./interactions";

/** Choice helper: id, label, hint, outcome (minutes default to 20), optional cost. */
function c(id: string, label: string, hint: string, outcome: Omit<ActionOutcome, "minutes"> & { minutes?: number }, cost?: Cost): Choice {
  return { id, label, hint, cost, outcome: { minutes: 20, ...outcome } };
}

/** The free "ask me later" answer every decision carries. */
function later(text = "They nod and head back to their desk."): Choice {
  return { id: "later", label: "Not now, let me think", hint: "Asks again later · morale −2", outcome: { text, effects: { morale: -2 }, defer: true, minutes: 5 } };
}

const LEVEL_IDS = { 1: "l1_idea", 2: "l2_build", 3: "l3_launch", 4: "l4_traction", 5: "l5_revenue", 6: "l6_growth", 7: "l7_sustainable" } as const;

export const DECISIONS: Decision[] = [
  // ───────────────────────────── Arya · Engineering
  {
    id: "k_stack",
    employeeId: "kodi",
    title: "Which tech stack?",
    question: "Before we write a line: boring and proven, or the shiny new framework everyone's tweeting about?",
    priority: 12,
    requires: { maxDay: 6 },
    choices: [
      c("boring", "Boring and proven", "Quality +3", { text: "Arya sighs, then sets up the boring stack. It just works.", effects: { quality: 3 }, relationships: { kodi: -1 }, decision: "Picked a proven tech stack" }),
      c("shiny", "The shiny new one", "MVP +10, quality −3, team morale +4", { text: "The team is thrilled. The docs are… sparse.", effects: { quality: -3, morale: 4 }, progress: { mvp: 10 }, relationships: { kodi: 4 }, decision: "Bet on a new framework" }),
      later(),
    ],
  },
  {
    id: "k_scope",
    employeeId: "kodi",
    title: "How big is the MVP?",
    question: "Boss, what are we building first? A lean MVP we can ship fast, or the full version?",
    priority: 20,
    requires: { missionActive: LEVEL_IDS[2], progressBelow: { mvp: 100 } },
    choices: [
      c("lean", "Lean: one core feature", "MVP +35, quality −2", { text: "Arya deletes half the spec. The plan finally fits on one page.", effects: { quality: -2, morale: 2 }, progress: { mvp: 35 }, relationships: { kodi: 3 }, decision: "Chose a lean MVP" }),
      c("full", `Full version (${formatINR(60000)} in tools and contractors)`, "MVP +25, quality +5", { text: "More screens, more polish, more invoices.", effects: { quality: 5 }, progress: { mvp: 25 }, count: { featuresBuilt: 2 }, decision: "Went for a full-featured MVP" }, { cash: 60000 }),
      later(),
    ],
  },
  {
    id: "k_sprint",
    employeeId: "kodi",
    title: "Sprint plan",
    question: "The MVP isn't done. How hard do we push this week?",
    priority: 16,
    repeatable: true,
    cooldownDays: 1,
    requires: { missionActive: LEVEL_IDS[2], progressBelow: { mvp: 100 } },
    choices: [
      c("crunch", "Crunch: late nights all week", "MVP +25, morale −6", { text: "Pizza boxes pile up. So does the code.", effects: { morale: -6 }, progress: { mvp: 25 }, relationships: { kodi: -3 } }),
      c("steady", "Steady pace", "MVP +12", { text: "Normal hours, normal progress. Nobody cries.", progress: { mvp: 12 } }),
      c("contractor", `Bring in a contractor (${formatINR(40000)})`, "MVP +20", { text: "A contractor joins for a week and clears the backlog.", progress: { mvp: 20 }, count: { contractors: 1 } }, { cash: 40000 }),
      later(),
    ],
  },
  {
    id: "k_copilot",
    employeeId: "kodi",
    title: "AI coding licences",
    question: "AI copilot licences for the whole team? It's a lot of money but we'd move faster.",
    requires: { progressAtLeast: { mvp: 30 } },
    choices: [
      c("buy", `Buy them (${formatINR(25000)})`, "MVP +10, quality +2, morale +3", { text: "The team starts autocompleting entire files.", effects: { quality: 2, morale: 3 }, progress: { mvp: 10 }, relationships: { kodi: 3 } }, { cash: 25000 }),
      c("no", "No, we type our own code", "Morale −2", { text: "Arya mutters something about the stone age.", effects: { morale: -2 }, relationships: { kodi: -2 } }),
      later(),
    ],
  },
  {
    id: "k_offer",
    employeeId: "kodi",
    title: "Arya has another offer",
    question: "Honestly? A big company offered me 40% more. I like it here, but…",
    priority: 14,
    requires: { minDay: 7 },
    choices: [
      c("match", "Give a ₹15,000/month raise", "Payroll +₹15k/month, Arya stays happy", { text: "Arya grins and closes the recruiter's tab.", salary: { kodi: 15000 }, relationships: { kodi: 12 }, effects: { morale: 2 }, decision: "Gave Arya a raise to stay" }),
      c("small", "A ₹5,000 raise and equity talk", "Payroll +₹5k/month", { text: "Arya stays. For now.", salary: { kodi: 5000 }, relationships: { kodi: 3 } }),
      c("no", "We can't afford it right now", "Arya's mood drops a lot", { text: "Arya nods slowly. The team noticed.", relationships: { kodi: -15 }, effects: { morale: -4 }, decision: "Refused Arya's raise" }),
      later(),
    ],
  },
  {
    id: "k_debt",
    employeeId: "kodi",
    title: "Tech debt",
    question: "The codebase is getting messy. Can we spend a few days cleaning it up?",
    repeatable: true,
    cooldownDays: 5,
    requires: { flags: ["launched"] },
    choices: [
      c("refactor", "Yes, clean it up", "Quality +6, users wait a bit", { text: "Three days of refactoring. Everything gets faster.", effects: { quality: 6, morale: 2 }, relationships: { kodi: 3 } }),
      c("features", "No, keep shipping features", "Quality −4, morale −2", { text: "More features on a shakier base.", effects: { quality: -4, morale: -2 }, count: { featuresBuilt: 1 } }),
      later(),
    ],
  },
  {
    id: "k_slowdb",
    employeeId: "kodi",
    title: "The database is slow",
    question: "At peak hours the app crawls. Pay for a bigger database or patch it ourselves tonight?",
    repeatable: true,
    cooldownDays: 6,
    requires: { flags: ["launched"], metrics: { users: { min: 40 } } },
    choices: [
      c("upgrade", "Upgrade the database", "Burn +₹8k/month, quality +4", { text: "Bigger machine, faster queries.", startup: { extraBurnDelta: 8000 }, effects: { quality: 4 } }),
      c("patch", "Patch it tonight", "Quality +2, morale −3", { text: "Indexes added at 1 AM. It's better.", effects: { quality: 2, morale: -3 } }),
      c("ignore", "Ignore it", "Quality −5, reputation −2", { text: "Users complain on social media.", effects: { quality: -5, reputation: -2 } }),
    ],
  },

  // ───────────────────────────── Gargi · Product
  {
    id: "pr_audience",
    employeeId: "priya",
    title: "Who is this for?",
    question: "We can't build for everyone. Who has this problem badly enough to pay?",
    priority: 22,
    requires: { notFlags: ["audience_set"] },
    choices: [...AUDIENCE_CHOICES, later("Gargi pins a blank sticky note on the whiteboard. \"Soon.\"")],
  },
  {
    id: "pr_interviews",
    employeeId: "priya",
    title: "User interviews",
    question: "I can line up interviews with real users this week. How many do we do?",
    priority: 18,
    repeatable: true,
    cooldownDays: 1,
    requires: { missionActive: LEVEL_IDS[1], progressBelow: { interviews: 3 } },
    choices: [
      c("many", `Five calls with incentives (${formatINR(10000)})`, "Interviews +2", { text: "Five users, five gift cards, a notebook full of pain points.", progress: { interviews: 2 }, count: { userTalks: 2 } }, { cash: 10000 }),
      c("few", "Two quick calls", "Interviews +1", { text: "Two honest calls. One gem of an insight.", dynamic: "interview", count: { userTalks: 1 } }),
      later(),
    ],
  },
  {
    id: "pr_roadmap",
    employeeId: "priya",
    title: "Roadmap fight",
    question: "Sales wants dashboards, engineering wants refactors, I want onboarding. You pick.",
    requires: { minDay: 2, progressAtLeast: { mvp: 20 } },
    choices: [
      c("core", "Core problem first", "Quality +3, MVP +5", { text: "Everyone grumbles, then agrees it's right.", effects: { quality: 3 }, progress: { mvp: 5 }, relationships: { priya: 3 } }),
      c("shiny", "The flashy dashboard", "Morale +3, quality −2", { text: "It looks amazing in demos.", effects: { morale: 3, quality: -2 }, count: { vanityFeatures: 1 } }),
      later(),
    ],
  },
  {
    id: "pr_feedback",
    employeeId: "priya",
    title: "User feedback",
    question: "We got a pile of user feedback. Deep dive with me, or should I just summarise it?",
    priority: 15,
    repeatable: true,
    cooldownDays: 1,
    requires: { flags: ["launched"], progressBelow: { feedback: 2 } },
    choices: [
      c("deep", "Deep dive together", "Feedback +1, quality up · 5 energy", { text: "You read every comment. Some hurt. All help.", dynamic: "feedback", minutes: 40 }, { energy: 5 }),
      c("summary", "Send me the summary", "Feedback +1", { text: "Gargi's summary is sharp: three fixes, one feature.", progress: { feedback: 1 } }),
      later(),
    ],
  },
  {
    id: "pr_custom",
    employeeId: "priya",
    title: "Custom feature request",
    question: "A big customer wants a custom feature. They'll bring two friends if we build it.",
    requires: { metrics: { customers: { min: 3 } } },
    choices: [
      c("build", "Build it", "Customers +2, quality −3, morale −2", { text: "The custom feature ships. The codebase gets a weird corner.", effects: { customers: 2, quality: -3, morale: -2 }, decision: "Built a custom feature for a big customer" }),
      c("decline", "Politely decline", "Reputation +1", { text: "They respect the focus. Mostly.", effects: { reputation: 1 }, relationships: { priya: 2 } }),
      later(),
    ],
  },
  {
    id: "pr_pivot",
    employeeId: "priya",
    title: "Should we pivot?",
    question: "Growth is flat. I think a different audience might care more. Pivot?",
    requires: { flags: ["launched", "audience_set"], minDay: 10, metrics: { users: { max: 40 } } },
    choices: [
      c("pivot", "Pivot to a new audience", "−60% users, −40% MVP, new audience", { text: "You wipe the whiteboard clean.", dynamic: "pivot", count: { pivots: 1 }, effects: { morale: -5 }, decision: "Pivoted to a new audience", minutes: 60 }),
      c("stay", "Stay the course", "Morale +2", { text: "\"Okay. Then we sell harder.\"", effects: { morale: 2 } }),
      later(),
    ],
  },

  // ───────────────────────────── Om · Sales
  {
    id: "a_pricing",
    employeeId: "arjun",
    title: "What do we charge?",
    question: "Customers keep asking the price and I keep saying 'soon'. What's the number?",
    priority: 20,
    requires: { notFlags: ["price_set"], progressAtLeast: { mvp: 30 } },
    choices: [...PRICE_CHOICES, later("Om goes back to saying 'it depends'.")],
  },
  {
    id: "a_push",
    employeeId: "arjun",
    title: "Sales push",
    question: "I've got a list of leads. How much do we put behind outreach this week?",
    priority: 14,
    repeatable: true,
    cooldownDays: 1,
    requires: { flags: ["launched", "price_set"] },
    choices: [
      c("big", `Full outreach campaign (${formatINR(25000)})`, "Pitch 10 leads", { text: "Om works the phones all day.", dynamic: "team_sales", count: { salesPushes: 1 }, minutes: 30 }, { cash: 25000 }),
      c("close", "Close one warm lead", "One strong pitch", { text: "Om takes the warmest lead out for chai.", dynamic: "close_sale", count: { salesPushes: 1 } }),
      later(),
    ],
  },
  {
    id: "a_discount",
    employeeId: "arjun",
    title: "Discount request",
    question: "A client will sign today if we give 30% off for a year. Do it?",
    requires: { flags: ["launched", "price_set"], metrics: { users: { min: 10 } } },
    choices: [
      c("yes", "Yes, sign them", "Customers +2", { text: "Two signatures by lunch.", effects: { customers: 2 }, relationships: { arjun: 3 } }),
      c("no", "No discounts", "Reputation +1, Om sulks", { text: "\"Premium brand, got it.\"", effects: { reputation: 1 }, relationships: { arjun: -2 } }),
      later(),
    ],
  },
  {
    id: "a_commission",
    employeeId: "arjun",
    title: "Commission plan",
    question: "Can I get a commission on deals I close? It keeps me hungry.",
    requires: { minDay: 6 },
    choices: [
      c("yes", "Yes, ₹10,000/month bonus pool", "Payroll +₹10k/month", { text: "Om is already dialling.", salary: { arjun: 10000 }, relationships: { arjun: 10 }, decision: "Gave sales a commission plan" }),
      c("no", "Not yet", "Om's mood drops", { text: "\"Okay boss.\" He doesn't sound okay.", relationships: { arjun: -8 } }),
      later(),
    ],
  },
  {
    id: "a_enterprise",
    employeeId: "arjun",
    title: "Enterprise pilot",
    question: "A big company wants a pilot for 5 seats, but they need single sign-on. Worth it?",
    requires: { flags: ["launched"], minDay: 12, metrics: { customers: { min: 3 } } },
    choices: [
      c("yes", "Yes, build SSO for them", "Customers +5, quality −2, morale −4", { text: "Late nights for engineering, a logo for the website.", effects: { customers: 5, quality: -2, morale: -4, reputation: 3 }, decision: "Took an enterprise pilot" }),
      c("no", "Too early for enterprise", "Morale +1", { text: "The team breathes out.", effects: { morale: 1 } }),
      later(),
    ],
  },
  {
    id: "a_partner",
    employeeId: "arjun",
    title: "Reseller partnership",
    question: "A local agency wants to resell us to their clients for a cut. Interested?",
    requires: { flags: ["launched"], minDay: 9 },
    choices: [
      c("yes", "Sign the partnership", "New users from their clients", { text: "Contract signed over filter coffee.", dynamic: "partner", decision: "Signed a reseller partnership" }),
      c("no", "Keep it in-house", "", { text: "Om shrugs. \"Their loss.\"" }),
      later(),
    ],
  },

  // ───────────────────────────── Aditya · Marketing
  {
    id: "h_prelaunch",
    employeeId: "hype",
    title: "Pre-launch buzz",
    question: "Let's build a waitlist before launch! Paid ads or build in public?",
    priority: 10,
    repeatable: true,
    cooldownDays: 2,
    requires: { notFlags: ["launched"], minDay: 2 },
    choices: [
      c("ads", `Paid ads (${formatINR(30000)})`, "Waitlist grows", { text: "Ads go live across three platforms.", dynamic: "ads", count: { campaigns: 1, adSpend: 30000 } }, { cash: 30000 }),
      c("public", "Build in public (free)", "Small waitlist bump", { text: "Aditya posts a behind-the-scenes thread.", dynamic: "build_in_public", count: { campaigns: 1 } }),
      later(),
    ],
  },
  {
    id: "h_post",
    employeeId: "hype",
    title: "The launch post",
    question: "I drafted two launch posts. Honest and clear, or a big clickbait hook?",
    priority: 20,
    requires: { missionActive: LEVEL_IDS[3], notFlags: ["launch_post_ready"] },
    choices: [
      c("honest", "Honest and clear", "Launch post ready, reputation +2", { text: "Short, honest, one clear call to action.", setFlags: ["launch_post_ready"], effects: { reputation: 2 }, relationships: { hype: 2 } }),
      c("hook", "Big clickbait hook", "Launch post ready, waitlist +30, reputation −2", { text: "\"You won't BELIEVE…\" Aditya is delighted.", setFlags: ["launch_post_ready"], effects: { waitlist: 30, reputation: -2 }, relationships: { hype: 4 } }),
      later(),
    ],
  },
  {
    id: "h_launch",
    employeeId: "hype",
    title: "Launch today?",
    question: "MVP's done, servers are up, post is ready. Do we launch TODAY? 🚀",
    priority: 25,
    requires: { missionActive: LEVEL_IDS[3], flags: ["launch_post_ready", "hosting"], notFlags: ["launched"], progressAtLeast: { mvp: 100 }, metrics: { quality: { min: 35 } } },
    choices: [
      c("big", `Big launch with ads (${formatINR(25000)})`, "Launch + extra reach · 10 energy", { text: "Countdown in the office. Everyone cheers.", dynamic: "launch", effects: { morale: 6, users: 20 }, decision: "Launched the product with a big push", minutes: 60, pose: "cheer", emote: "star" }, { cash: 25000, energy: 10 }),
      c("soft", "Soft launch", "Launch quietly · 5 energy", { text: "You flip the switch. A few people notice.", dynamic: "launch", effects: { morale: 3 }, decision: "Soft-launched the product", minutes: 45, pose: "cheer", emote: "star" }, { energy: 5 }),
      later("Aditya deflates a little. \"Tomorrow, then?\""),
    ],
  },
  {
    id: "h_campaign",
    employeeId: "hype",
    title: "Marketing budget",
    question: "How much do we spend on marketing this week?",
    priority: 12,
    repeatable: true,
    cooldownDays: 2,
    requires: { flags: ["launched"] },
    choices: [
      c("big", `Big campaign (${formatINR(60000)})`, "Huge reach", { text: "Billboards on the internet.", dynamic: "big_campaign", count: { campaigns: 1, adSpend: 60000 } }, { cash: 60000 }),
      c("medium", `Targeted ads (${formatINR(20000)})`, "Good reach", { text: "Ads aimed squarely at your audience.", dynamic: "ads", count: { campaigns: 1, adSpend: 20000 } }, { cash: 20000 }),
      c("organic", "Organic posts only", "Small reach", { text: "A clever post. Some likes.", dynamic: "social_post", count: { campaigns: 1 } }),
      later(),
    ],
  },
  {
    id: "h_influencer",
    employeeId: "hype",
    title: "Influencer deal",
    question: "A big creator will feature us for ₹80k. It's a gamble but it could blow up!",
    requires: { flags: ["launched"], minDay: 8 },
    choices: [
      c("yes", `Do it (${formatINR(80000)})`, "Massive reach if the product holds up", { text: "The video drops at 7 PM.", dynamic: "influencer", count: { campaigns: 1, adSpend: 80000 }, decision: "Paid for an influencer feature" }, { cash: 80000 }),
      c("no", "Too risky", "", { text: "Aditya sighs dramatically." }),
      later(),
    ],
  },
  {
    id: "h_expo",
    employeeId: "hype",
    title: "Startup expo booth",
    question: "There's a startup expo next week. A booth costs ₹1 lakh. Lots of eyeballs!",
    requires: { minDay: 10 },
    choices: [
      c("yes", `Book the booth (${formatINR(100000)})`, "Reputation +6, big reach", { text: "Your booth has the best stickers.", dynamic: "big_campaign", effects: { reputation: 6, morale: 3 }, decision: "Exhibited at a startup expo", minutes: 60 }, { cash: 100000 }),
      c("no", "Skip it", "", { text: "Aditya will post about other people's booths instead." }),
      later(),
    ],
  },

  // ───────────────────────────── Vishakha · Design
  {
    id: "p_brand",
    employeeId: "pixel",
    title: "Brand identity",
    question: "We need a look. Quick template, or a proper brand identity?",
    requires: { maxDay: 10 },
    choices: [
      c("custom", `Proper identity (${formatINR(35000)})`, "Reputation +4, quality +2", { text: "A logo you'd actually put on a T-shirt.", effects: { reputation: 4, quality: 2 }, relationships: { pixel: 4 } }, { cash: 35000 }),
      c("template", "A template is fine", "Quality +1", { text: "Clean. Generic. Fine.", effects: { quality: 1 }, relationships: { pixel: -1 } }),
      later(),
    ],
  },
  {
    id: "p_landing",
    employeeId: "pixel",
    title: "Landing page",
    question: "Let me build a landing page so people can sign up for the waitlist.",
    priority: 11,
    requires: { notFlags: ["landing_page"] },
    choices: [
      c("full", `Polished page (${formatINR(15000)})`, "Waitlist +40, reputation +2", { text: "Vishakha ships a page with one big friendly button.", effects: { waitlist: 40, reputation: 2 }, setFlags: ["landing_page"] }, { cash: 15000 }),
      c("simple", "Simple one-pager", "Waitlist +15", { text: "Plain but it works.", effects: { waitlist: 15 }, setFlags: ["landing_page"] }),
      later(),
    ],
  },
  {
    id: "p_onboarding",
    employeeId: "pixel",
    title: "Onboarding redesign",
    question: "New users get lost on screen two. Can I redo onboarding?",
    requires: { progressAtLeast: { mvp: 40 } },
    choices: [
      c("yes", "Yes, redo it", "Quality +5", { text: "Three screens become one.", effects: { quality: 5 }, relationships: { pixel: 3 } }),
      c("no", "Not now, ship first", "Morale −1", { text: "Vishakha adds it to the 'someday' list.", effects: { morale: -1 } }),
      later(),
    ],
  },
  {
    id: "p_usability",
    employeeId: "pixel",
    title: "Usability test",
    question: "I want to watch 8 real users try the app. It costs a bit but we'll learn so much.",
    requires: { flags: ["launched"] },
    choices: [
      c("yes", `Run it (${formatINR(20000)})`, "Quality +6, feedback +1", { text: "Watching users struggle is humbling.", effects: { quality: 6 }, progress: { feedback: 1 } }, { cash: 20000 }),
      c("no", "Skip it", "", { text: "Vishakha guesses instead." }),
      later(),
    ],
  },
  {
    id: "p_darkmode",
    employeeId: "pixel",
    title: "Dark mode?",
    question: "Users keep asking for dark mode. Do we drop everything for it?",
    requires: { flags: ["launched"], metrics: { users: { min: 25 } } },
    choices: [
      c("yes", "Ship dark mode", "Morale +2, reputation +2", { text: "The internet is pleased.", effects: { morale: 2, reputation: 2 } }),
      c("no", "Focus on the core", "Quality +1", { text: "\"Later\" goes on the roadmap.", effects: { quality: 1 }, relationships: { pixel: -2 } }),
      later(),
    ],
  },
  {
    id: "p_tools",
    employeeId: "pixel",
    title: "Design tool licences",
    question: "The free design tool keeps crashing. Can we get the paid one?",
    requires: { minDay: 3 },
    choices: [
      c("yes", `Buy licences (${formatINR(12000)})`, "Morale +3", { text: "Vishakha hugs the laptop.", effects: { morale: 3 }, relationships: { pixel: 5 } }, { cash: 12000 }),
      c("no", "Make do", "Vishakha's mood drops", { text: "Vishakha saves every 30 seconds now.", relationships: { pixel: -4 } }),
      later(),
    ],
  },

  // ───────────────────────────── Anagha · QA
  {
    id: "b_beta",
    employeeId: "bugsy",
    title: "Closed beta?",
    question: "Let's give the half-built app to 20 friendly users and watch what breaks.",
    requires: { notFlags: ["launched"], progressAtLeast: { mvp: 40 } },
    choices: [
      c("yes", "Run a closed beta", "Quality +4, interviews +1", { text: "Twenty testers, forty bugs. Perfect.", effects: { quality: 4 }, progress: { interviews: 1 } }),
      c("no", "Keep it secret", "", { text: "Anagha tests it alone, again." }),
      later(),
    ],
  },
  {
    id: "b_release",
    employeeId: "bugsy",
    title: "Test before launch",
    question: "Before we launch: full test pass, or a quick smoke test?",
    priority: 18,
    repeatable: true,
    cooldownDays: 1,
    requires: { notFlags: ["launched"], progressAtLeast: { mvp: 60 }, metrics: { quality: { max: 40 } } },
    choices: [
      c("full", "Full test pass", "Quality +8, morale −2", { text: "Two days of clicking everything. Worth it.", effects: { quality: 8, morale: -2 }, count: { bugsFixed: 3 }, minutes: 40 }),
      c("smoke", "Quick smoke test", "Quality +3", { text: "Nothing's on fire. Ship-ish.", effects: { quality: 3 }, count: { bugsFixed: 1 } }),
      later(),
    ],
  },
  {
    id: "b_critical",
    employeeId: "bugsy",
    title: "Critical bug in production!",
    question: "Payments are failing for some users! What do we do?",
    priority: 17,
    repeatable: true,
    cooldownDays: 4,
    requires: { flags: ["launched"], metrics: { users: { min: 15 } } },
    choices: [
      c("hotfix", "Hotfix tonight", "Quality +5, morale −4 · 10 energy", { text: "Fixed by midnight. Everyone's tired.", effects: { quality: 5, morale: -4 }, count: { bugsFixed: 1 }, minutes: 40 }, { energy: 10 }),
      c("rollback", "Roll back the release", "Quality +2, reputation −1", { text: "Back to yesterday's version.", effects: { quality: 2, reputation: -1 } }),
      c("wait", "Fix it next week", "Quality −6, reputation −3", { text: "Angry tweets roll in.", effects: { quality: -6, reputation: -3, customers: -1 } }),
    ],
  },
  {
    id: "b_ship",
    employeeId: "bugsy",
    title: "Ship the update?",
    question: "The fixes from user feedback are tested. Ship the update now?",
    priority: 15,
    requires: { flags: ["launched"], notFlags: ["update_shipped"], progressAtLeast: { feedback: 1 } },
    choices: [
      c("ship", "Ship it", "Update shipped, quality +3", { text: "Release notes go out. Users notice the fixes.", setFlags: ["update_shipped"], effects: { quality: 3, reputation: 1 }, count: { updatesShipped: 1 }, decision: "Shipped the first update" }),
      c("hold", "One more round of tests", "Quality +2", { text: "Anagha finds two more. Good call.", effects: { quality: 2 } }),
      later(),
    ],
  },
  {
    id: "b_automation",
    employeeId: "bugsy",
    title: "Automated tests",
    question: "I'm tired of testing by hand. Can we invest in automated tests?",
    requires: { minDay: 5 },
    choices: [
      c("yes", `Yes (${formatINR(30000)})`, "Quality +6", { text: "A wall of green checkmarks.", effects: { quality: 6 }, relationships: { bugsy: 5 } }, { cash: 30000 }),
      c("no", "Manual is fine", "Anagha's mood drops", { text: "Anagha clicks on, slowly.", relationships: { bugsy: -4 } }),
      later(),
    ],
  },
  {
    id: "b_bash",
    employeeId: "bugsy",
    title: "Team bug bash",
    question: "Friday bug bash with pizza? Everyone hunts bugs, winner gets a trophy.",
    repeatable: true,
    cooldownDays: 6,
    requires: { flags: ["launched"] },
    choices: [
      c("yes", `Pizza's on me (${formatINR(10000)})`, "Quality +7, morale +3", { text: "Chinmayee wins with 14 bugs.", effects: { quality: 7, morale: 3 }, count: { bugsFixed: 4 }, minutes: 60 }, { cash: 10000 }),
      c("no", "No time", "", { text: "Anagha eats the pizza alone. Metaphorically." }),
      later(),
    ],
  },

  // ───────────────────────────── Sarthak · DevOps
  {
    id: "u_hosting",
    employeeId: "uptime",
    title: "Where do we host?",
    question: "Big cloud provider with every bell and whistle, or a cheap server we manage ourselves?",
    priority: 20,
    requires: { missionActive: LEVEL_IDS[2], notFlags: ["hosting"] },
    choices: [
      c("cloud", "Big cloud provider", "Hosting set up, costs ×1.5, quality +3", { text: "Servers spin up in one click.", setFlags: ["hosting"], startup: { hostingFactor: 1.5 }, effects: { quality: 3 }, decision: "Hosted on a big cloud provider" }),
      c("vps", "Cheap self-managed server", "Hosting set up, costs ×0.7, quality −2", { text: "Sarthak configures it by hand. It works. Probably.", setFlags: ["hosting"], startup: { hostingFactor: 0.7 }, effects: { quality: -2 }, decision: "Self-hosted on a cheap server" }),
      later(),
    ],
  },
  {
    id: "u_monitoring",
    employeeId: "uptime",
    title: "Monitoring tools",
    question: "Right now we find out about outages from angry users. Monitoring tools?",
    requires: { flags: ["hosting"] },
    choices: [
      c("yes", "Yes, ₹8,000/month", "Burn +₹8k/month, quality +4", { text: "Dashboards everywhere. Sarthak is calm.", startup: { extraBurnDelta: 8000 }, effects: { quality: 4 }, relationships: { uptime: 4 } }),
      c("no", "We'll manage", "", { text: "Sarthak sets a lot of alarms on their phone." }),
      later(),
    ],
  },
  {
    id: "u_scale",
    employeeId: "uptime",
    title: "Traffic spike",
    question: "Traffic doubled this week. Turn on autoscaling before it falls over?",
    requires: { flags: ["launched"], metrics: { users: { min: 100 } } },
    choices: [
      c("yes", "Autoscale", "Burn +₹15k/month, quality +4", { text: "The servers grow with the traffic.", startup: { extraBurnDelta: 15000 }, effects: { quality: 4 } }),
      c("no", "Hold and pray", "Quality −4, reputation −2", { text: "It falls over at 9 PM.", effects: { quality: -4, reputation: -2 } }),
      later(),
    ],
  },
  {
    id: "u_oncall",
    employeeId: "uptime",
    title: "Who's on call?",
    question: "Somebody needs to be on call at night. Pay an on-call allowance, or will you do it?",
    requires: { flags: ["launched"] },
    choices: [
      c("pay", "On-call allowance, ₹10,000/month", "Burn +₹10k/month, morale +4", { text: "The team rotates nights fairly.", startup: { extraBurnDelta: 10000 }, effects: { morale: 4 } }),
      c("me", "I'll do it myself", "Morale +2 · 10 energy", { text: "Your phone buzzes at 3 AM. Twice.", effects: { morale: 2 } }, { energy: 10 }),
      c("nobody", "Nobody, it's fine", "Quality −3", { text: "Outages wait until morning.", effects: { quality: -3 } }),
    ],
  },
  {
    id: "u_security",
    employeeId: "uptime",
    title: "Security audit",
    question: "We store customer data. A security audit would make me sleep better.",
    requires: { minDay: 7, flags: ["hosting"] },
    choices: [
      c("yes", `Do the audit (${formatINR(45000)})`, "Reputation +4, quality +3", { text: "Two holes found and fixed.", effects: { reputation: 4, quality: 3 }, decision: "Paid for a security audit" }, { cash: 45000 }),
      c("no", "Not yet", "", { text: "Sarthak changes all the passwords anyway." }),
      later(),
    ],
  },
  {
    id: "u_costs",
    employeeId: "uptime",
    title: "Cloud bill review",
    question: "I can trim the cloud bill by cleaning up unused servers. Takes a day of my time.",
    requires: { flags: ["hosting"], notFlags: ["optimised"], metrics: { users: { min: 20 } } },
    choices: [
      c("yes", "Yes, optimise it", "Hosting −40% for good", { text: "One forgotten test server was costing a fortune.", startup: { hostingFactor: 0.6 }, setFlags: ["optimised"], decision: "Cut hosting costs" }),
      c("no", "Not a priority", "", { text: "The bill keeps humming." }),
      later(),
    ],
  },

  // ───────────────────────────── Harsh · Finance
  {
    id: "m_budget",
    employeeId: "munim",
    title: "Monthly budget",
    question: "Boss, before we spend a rupee, a reality check: our seed money lasts about two months at this burn. Spending policy: frugal, balanced or generous?",
    priority: 15,
    requires: { maxDay: 5 },
    choices: [
      c("frugal", "Frugal", "Burn −₹20k/month, morale −4", { text: "No snacks, no cabs, no fancy tools.", startup: { extraBurnDelta: -20000 }, effects: { morale: -4 }, relationships: { munim: 5 }, setFlags: ["mentor_idea"], decision: "Set a frugal budget" }),
      c("balanced", "Balanced", "Morale +1", { text: "Sensible. Harsh approves, quietly.", effects: { morale: 1 }, setFlags: ["mentor_idea"] }),
      c("generous", "Generous", "Burn +₹30k/month, morale +6", { text: "Good snacks, good chairs, good vibes.", startup: { extraBurnDelta: 30000 }, effects: { morale: 6 }, relationships: { munim: -3 }, setFlags: ["mentor_idea"], decision: "Set a generous budget" }),
    ],
  },
  {
    id: "m_gst",
    employeeId: "munim",
    title: "GST filing",
    question: "GST is due. Hire a CA, or do you want to fill the forms yourself?",
    requires: { minDay: 4 },
    choices: [
      c("ca", `Hire a CA (${formatINR(15000)})`, "Done right", { text: "Filed. Stamped. Done.", effects: { reputation: 1 } }, { cash: 15000 }),
      c("diy", "I'll do it myself", "15 energy", { text: "Four hours of portal errors later, it's filed.", minutes: 90 }, { energy: 15 }),
      c("skip", "Skip it this month", "Reputation −3, a fine later", { text: "Harsh writes something in red ink.", effects: { reputation: -3 }, setFlags: ["gst_late"] }),
    ],
  },
  {
    id: "m_runway",
    employeeId: "munim",
    title: "Runway warning",
    question: "At this burn we have less than two months left. Where do we cut?",
    priority: 16,
    repeatable: true,
    cooldownDays: 5,
    requires: { minDay: 4, metrics: { runwayDays: { max: 45 } } },
    choices: [
      c("tools", "Cut tools and perks", "Burn −₹15k/month, morale −3", { text: "Goodbye, fancy coffee machine.", startup: { extraBurnDelta: -15000 }, effects: { morale: -3 }, decision: "Cut tools and perks" }),
      c("salaries", "Everyone takes a 10% pay cut", "Burn −₹45k/month, morale −10", { text: "A very quiet all-hands.", startup: { extraBurnDelta: -45000 }, effects: { morale: -10 }, decision: "Cut salaries by 10%" }),
      c("nothing", "Hold steady, we'll sell more", "", { text: "Harsh taps the spreadsheet meaningfully." }),
    ],
  },
  {
    id: "m_loan",
    employeeId: "munim",
    title: "Working-capital loan",
    question: "The bank will lend us ₹5 lakh. Interest is about ₹15k a month.",
    requires: { metrics: { cash: { max: 400000 } }, minDay: 8 },
    choices: [
      c("take", "Take the loan", "Cash +₹5L, burn +₹15k/month", { text: "Signatures, stamps, money.", effects: { cash: 500000 }, startup: { extraBurnDelta: 15000 }, decision: "Took a ₹5 lakh loan" }),
      c("no", "No debt", "", { text: "Harsh respects that." }),
      later(),
    ],
  },
  {
    id: "m_bridge",
    employeeId: "munim",
    title: "Bridge round",
    question: "Our seed investors offer ₹10 lakh more for 8% equity. Take it?",
    requires: { minDay: 12, metrics: { cash: { max: 500000 } } },
    choices: [
      c("take", "Take it (8% equity)", "Cash +₹10L, equity −8%", { text: "The money lands. Your slice of the pie shrinks.", effects: { cash: 1000000, reputation: 2 }, startup: { equitySoldDelta: 8 }, decision: "Raised a ₹10 lakh bridge round" }),
      c("no", "Keep the equity", "", { text: "\"Bold,\" says Harsh." }),
      later(),
    ],
  },
  {
    id: "m_annual",
    employeeId: "munim",
    title: "Annual plans",
    question: "Offer annual plans: pay for 12 months upfront, get 2 free? Cash now, less later.",
    requires: { flags: ["price_set"], metrics: { customers: { min: 5 } } },
    choices: [
      c("yes", "Offer annual plans", "Cash now from prepaying customers", { text: "Some customers prepay for the year.", dynamic: "annual_prepay", decision: "Launched annual plans" }),
      c("no", "Monthly only", "", { text: "Steady and simple." }),
      later(),
    ],
  },

  // ───────────────────────────── Chinmayee · People
  {
    id: "me_policy",
    employeeId: "meera",
    title: "Work policy",
    question: "People are asking about remote work. What's our policy?",
    priority: 14,
    requires: { maxDay: 4 },
    choices: [
      c("office", "Office, five days", "Quality +2, morale −4", { text: "Everyone's here. Not everyone's happy.", effects: { quality: 2, morale: -4 }, decision: "Made everyone work from the office" }),
      c("hybrid", "Hybrid: three office days", "Morale +5", { text: "Tuesdays are crowded, Fridays are quiet.", effects: { morale: 5 }, decision: "Went hybrid" }),
      c("remote", "Fully remote", "Morale +3, quality −2", { text: "Slack gets very busy.", effects: { morale: 3, quality: -2 }, decision: "Went fully remote" }),
    ],
  },
  {
    id: "me_lunch",
    employeeId: "meera",
    title: "Team lunch",
    question: "The team's been grinding. Team lunch this Friday?",
    repeatable: true,
    cooldownDays: 4,
    requires: { minDay: 3 },
    choices: [
      c("yes", `Yes, my treat (${formatINR(12000)})`, "Morale +6", { text: "Biryani for everyone. Arya has three plates.", effects: { morale: 6 } }, { cash: 12000 }),
      c("no", "Not this week", "Morale −1", { text: "Chinmayee orders herself a sad sandwich.", effects: { morale: -1 } }),
    ],
  },
  {
    id: "me_burnout",
    employeeId: "meera",
    title: "The team is burning out",
    question: "I'm worried. People are exhausted and snapping at each other. What do we do?",
    priority: 19,
    repeatable: true,
    cooldownDays: 3,
    requires: { metrics: { morale: { max: 45 } } },
    choices: [
      c("dayoff", "Give everyone a day off", "Morale +12, MVP −5", { text: "A quiet office for a day. Everyone comes back human.", effects: { morale: 12 }, progress: { mvp: -5 }, relationships: { meera: 3 }, decision: "Gave the team a day off" }),
      c("bonus", `Spot bonuses (${formatINR(50000)})`, "Morale +10", { text: "Small envelopes, big smiles.", effects: { morale: 10 }, decision: "Paid spot bonuses" }, { cash: 50000 }),
      c("push", "We push through", "Morale −6", { text: "Chinmayee looks at you for a long time.", effects: { morale: -6 }, relationships: { meera: -5 } }),
    ],
  },
  {
    id: "me_conflict",
    employeeId: "meera",
    title: "Arya and Vishakha are fighting",
    question: "Arya and Vishakha are arguing about the design again. It's getting loud.",
    requires: { minDay: 5 },
    choices: [
      c("mediate", "Sit them down together", "Morale +4 · 8 energy", { text: "An hour of talking. A handshake at the end.", effects: { morale: 4 }, relationships: { kodi: 2, pixel: 2 } }, { energy: 8 }),
      c("kodi", "Side with Arya", "Arya happy, Vishakha upset", { text: "Vishakha goes very quiet.", relationships: { kodi: 5, pixel: -8 } }),
      c("pixel", "Side with Vishakha", "Vishakha happy, Arya upset", { text: "Arya rewrites the CSS. Angrily.", relationships: { pixel: 5, kodi: -8 } }),
      c("ignore", "They'll sort it out", "Morale −4", { text: "They don't.", effects: { morale: -4 } }),
    ],
  },
  {
    id: "me_appraisal",
    employeeId: "meera",
    title: "Appraisals",
    question: "It's appraisal time. An 8% raise for everyone, or hold off until we have revenue?",
    priority: 13,
    requires: { minDay: 14 },
    choices: [
      c("raise", "8% raise for everyone", "Burn +₹36k/month, morale +12", { text: "Cheers in the office.", startup: { extraBurnDelta: 36000 }, effects: { morale: 12 }, decision: "Gave everyone an 8% raise" }),
      c("hold", "Hold until revenue", "Morale −8", { text: "People understand. They're not happy.", effects: { morale: -8 }, decision: "Froze raises" }),
      later(),
    ],
  },
  {
    id: "me_offsite",
    employeeId: "meera",
    title: "Team offsite",
    question: "A weekend offsite in the hills? Bonding, planning, bonfires.",
    requires: { minDay: 15 },
    choices: [
      c("yes", `Book it (${formatINR(80000)})`, "Morale +15", { text: "Someone brings a guitar. Of course.", effects: { morale: 15, reputation: 1 }, decision: "Took the team on an offsite" }, { cash: 80000 }),
      c("no", "Maybe next quarter", "Morale −2", { text: "Chinmayee bookmarks the resort anyway.", effects: { morale: -2 } }),
      later(),
    ],
  },

  // ───────────────────────────── Bhumika · Support & Office
  {
    id: "r_visitor",
    employeeId: "reva",
    title: "Walk-in visitor",
    question: "Someone at the front desk says they have this exact problem. Want to chat with them?",
    priority: 15,
    repeatable: true,
    cooldownDays: 2,
    requires: { notFlags: ["launched"], missionActive: LEVEL_IDS[1] },
    choices: [
      c("chat", "Yes, bring them in", "Interviews +1", { text: "Twenty minutes, three pages of notes.", dynamic: "interview", count: { userTalks: 1 }, minutes: 30 }),
      later("Bhumika takes their number. \"I'll call them back.\""),
    ],
  },
  {
    id: "r_office",
    employeeId: "reva",
    title: "The AC broke",
    question: "The office AC died and it's 34 degrees. Fix it or buy fans?",
    requires: { minDay: 2 },
    choices: [
      c("fix", `Fix the AC (${formatINR(18000)})`, "Morale +3", { text: "Cool air returns. So does productivity.", effects: { morale: 3 } }, { cash: 18000 }),
      c("fans", `Buy fans (${formatINR(3000)})`, "Morale −3", { text: "Papers fly everywhere.", effects: { morale: -3 } }, { cash: 3000 }),
      c("sweat", "Tough it out", "Free · morale −6", { text: "Everyone works in their vests. Nobody is happy.", effects: { morale: -6 }, relationships: { reva: -3 } }),
    ],
  },
  {
    id: "r_helpdesk",
    employeeId: "reva",
    title: "Support tool",
    question: "Support tickets are all over my inbox. Can we get a proper helpdesk tool?",
    requires: { flags: ["launched"] },
    choices: [
      c("yes", "Yes, ₹6,000/month", "Burn +₹6k/month, reputation +2", { text: "Tickets get numbers, tags and answers.", startup: { extraBurnDelta: 6000 }, effects: { reputation: 2, quality: 2 }, relationships: { reva: 4 } }),
      c("no", "The inbox is fine", "Bhumika's mood drops", { text: "Bhumika colour-codes her inbox by hand.", relationships: { reva: -4 } }),
      later(),
    ],
  },
  {
    id: "r_angry",
    employeeId: "reva",
    title: "Angry customer",
    question: "A customer is shouting on the phone. Their data didn't sync for two days.",
    repeatable: true,
    cooldownDays: 3,
    requires: { flags: ["launched"], metrics: { customers: { min: 2 } } },
    choices: [
      c("refund", `Refund the month (${formatINR(2000)})`, "Reputation +2", { text: "They calm down and even say thanks.", effects: { reputation: 2 } }, { cash: 2000 }),
      c("call", "Call them yourself", "Reputation +3 · 5 energy", { text: "You listen for 20 minutes. They stay.", effects: { reputation: 3 } }, { energy: 5 }),
      c("ignore", "Send the standard reply", "Reputation −3, may lose them", { text: "They cancel and post a review.", effects: { reputation: -3, customers: -1 } }),
    ],
  },
  {
    id: "r_reviews",
    employeeId: "reva",
    title: "Ask for reviews",
    question: "Some customers love us. Should I ask them for public reviews?",
    requires: { metrics: { customers: { min: 3 } } },
    choices: [
      c("yes", "Yes, ask them", "Reputation +4", { text: "Five-star reviews start appearing.", effects: { reputation: 4 } }),
      c("referral", "Ask for referrals instead", "New users from friends", { text: "Bhumika emails your happiest customers.", dynamic: "referrals" }),
      later(),
    ],
  },
  {
    id: "r_docs",
    employeeId: "reva",
    title: "Help docs",
    question: "Half the tickets are the same five questions. Can I write help docs?",
    requires: { flags: ["launched"], metrics: { users: { min: 20 } } },
    choices: [
      c("yes", "Yes, write them", "Quality +2, reputation +1", { text: "The ticket queue shrinks.", effects: { quality: 2, reputation: 1 }, relationships: { reva: 3 } }),
      c("no", "Just answer tickets", "", { text: "Bhumika copies and pastes. A lot." }),
      later(),
    ],
  },
];

export const DECISION_BY_ID: Record<string, Decision> = Object.fromEntries(DECISIONS.map((d) => [d.id, d]));
