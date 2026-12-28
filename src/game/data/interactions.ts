/**
 * MOCK DATA — what every existing map object and bot means in the game.
 * Keys match world selections: "poi:<id>" for objects, "npc:<id>" for bots.
 * No object moved: each one got a founder job instead.
 */
import type { Choice, GameAction, MapInteraction } from "../types";
import { PLAYER_ID } from "../copy";
import { IDEAS, LATE_MINUTE, formatINR } from "./startup";

const H = (h: number, m = 0) => h * 60 + m;

// ---------------------------------------------------------------------------
// Strategy choices built from the idea list (each only shows for its idea)
// ---------------------------------------------------------------------------

export const AUDIENCE_CHOICES: Choice[] = IDEAS.flatMap((idea) =>
  idea.audiences.map((a) => ({
    id: `${idea.id}:${a.id}`,
    label: a.label,
    requires: { idea: idea.id },
    outcome: {
      text: `You write "${a.label}" at the top of the whiteboard and circle it twice.`,
      say: "That's who it's for.",
      startup: { audienceId: a.id, audienceFit: a.fit },
      setFlags: ["audience_set"],
      minutes: 30,
      decision: `Targeted ${a.label.toLowerCase()}`,
      pose: "present" as const,
    },
  })),
);

export const PRICE_CHOICES: Choice[] = IDEAS.flatMap((idea) => {
  const tiers = [
    { id: "cheap", label: "Cheap", price: Math.round(idea.basePrice * 0.5), hint: "Easier to sell, thin margins" },
    { id: "fair", label: "Fair", price: idea.basePrice, hint: "Market rate" },
    { id: "premium", label: "Premium", price: idea.basePrice * 2, hint: "Fewer buyers, more per customer" },
  ];
  return tiers.map((t) => ({
    id: `${idea.id}:${t.id}`,
    label: `${t.label}: ${formatINR(t.price)}/month`,
    hint: t.hint,
    requires: { idea: idea.id },
    outcome: {
      text: `Pricing set to ${formatINR(t.price)} per customer per month.`,
      say: "Pricing is a feature.",
      startup: { price: t.price },
      setFlags: ["price_set"],
      minutes: 20,
      decision: `Priced at ${formatINR(t.price)}/month (${t.label.toLowerCase()})`,
      pose: "present" as const,
    },
  }));
});

// ---------------------------------------------------------------------------
// Shared action lists (the same action can live on an object and a bot)
// ---------------------------------------------------------------------------

const GURU_ACTIONS: GameAction[] = [
  {
    id: "guru_idea",
    label: "Ask Guru Bot about your idea",
    requires: { flags: ["audience_set"], notFlags: ["mentor_idea"] },
    lockedHint: "Pick a target audience first",
    cost: { energy: 3 },
    outcome: { text: "Guru Bot strokes a beard it doesn't have.", dynamic: "idea_check", setFlags: ["mentor_idea"], relationships: { guru: 3 }, minutes: 20, pose: "talk" },
  },
  {
    id: "guru_advice",
    label: "Ask for advice",
    hint: "Points at your weakest area",
    oncePerDay: true,
    outcome: { text: "Guru Bot looks at your numbers.", dynamic: "mentor_advice", effects: { energy: 3 }, relationships: { guru: 1 }, minutes: 20, pose: "talk" },
  },
  {
    id: "guru_intro",
    label: "Ask for an investor intro",
    requires: { flags: ["launched"], notFlags: ["vc_intro"], metrics: { reputation: { min: 35 } } },
    lockedHint: "Launch and reach reputation 35",
    outcome: { text: "\"Varma owes me a favour. Don't waste it.\" You now have a warm intro.", npcSay: "Make it count.", setFlags: ["vc_intro"], relationships: { guru: 2 }, minutes: 15, pose: "talk", emote: "star" },
  },
];

const PITCH: GameAction = {
  id: "vc_pitch",
  label: "Pitch Varma VC Bot",
  hint: "Rejection, advice or an offer — depends on traction",
  requires: { minDay: 3 },
  lockedHint: "Available from Day 3",
  oncePerDay: true,
  cost: { energy: 12 },
  outcome: { text: "You open the deck. Slide 1: the problem.", dynamic: "pitch", count: { pitches: 1 }, relationships: { vc: 2 }, minutes: 60, pose: "present" },
};

const REVA_ACTIONS: GameAction[] = [
  {
    id: "reva_support",
    label: "Handle the support inbox",
    requires: { flags: ["launched"] },
    lockedHint: "Nothing to support before launch",
    oncePerDay: true,
    cost: { energy: 6 },
    outcome: { text: "You answer every ticket personally. Users are surprised a human replied.", npcSay: "Inbox zero!", effects: { quality: 2, reputation: 3 }, relationships: { reva: 2 }, minutes: 45, pose: "type" },
  },
  {
    id: "reva_referrals",
    label: "Ask customers for referrals",
    requires: { metrics: { customers: { min: 1 } } },
    lockedHint: "Needs at least one paying customer",
    oncePerDay: true,
    cost: { energy: 4 },
    outcome: { text: "Reva emails your customers: \"Know someone who'd love this?\"", dynamic: "referrals", count: { salesPushes: 1 }, minutes: 30, pose: "talk" },
  },
  {
    id: "reva_log",
    label: "Check the visitor log",
    oncePerDay: true,
    variants: [
      { text: "An investor's assistant dropped a card. Varma VC Bot will take your call now.", npcSay: "Very fancy card.", setFlags: ["vc_intro"], minutes: 10, pose: "talk", emote: "star" },
      { text: "A box of free stickers from a dev-tools startup. Morale +1.", npcSay: "Swag!", effects: { energy: 3 }, minutes: 10, pose: "talk" },
      { text: "Someone waited 20 minutes for a demo and left. Oops.", npcSay: "They looked annoyed.", effects: { reputation: -1 }, minutes: 10, pose: "talk", emote: "alert" },
    ],
  },
];

const CHAI_ACTIONS: GameAction[] = [
  {
    id: "chai_drink",
    label: "Drink a chai",
    hint: "+energy · the third cup crashes you",
    cost: { cash: 20 },
    maxPerDay: 4,
    outcome: { text: "Hot, sweet, strong.", dynamic: "chai", count: { chai: 1 }, minutes: 10, pose: "talk", say: "Ahh." },
  },
  {
    id: "chai_gossip",
    label: "Ask Chotu for gossip",
    oncePerDay: true,
    variants: [
      { text: "\"Munim was muttering about the hosting bill.\" Worth a runway check.", npcSay: "You didn't hear it from me.", effects: { energy: 2 }, minutes: 10, pose: "talk" },
      { text: "\"Priya said your onboarding has too many steps.\" Ouch, but useful.", npcSay: "Just saying.", effects: { energy: 2, quality: 1 }, minutes: 10, pose: "talk" },
      { text: "\"Hype tried to buy followers again. I stopped him.\"", npcSay: "Chai first, growth hacks later.", effects: { energy: 2, reputation: 1 }, minutes: 10, pose: "talk" },
    ],
  },
];

const HOSTING: GameAction = {
  id: "ops_hosting",
  label: "Set up hosting",
  hint: `Adds hosting to the burn: ${formatINR(500)}/month + ${formatINR(3)} per user`,
  requires: { notFlags: ["hosting"], progressAtLeast: { mvp: 20 } },
  lockedHint: "Build at least 20% of the MVP first",
  cost: { energy: 6 },
  outcome: { text: "The server is live. So is the monthly bill.", npcSay: "All systems green.", setFlags: ["hosting"], minutes: 45, pose: "type", decision: "Set up hosting" },
};

const UPTIME_CHECK: GameAction = {
  id: "ops_check",
  label: "Run an uptime check",
  requires: { flags: ["hosting"] },
  oncePerDay: true,
  cost: { energy: 3 },
  outcome: { text: "Logs read, alerts tuned, one memory leak plugged.", effects: { quality: 2 }, clearFlags: ["outage"], minutes: 20, pose: "type" },
};

const FIX_CRITICAL: GameAction = {
  id: "fix_critical",
  label: "Fix the critical bug",
  requires: { flags: ["critical_bug"] },
  cost: { energy: 10 },
  outcome: { text: "Found it: a timezone bug only visible after 6 PM IST. Fixed.", effects: { quality: 6, reputation: 2 }, clearFlags: ["critical_bug"], count: { bugsFixed: 1 }, minutes: 60, pose: "type", emote: "check" },
};

const deskActions: GameAction[] = [
  {
    id: "desk_build_mvp",
    label: "Build the MVP",
    hint: "Progress depends on your energy",
    requires: { progressBelow: { mvp: 100 } },
    cost: { energy: 12 },
    work: { key: "mvp", base: 24 },
    outcome: { text: "Heads down. The core flow takes shape.", effects: { quality: 2 }, minutes: 90, pose: "type" },
  },
  {
    id: "desk_build_feature",
    label: "Build a feature",
    hint: "+quality · features alone don't bring customers",
    requires: { progressAtLeast: { mvp: 100 } },
    maxPerDay: 2,
    cost: { energy: 14 },
    outcome: { text: "A useful feature, end to end.", effects: { quality: 5 }, count: { featuresBuilt: 1 }, minutes: 120, pose: "type" },
  },
  {
    id: "desk_fix_bug",
    label: "Fix a bug",
    requires: { progressAtLeast: { mvp: 30 } },
    lockedHint: "Build more of the MVP first",
    maxPerDay: 3,
    cost: { energy: 8 },
    outcome: { text: "One bug down. Two more appear in the logs, but they're smaller.", effects: { quality: 3, reputation: 1 }, count: { bugsFixed: 1 }, minutes: 60, pose: "type" },
  },
  FIX_CRITICAL,
  {
    id: "desk_ship",
    label: "Ship an update",
    hint: "Results depend on product quality",
    requires: { flags: ["launched"] },
    lockedHint: "Launch first",
    oncePerDay: true,
    cost: { energy: 6 },
    outcome: { text: "git push. Deploy. Pray.", dynamic: "ship_update", count: { updatesShipped: 1 }, minutes: 45, pose: "type" },
  },
  {
    id: "desk_shiny",
    label: "Build a shiny feature nobody asked for",
    requires: { progressAtLeast: { mvp: 50 } },
    cost: { energy: 12 },
    variants: [
      { text: "Dark mode, with three shades of dark. Nobody asked. Nobody notices.", effects: { quality: 1 }, count: { vanityFeatures: 1, featuresBuilt: 1 }, minutes: 120, pose: "type", say: "Beautiful." },
      { text: "An AI chatbot inside your app that answers 'I don't know' beautifully.", effects: { quality: 1 }, count: { vanityFeatures: 1, featuresBuilt: 1 }, minutes: 120, pose: "type", say: "Very AI." },
      { text: "Confetti when users log in. Users: same as before. Confetti: excellent.", effects: { quality: 1, energy: 3 }, count: { vanityFeatures: 1, featuresBuilt: 1 }, minutes: 90, pose: "type", say: "🎉" },
    ],
  },
  {
    id: "desk_late_mvp",
    label: "Work late on the MVP",
    hint: "Big progress now, less sleep tonight",
    requires: { minTime: LATE_MINUTE, progressBelow: { mvp: 100 }, notTodayFlags: ["late"] },
    cost: { energy: 15 },
    work: { key: "mvp", base: 30 },
    outcome: { text: "The office is quiet. You get into the zone.", setTodayFlags: ["late"], count: { lateNights: 1 }, minutes: 150, pose: "type" },
  },
  {
    id: "desk_late_polish",
    label: "Work late on polish",
    hint: "Big quality gain, less sleep tonight",
    requires: { minTime: LATE_MINUTE, progressAtLeast: { mvp: 100 }, notTodayFlags: ["late"] },
    cost: { energy: 15 },
    outcome: { text: "Midnight polish: empty states, error messages, the works.", effects: { quality: 7 }, setTodayFlags: ["late"], count: { lateNights: 1, bugsFixed: 1 }, minutes: 150, pose: "type" },
  },
];

const selfActions: GameAction[] = [
  {
    id: "self_phone",
    label: "Check your phone",
    oncePerDay: true,
    variants: [
      { text: "Mom: \"Beta, when will this startup start paying?\" You put the phone down.", effects: { energy: -3 }, minutes: 5, emote: "cross" },
      { text: "A stranger tweeted that your idea is \"actually smart\". You screenshot it.", effects: { energy: 4, reputation: 1 }, minutes: 5, emote: "heart" },
      { text: "Your college friend just got promoted. Again. You close the app.", effects: { energy: -2 }, minutes: 5, emote: "dots" },
    ],
  },
  {
    id: "self_breathe",
    label: "Take a deep breath",
    oncePerDay: true,
    outcome: { text: "Four seconds in, four seconds out. You are still a founder.", effects: { energy: 4 }, minutes: 10 },
  },
];

// ---------------------------------------------------------------------------
// Interactions
// ---------------------------------------------------------------------------

export const INTERACTIONS: MapInteraction[] = [
  {
    objectId: "poi:myDesk",
    roomId: "devfloor",
    objectType: "desk",
    displayName: "Your Laptop (Desk B3)",
    interactionType: "desk",
    target: { kind: "desk", actorId: PLAYER_ID },
    availableActions: deskActions,
  },
  {
    objectId: `npc:${PLAYER_ID}`,
    roomId: "devfloor",
    objectType: "player",
    displayName: "You",
    interactionType: "desk",
    target: { kind: "desk", actorId: PLAYER_ID },
    availableActions: selfActions,
  },
  // ------------------------------------------------------------ Mentor's Cabin
  {
    objectId: "poi:reviewTable",
    roomId: "review",
    objectType: "mentor-desk",
    displayName: "Mentor's Desk",
    interactionType: "talk",
    target: { kind: "poi", id: "reviewTable", slot: 2 },
    availableActions: GURU_ACTIONS,
  },
  {
    objectId: "poi:reviewScreen",
    roomId: "review",
    objectType: "tv",
    displayName: "Founder Dashboard TV",
    interactionType: "inspect",
    target: { kind: "poi", id: "reviewScreen" },
    availableActions: [
      {
        id: "tv_plan",
        label: "Plan your day",
        hint: "Today's laptop work goes 20% faster",
        oncePerDay: true,
        outcome: { text: "Three priorities on a sticky note. Everything else can wait.", dynamic: "finance_review", setTodayFlags: ["planned"], minutes: 15, pose: "present" },
      },
    ],
  },
  // ------------------------------------------------------------ Meeting Room
  {
    objectId: "poi:meetingSofa",
    roomId: "meeting",
    objectType: "meeting",
    displayName: "Meeting Room",
    interactionType: "meeting",
    target: { kind: "poi", id: "meetingSofa" },
    cooldown: 45,
    availableActions: [
      {
        id: "meet_interview_call",
        label: "Do a user interview call",
        requires: { notFlags: ["launched"] },
        cost: { energy: 6 },
        outcome: { text: "A 30-minute call with someone who has the problem.", dynamic: "interview", count: { userTalks: 1 }, minutes: 45, pose: "talk" },
      },
      {
        id: "meet_customer_call",
        label: "Customer call",
        requires: { flags: ["launched"] },
        cost: { energy: 6 },
        outcome: { text: "A user walks you through how they actually use the product.", dynamic: "feedback", count: { userTalks: 1 }, minutes: 45, pose: "talk" },
      },
      PITCH,
      {
        id: "vc_ask",
        label: "Call Varma VC for advice",
        oncePerDay: true,
        outcome: { text: "\"Paying customers. Growth week on week. A founder who knows their numbers.\"", effects: { reputation: 1 }, relationships: { vc: 1 }, minutes: 15, pose: "talk", say: "Traction is the story, got it." },
      },
      {
        id: "meet_partner",
        label: "Partner meeting",
        hint: "Distribution deal: great if the product is solid",
        requires: { flags: ["launched"], minDay: 8 },
        lockedHint: "Launch first (from Day 8)",
        oncePerDay: true,
        cost: { energy: 8 },
        outcome: { text: "A bigger company wants to bundle your product.", dynamic: "partner", minutes: 60, pose: "talk", decision: "Took a partnership meeting" },
      },
    ],
  },
  {
    objectId: "poi:issueBoard",
    roomId: "meeting",
    objectType: "feedback-wall",
    displayName: "Feedback Wall",
    interactionType: "read",
    target: { kind: "poi", id: "issueBoard" },
    availableActions: [
      {
        id: "wall_notes",
        label: "Pin up your interview notes",
        hint: "Sharpens your audience fit",
        requires: { progressAtLeast: { interviews: 2 }, notFlags: ["notes_pinned"] },
        lockedHint: "Do 2 interviews first",
        outcome: { text: "Patterns jump out of the sticky notes. You understand your users better.", startup: { audienceFitDelta: 0.05 }, setFlags: ["notes_pinned"], minutes: 20, pose: "present" },
      },
      {
        id: "wall_triage",
        label: "Triage customer feedback",
        requires: { flags: ["launched"] },
        lockedHint: "Launch first",
        oncePerDay: true,
        cost: { energy: 6 },
        outcome: { text: "You sort complaints into 'fix now', 'fix later' and 'that's a feature'.", effects: { quality: 4 }, minutes: 40, pose: "present" },
      },
    ],
  },
  // ------------------------------------------------------------ Work Floor
  {
    objectId: "poi:branchBoard",
    roomId: "devfloor",
    objectType: "whiteboard",
    displayName: "Strategy Whiteboard",
    interactionType: "read",
    target: { kind: "poi", id: "branchBoard" },
    availableActions: [
      {
        id: "wb_audience",
        label: "Define your target audience",
        requires: { notFlags: ["audience_set"] },
        prompt: "Who has this problem badly enough to pay?",
        choices: AUDIENCE_CHOICES,
      },
      {
        id: "wb_pricing",
        label: "Choose pricing",
        prompt: "Price per customer per month. You can change it later.",
        choices: PRICE_CHOICES,
      },
      {
        id: "wb_roadmap",
        label: "Prioritise the roadmap",
        oncePerDay: true,
        cost: { energy: 4 },
        outcome: { text: "You cross out six features. The product gets simpler and better.", effects: { quality: 2 }, minutes: 30, pose: "present" },
      },
      {
        id: "wb_experiment",
        label: `Run an experiment (${formatINR(1000)})`,
        hint: "May improve how well you fit your audience",
        requires: { flags: ["audience_set"] },
        lockedHint: "Pick an audience first",
        oncePerDay: true,
        cost: { cash: 1000, energy: 6 },
        outcome: { text: "A landing-page test with two headlines.", dynamic: "experiment", count: { experiments: 1 }, minutes: 60, pose: "present" },
      },
      {
        id: "wb_pivot",
        label: "Pivot",
        requires: { flags: ["audience_set"], minDay: 5 },
        lockedHint: "Possible from Day 5",
        prompt: "A pivot switches to a new audience. You lose most users and some MVP progress.",
        choices: [
          {
            id: "go",
            label: "Pivot to a new audience",
            hint: "−60% users, −40% MVP, new audience",
            cost: { energy: 15 },
            outcome: { text: "You wipe the whiteboard clean.", dynamic: "pivot", count: { pivots: 1 }, minutes: 60, decision: "Pivoted to a new audience", pose: "present", emote: "alert" },
          },
          { id: "stay", label: "Stay the course", outcome: { text: "Not today. You put the marker down.", minutes: 5 } },
        ],
      },
    ],
  },
  {
    objectId: "poi:activityBoard",
    roomId: "devfloor",
    objectType: "metrics-board",
    displayName: "Metrics Board",
    interactionType: "read",
    target: { kind: "poi", id: "activityBoard" },
    availableActions: [
      {
        id: "board_bip",
        label: "Post a build-in-public update",
        hint: "Small reach, builds reputation",
        oncePerDay: true,
        cost: { energy: 4 },
        outcome: { text: "Screenshot of the metrics board, honest caption.", dynamic: "build_in_public", effects: { reputation: 1 }, count: { campaigns: 1 }, minutes: 30, pose: "type" },
      },
    ],
  },
  {
    objectId: "poi:huddle",
    roomId: "devfloor",
    objectType: "huddle",
    displayName: "Huddle Table",
    interactionType: "meeting",
    target: { kind: "poi", id: "huddle" },
    availableActions: [
      {
        id: "huddle_sprint",
        label: `Design sprint with Pixel & Kodi (${formatINR(1500)})`,
        requires: { progressAtLeast: { mvp: 30 } },
        lockedHint: "Build 30% of the MVP first",
        oncePerDay: true,
        cost: { cash: 1500, energy: 8 },
        outcome: { text: "Pixel sketches, Kodi builds, you decide. AI credits well spent.", effects: { quality: 6 }, count: { botTasks: 1 }, minutes: 90, pose: "talk" },
      },
    ],
  },
  {
    objectId: "poi:pairing",
    roomId: "devfloor",
    objectType: "freelancer-desk",
    displayName: "Freelancer Desk",
    interactionType: "desk",
    target: { kind: "poi", id: "pairing" },
    availableActions: [
      {
        id: "free_mvp",
        label: `Hire a freelancer for the MVP (${formatINR(6000)})`,
        hint: "One-time cost: +35% MVP",
        requires: { progressBelow: { mvp: 100 } },
        oncePerDay: true,
        cost: { cash: 6000 },
        outcome: { text: "A freelancer ships the boring parts: auth, settings, emails.", progress: { mvp: 35 }, count: { contractors: 1 }, minutes: 30, pose: "talk", decision: `Paid a freelancer ${formatINR(6000)} for the MVP` },
      },
      {
        id: "free_polish",
        label: `Hire a freelancer to polish (${formatINR(6000)})`,
        hint: "One-time cost: +10 quality",
        requires: { progressAtLeast: { mvp: 100 } },
        oncePerDay: true,
        cost: { cash: 6000 },
        outcome: { text: "A freelancer fixes 30 small UI bugs in one day.", effects: { quality: 10 }, count: { contractors: 1 }, minutes: 30, pose: "talk", decision: `Paid a freelancer ${formatINR(6000)} for polish` },
      },
    ],
  },
  {
    objectId: "poi:aiTerminal",
    roomId: "devfloor",
    objectType: "marketing-kiosk",
    displayName: "Marketing Kiosk",
    interactionType: "inspect",
    target: { kind: "poi", id: "aiTerminal" },
    cooldown: 60,
    availableActions: [
      {
        id: "kiosk_launch",
        label: "Launch the product 🚀",
        hint: "Converts your waitlist into users",
        requires: { progressAtLeast: { mvp: 100 }, flags: ["hosting"], notFlags: ["launched"] },
        lockedHint: "Needs a 100% MVP and hosting",
        cost: { energy: 10 },
        outcome: { text: "You hit publish.", dynamic: "launch", minutes: 60, decision: "Launched the product", pose: "cheer", emote: "star" },
      },
      {
        id: "kiosk_post",
        label: "Post on social media",
        hint: "Free, small reach",
        cost: { energy: 5 },
        outcome: { text: "A short post about the problem you solve.", dynamic: "social_post", count: { campaigns: 1 }, minutes: 30, pose: "type" },
      },
      {
        id: "kiosk_ads",
        label: `Run an ad campaign (${formatINR(5000)})`,
        hint: "Big reach; sign-ups depend on quality and audience fit",
        oncePerDay: true,
        cost: { cash: 5000, energy: 3 },
        outcome: { text: "Ads go live across three platforms.", dynamic: "ads", count: { campaigns: 1, adSpend: 5000 }, minutes: 30, pose: "type", decision: `Spent ${formatINR(5000)} on ads` },
      },
    ],
  },
  {
    objectId: "poi:exitDoor",
    roomId: "devfloor",
    objectType: "exit",
    displayName: "Main Door",
    interactionType: "exit",
    target: { kind: "poi", id: "exitDoor" },
    availableActions: [
      {
        id: "door_end",
        label: "End the day",
        hint: "Overnight: costs are paid, revenue comes in, energy recovers",
        outcome: { text: "You switch off the lights and head home.", minutes: 0, endDay: true, say: "Tomorrow, again." },
      },
      {
        id: "door_rest",
        label: "Go home early and rest",
        hint: "Bigger energy recovery tonight",
        requires: { maxTime: H(17) },
        outcome: { text: "You leave early. Costs keep running, but you sleep properly.", minutes: 0, setTodayFlags: ["rest"], count: { breaks: 1 }, endDay: true, decision: "Took an evening off" },
      },
      {
        id: "door_network",
        label: `Go to a networking event (${formatINR(500)})`,
        hint: "+reputation, maybe an investor intro",
        requires: { minTime: H(16) },
        lockedHint: "Events start at 4 PM",
        oncePerDay: true,
        cost: { cash: 500, energy: 12 },
        outcome: { text: "Name tags, samosas and 40 people pitching each other.", dynamic: "networking", count: { networking: 1 }, minutes: 150 },
      },
      {
        id: "door_field",
        label: "Visit potential customers",
        hint: "Door-to-door sales (interviews before launch)",
        oncePerDay: true,
        cost: { energy: 15 },
        outcome: { text: "You walk the neighbourhood with a demo on your phone.", dynamic: "field_sales", count: { salesPushes: 1, userTalks: 1 }, minutes: 150 },
      },
    ],
  },
  // ------------------------------------------------------------ Reception
  {
    objectId: "poi:receptionDesk",
    roomId: "reception",
    objectType: "front-desk",
    displayName: "Front Desk",
    interactionType: "talk",
    target: { kind: "poi", id: "receptionDesk" },
    availableActions: REVA_ACTIONS,
  },
  {
    objectId: "poi:waitingArea",
    roomId: "reception",
    objectType: "visitor-sofa",
    displayName: "Visitor Sofa",
    interactionType: "talk",
    target: { kind: "poi", id: "waitingArea" },
    availableActions: [
      {
        id: "sofa_walkin",
        label: "Talk to a walk-in visitor",
        oncePerDay: true,
        cost: { energy: 5 },
        outcome: { text: "Someone saw your sign and got curious.", dynamic: "walkin", count: { userTalks: 1 }, minutes: 30, pose: "talk" },
      },
    ],
  },
  {
    objectId: "poi:awardsShelf",
    roomId: "reception",
    objectType: "milestone-shelf",
    displayName: "Milestone Shelf",
    interactionType: "inspect",
    target: { kind: "poi", id: "awardsShelf" },
    availableActions: [
      {
        id: "shelf_look",
        label: "Look at your milestones",
        requires: { metrics: { level: { min: 2 } } },
        lockedHint: "Clear Level 1 first",
        oncePerDay: true,
        outcome: { text: "A small trophy for every level cleared. You remember why you started.", effects: { energy: 5 }, minutes: 5, emote: "heart" },
      },
    ],
  },
  // ------------------------------------------------------------ Cafeteria and pantry
  {
    objectId: "poi:cafeCounter",
    roomId: "cafeteria",
    objectType: "food-counter",
    displayName: "Food Counter",
    interactionType: "break",
    target: { kind: "poi", id: "cafeCounter" },
    availableActions: [
      {
        id: "cafe_lunch",
        label: `Eat a proper lunch (${formatINR(150)})`,
        requires: { minTime: H(12) },
        lockedHint: "Lunch from 12 PM",
        oncePerDay: true,
        cost: { cash: 150 },
        outcome: { text: "Dal, rice and a moment without a screen.", effects: { energy: 15 }, count: { breaks: 1 }, minutes: 40, pose: "talk" },
      },
    ],
  },
  {
    objectId: "poi:cafeTables",
    roomId: "cafeteria",
    objectType: "lunch-tables",
    displayName: "Cafeteria Tables",
    interactionType: "break",
    target: { kind: "poi", id: "cafeTables" },
    cooldown: 120,
    availableActions: [
      {
        id: "cafe_break",
        label: "Take a proper break",
        outcome: { text: "You sit, stare out of the window and let your brain defragment.", effects: { energy: 10 }, count: { breaks: 1 }, minutes: 45 },
      },
    ],
  },
  {
    objectId: "poi:coffee",
    roomId: "lounge",
    objectType: "chai-counter",
    displayName: "Chai Counter",
    interactionType: "break",
    target: { kind: "poi", id: "coffee" },
    availableActions: CHAI_ACTIONS,
  },
  {
    objectId: "poi:lounge",
    roomId: "lounge",
    objectType: "pantry-table",
    displayName: "Pantry Table",
    interactionType: "break",
    target: { kind: "poi", id: "lounge" },
    cooldown: 60,
    availableActions: [
      {
        id: "pantry_break",
        label: "Take a break",
        outcome: { text: "Ten minutes of nothing. It helps more than you'd think.", effects: { energy: 12 }, count: { breaks: 1 }, minutes: 30 },
      },
      {
        id: "pantry_nap",
        label: "Power nap on the sofa",
        oncePerDay: true,
        outcome: { text: "You wake up with a cushion pattern on your face and a clear head.", effects: { energy: 25 }, count: { breaks: 1 }, minutes: 90, emote: "dots" },
      },
    ],
  },
  // ------------------------------------------------------------ Server Room
  {
    objectId: "poi:serverRacks",
    roomId: "server",
    objectType: "server-racks",
    displayName: "Server Racks",
    interactionType: "inspect",
    target: { kind: "poi", id: "serverRacks" },
    availableActions: [HOSTING, UPTIME_CHECK],
  },
  {
    objectId: "poi:serverConsole",
    roomId: "server",
    objectType: "ops-console",
    displayName: "Ops Console",
    interactionType: "helpdesk",
    target: { kind: "poi", id: "serverConsole" },
    availableActions: [
      UPTIME_CHECK,
      {
        id: "ops_optimise",
        label: "Optimise hosting costs",
        hint: "Hosting costs −40% for the rest of the campaign",
        requires: { flags: ["hosting"], notFlags: ["optimised"], metrics: { users: { min: 20 } } },
        lockedHint: "Needs hosting and 20+ users",
        cost: { energy: 10 },
        outcome: { text: "Caching, smaller instances, one forgotten test server deleted.", startup: { hostingFactor: 0.6 }, setFlags: ["optimised"], minutes: 90, pose: "type", decision: "Cut hosting costs by 40%" },
      },
    ],
  },
  // ------------------------------------------------------------ Team (E opens their quick tasks; decisions pop up on their own)
  {
    objectId: "npc:guru",
    roomId: "review",
    objectType: "bot",
    displayName: "Guru Bot",
    interactionType: "talk",
    target: { kind: "poi", id: "reviewTable", slot: 2 },
    availableActions: GURU_ACTIONS,
  },
  {
    objectId: "npc:priya",
    roomId: "devfloor",
    objectType: "bot",
    displayName: "Priya",
    interactionType: "talk",
    target: { kind: "actor", actorId: "priya" },
    availableActions: [
      {
        id: "priya_interview",
        label: "Interview Priya about the problem",
        requires: { notFlags: ["launched"] },
        oncePerDay: true,
        cost: { energy: 5 },
        outcome: { text: "Priya explains how she deals with this today. Spreadsheets. So many spreadsheets.", dynamic: "interview", count: { userTalks: 1 }, relationships: { priya: 2 }, minutes: 40, pose: "talk" },
      },
      {
        id: "priya_feedback",
        label: "Ask Priya to try the product",
        requires: { flags: ["launched"] },
        oncePerDay: true,
        cost: { energy: 5 },
        outcome: { text: "Priya clicks around while you watch silently. It hurts.", dynamic: "feedback", count: { userTalks: 1 }, relationships: { priya: 2 }, minutes: 40, pose: "talk" },
      },
      {
        id: "priya_sell",
        label: "Ask Priya to pay",
        requires: { flags: ["launched", "price_set"] },
        lockedHint: "Launch and set a price first",
        oncePerDay: true,
        cost: { energy: 4 },
        outcome: { text: "You ask. Directly.", dynamic: "close_sale", count: { salesPushes: 1 }, relationships: { priya: 1 }, minutes: 20, pose: "talk" },
      },
    ],
  },
  {
    objectId: "npc:kodi",
    roomId: "devfloor",
    objectType: "bot",
    displayName: "Kodi",
    interactionType: "talk",
    target: { kind: "actor", actorId: "kodi" },
    availableActions: [
      {
        id: "kodi_mvp",
        label: `Have Kodi generate MVP code (${formatINR(1000)})`,
        hint: "+20% MVP whatever your energy; AI code needs review",
        requires: { progressBelow: { mvp: 100 } },
        maxPerDay: 2,
        cost: { cash: 1500, energy: 4 },
        outcome: { text: "Kodi writes 2,000 lines in 40 seconds. Most of them work.", npcSay: "Done. Mostly.", progress: { mvp: 15 }, effects: { quality: -2 }, count: { botTasks: 1 }, minutes: 30, pose: "talk" },
      },
      {
        id: "kodi_tests",
        label: `Have Kodi write tests (${formatINR(600)})`,
        requires: { progressAtLeast: { mvp: 50 } },
        lockedHint: "Build half the MVP first",
        oncePerDay: true,
        cost: { cash: 600, energy: 2 },
        outcome: { text: "Kodi writes tests. Three of them fail. Good: they found real bugs.", npcSay: "Coverage up!", effects: { quality: 4 }, count: { botTasks: 1, bugsFixed: 1 }, minutes: 20, pose: "talk" },
      },
    ],
  },
  {
    objectId: "npc:hype",
    roomId: "devfloor",
    objectType: "bot",
    displayName: "Hype",
    interactionType: "talk",
    target: { kind: "actor", actorId: "hype" },
    availableActions: [
      {
        id: "hype_post",
        label: "Write the launch post with Hype",
        requires: { notFlags: ["launch_post_ready", "launched"], progressAtLeast: { mvp: 50 } },
        lockedHint: "Build half the MVP first",
        cost: { energy: 5 },
        outcome: { text: "Hype suggests 14 emojis. You keep two. The post is honest and sharp.", npcSay: "🚀🚀", setFlags: ["launch_post_ready"], minutes: 40, pose: "talk" },
      },
      {
        id: "hype_campaign",
        label: `Run a social campaign (${formatINR(2000)})`,
        hint: "Medium reach",
        oncePerDay: true,
        cost: { cash: 2000, energy: 4 },
        outcome: { text: "Hype schedules a week of posts and boosts the best one.", dynamic: "campaign", count: { campaigns: 1, adSpend: 2000 }, minutes: 30, pose: "talk" },
      },
      {
        id: "hype_ideas",
        label: "Ask Hype for growth ideas",
        oncePerDay: true,
        variants: [
          { text: "\"Post a before/after of your users' workflow.\" Actually good.", npcSay: "Trust me.", effects: { reputation: 2 }, minutes: 15, pose: "talk" },
          { text: "\"What if we bought 10k followers?\" You say no. Hype sulks.", npcSay: "Fine. Organic.", effects: { energy: -2 }, minutes: 15, pose: "talk" },
          { text: "\"Reply to every comment for a week.\" Tedious. Works.", npcSay: "Engagement!", effects: { reputation: 1, energy: -2 }, minutes: 15, pose: "talk" },
        ],
      },
    ],
  },
  {
    objectId: "npc:munim",
    roomId: "devfloor",
    objectType: "bot",
    displayName: "Munim",
    interactionType: "talk",
    target: { kind: "actor", actorId: "munim" },
    availableActions: [
      {
        id: "munim_review",
        label: "Review the runway",
        oncePerDay: true,
        outcome: { text: "Munim opens the ledger.", dynamic: "finance_review", npcSay: "Cash is oxygen.", setFlags: ["finance_reviewed"], minutes: 20, pose: "talk" },
      },
      {
        id: "munim_cut",
        label: "Cut costs",
        requires: { minDay: 3, notFlags: ["costs_cut"] },
        lockedHint: "From Day 3",
        prompt: "Munim has a list. Every cut has a price.",
        choices: [
          { id: "desk", label: `Move to a cheaper desk (−${formatINR(2000)}/month)`, hint: "Noisier spot: −5 energy now", outcome: { text: "Your new desk is next to the printer. It's fine. It's fine.", startup: { extraBurnDelta: -2000 }, effects: { energy: -5 }, setFlags: ["costs_cut"], minutes: 30, decision: "Moved to a cheaper desk" } },
          { id: "tools", label: `Cancel unused tools (−${formatINR(800)}/month)`, outcome: { text: "Four subscriptions you forgot about. Gone.", startup: { extraBurnDelta: -800 }, setFlags: ["costs_cut"], minutes: 20, decision: "Cancelled unused tools" } },
          { id: "none", label: "Keep everything", outcome: { text: "\"Your funeral,\" says Munim, kindly.", minutes: 5 } },
        ],
      },
      {
        id: "munim_gst",
        label: "Sort out the GST paperwork",
        hint: "Boring. Prevents a nasty surprise later",
        requires: { minDay: 5, notFlags: ["gst_done"] },
        lockedHint: "From Day 5",
        cost: { energy: 8 },
        outcome: { text: "Forms filed. Munim almost smiles.", setFlags: ["gst_done"], minutes: 60, pose: "type" },
      },
    ],
  },
  {
    objectId: "npc:bugsy",
    roomId: "devfloor",
    objectType: "bot",
    displayName: "Bugsy",
    interactionType: "talk",
    target: { kind: "actor", actorId: "bugsy" },
    availableActions: [
      {
        id: "bugsy_hunt",
        label: "Run a bug hunt with Bugsy",
        requires: { progressAtLeast: { mvp: 30 } },
        lockedHint: "Build 30% of the MVP first",
        oncePerDay: true,
        cost: { energy: 6 },
        outcome: { text: "Bugsy clicks every button twice. You fix what breaks.", npcSay: "Found 7!", effects: { quality: 5 }, count: { bugsFixed: 2, botTasks: 1 }, minutes: 45, pose: "talk" },
      },
      FIX_CRITICAL,
    ],
  },
  {
    objectId: "npc:uptime",
    roomId: "devfloor",
    objectType: "bot",
    displayName: "Uptime",
    interactionType: "talk",
    target: { kind: "actor", actorId: "uptime" },
    availableActions: [HOSTING, UPTIME_CHECK],
  },
  {
    objectId: "npc:pixel",
    roomId: "devfloor",
    objectType: "bot",
    displayName: "Pixel",
    interactionType: "talk",
    target: { kind: "actor", actorId: "pixel" },
    availableActions: [
      {
        id: "pixel_landing",
        label: `Design a landing page (${formatINR(1200)})`,
        hint: "Waitlist sign-ups and a reputation bump",
        requires: { notFlags: ["landing_page"] },
        cost: { cash: 1200, energy: 4 },
        outcome: { text: "Pixel designs a clean landing page with one clear button.", npcSay: "Whitespace!", effects: { waitlist: 8, reputation: 2 }, setFlags: ["landing_page"], count: { botTasks: 1 }, minutes: 45, pose: "talk" },
      },
      {
        id: "pixel_polish",
        label: `Polish the UI (${formatINR(1200)})`,
        requires: { progressAtLeast: { mvp: 60 } },
        lockedHint: "Build 60% of the MVP first",
        oncePerDay: true,
        cost: { cash: 1200, energy: 4 },
        outcome: { text: "Consistent spacing, readable fonts, buttons that look like buttons.", npcSay: "It pops now.", effects: { quality: 5 }, count: { botTasks: 1 }, minutes: 45, pose: "talk" },
      },
    ],
  },
  {
    objectId: "npc:reva",
    roomId: "reception",
    objectType: "bot",
    displayName: "Reva",
    interactionType: "talk",
    // Reva sits behind the counter: talk to her from the front-desk spots
    target: { kind: "poi", id: "receptionDesk" },
    availableActions: REVA_ACTIONS,
  },
];

export const INTERACTION_BY_ID: Record<string, MapInteraction> = Object.fromEntries(INTERACTIONS.map((i) => [i.objectId, i]));

/** Every action by id (shared actions appear once). */
export const ACTION_BY_ID: Record<string, GameAction> = Object.fromEntries(INTERACTIONS.flatMap((i) => i.availableActions.map((a) => [a.id, a])));
