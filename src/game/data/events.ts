/** MOCK DATA — authored workplace events. Triggers are data; rules.ts decides when they fire. */
import type { WorkplaceEvent } from "../types";

export const WORKPLACE_EVENTS: WorkplaceEvent[] = [
  {
    eventId: "ev_bunty_favour",
    trigger: { kind: "afterAction", actionId: "pantry_chai" },
    requires: { minDay: 2, notFlags: ["bunty_handled"] },
    title: "A small favour",
    speakerId: "bunty",
    scenario: "Bunty corners you at the chai counter. \"Bhai, Mama ji needs a 20-slide growth PPT by tonight. You're good with computers na? Just make it. I'll present.\"",
    oncePerGame: true,
    choices: [
      {
        id: "do_it",
        label: "Make his PPT",
        outcome: {
          text: "You lose 90 minutes to WordArt. Bunty presents it as his own. He says thanks, though.",
          effects: { energy: -12, productivity: -6, mentalHealth: -4 },
          relationships: { bunty: 12 },
          minutes: 90,
          setFlags: ["bunty_handled"],
          decision: "Made Bunty's PPT for him",
        },
      },
      {
        id: "refuse",
        label: "Politely refuse",
        outcome: {
          text: "\"Sorry, I'm on the client demo.\" Bunty's smile freezes. He takes out his phone. That cannot be good.",
          effects: { mentalHealth: 4, bossReputation: -3 },
          relationships: { bunty: -12 },
          setFlags: ["bunty_handled"],
          decision: "Said no to the founder's nephew",
          triggerEventId: "ev_bunty_complains",
        },
      },
      {
        id: "escalate",
        label: "Ask Rakesh to prioritise",
        outcome: {
          text: "Rakesh looks at Bunty, looks at you, and says \"Adjust kar lo yaar, both are priority.\" You do half of both.",
          effects: { energy: -6, mentalHealth: -2 },
          relationships: { rakesh: -4, bunty: -4 },
          minutes: 45,
          setFlags: ["bunty_handled"],
          decision: "Escalated Bunty's request to Rakesh",
        },
      },
    ],
  },
  {
    eventId: "ev_bunty_complains",
    trigger: { kind: "manual" },
    title: "Summoned to the cabin",
    speakerId: "lala",
    scenario: "Lala Sir calls you in. \"Bunty says you are not a team player. In this company we are a family. Family helps family.\"",
    choices: [
      {
        id: "apologise",
        label: "Apologise and offer to help",
        outcome: {
          text: "Lala Sir nods slowly. \"Good. Attitude is everything.\" Your soul leaves your body for a moment.",
          effects: { bossReputation: 6, mentalHealth: -8 },
          decision: "Apologised to Lala Sir about Bunty",
        },
      },
      {
        id: "stand_firm",
        label: "Explain you were on client work",
        outcome: {
          text: "\"Hmm. Client is god.\" He seems unconvinced, but lets you go.",
          effects: { bossReputation: -5, mentalHealth: 5 },
          decision: "Stood firm in Lala Sir's cabin",
        },
      },
    ],
  },
  {
    eventId: "ev_lala_whatsapp",
    trigger: { kind: "time", atMinute: 14 * 60 },
    title: "WhatsApp from Lala Sir",
    speakerId: "lala",
    scenario: "Lala Sir forwards a 4-minute motivational video titled \"Successful People Never Sleep 🔥\" and adds: \"Team, are we available this Sunday? Just 2 hours.\"",
    choices: [
      {
        id: "yes_sir",
        label: "\"Yes Sir, always available 🙏\"",
        outcome: { text: "Lala Sir hearts your message. Your Sunday hearts nothing.", effects: { bossReputation: 8, mentalHealth: -10 }, decision: "Volunteered for Sunday work" },
      },
      {
        id: "thumbs",
        label: "Reply with a 👍",
        outcome: { text: "A perfectly neutral thumbs up. Corporate diplomacy at its finest.", effects: { bossReputation: 1 } },
      },
      {
        id: "ignore",
        label: "Mute the group",
        outcome: { text: "Peace. For now. Lala Sir notices the blue ticks are missing.", effects: { bossReputation: -6, mentalHealth: 6 }, decision: "Muted the office WhatsApp group" },
      },
    ],
  },
  {
    eventId: "ev_power_cut",
    trigger: { kind: "time", atMinute: 16 * 60 + 15, minDay: 2 },
    title: "Power cut!",
    scenario: "The lights die. The inverter beeps. Shankar announces the backup only runs Lala Sir's AC and the coffee machine.",
    choices: [
      {
        id: "battery",
        label: "Keep working on laptop battery",
        outcome: { text: "18% battery, zero brightness, maximum dedication.", effects: { energy: -6, productivity: 4 }, progress: { auto: 10 }, minutes: 20 },
      },
      {
        id: "chai",
        label: "Use it as a chai break",
        outcome: { text: "Everyone gathers at the pantry. Best team bonding all quarter.", effects: { energy: 8, mentalHealth: 5, productivity: -3 }, minutes: 20 },
      },
    ],
  },
  {
    eventId: "ev_salary_delay",
    trigger: { kind: "time", atMinute: 12 * 60 + 30, day: 3 },
    title: "Salary update",
    speakerId: "iyer",
    scenario: "Iyer Uncle sends an email to all: \"Salary will be credited by evening. Kindly do not ask again. Regards, Accounts.\"",
    choices: [
      {
        id: "accept",
        label: "Accept and move on",
        outcome: { text: "You refresh your bank app every 11 minutes for the rest of the day.", effects: { salarySatisfaction: -8, productivity: -2 } },
      },
      {
        id: "reply_all",
        label: "Reply-all asking for an exact time",
        outcome: {
          text: "Seventeen people reply \"+1\". Iyer Uncle replies \"Noted.\" Nothing changes, but you feel heard.",
          effects: { salarySatisfaction: -3, mentalHealth: 3 },
          relationships: { iyer: -6 },
          decision: "Reply-all'd the salary email",
        },
      },
    ],
  },
  {
    eventId: "ev_cctv",
    trigger: { kind: "afterAction", actionId: "cctv_check" },
    title: "Caught on camera",
    speakerId: "shankar",
    scenario: "Shankar is watching the CCTV monitor with popcorn. \"Arre, you were away from your desk 40 minutes today. Lala Sir also watches this, you know.\"",
    choices: [
      {
        id: "samosa",
        label: "Offer him a samosa",
        outcome: { text: "Shankar 'accidentally' rewinds the footage to a time you were typing furiously.", effects: { salarySatisfaction: -1 }, relationships: { shankar: 10 }, decision: "Bribed Shankar with a samosa" },
      },
      {
        id: "explain",
        label: "\"I was in a meeting!\"",
        outcome: { text: "\"Meeting with chai?\" He laughs. He'll keep it to himself. Probably.", effects: { mentalHealth: -2 }, relationships: { shankar: 2 } },
      },
    ],
  },
];

export const EVENT_BY_ID: Record<string, WorkplaceEvent> = Object.fromEntries(WORKPLACE_EVENTS.map((e) => [e.eventId, e]));
