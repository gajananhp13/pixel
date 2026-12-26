/**
 * MOCK DATA — what every existing map object and colleague means in the game.
 * Keys match world selections: "poi:<id>" for objects, "npc:<id>" for people.
 */
import type { GameAction, MapInteraction } from "../types";
import { PLAYER_ID } from "../copy";
import { COMPANY, PROPER_LEAVING_MINUTE } from "./company";

const H = (h: number, m = 0) => h * 60 + m;

// ---------------------------------------------------------------------------
// Shared action lists
// ---------------------------------------------------------------------------

const RECEPTION_ACTIONS: GameAction[] = [
  {
    id: "reception_checkin",
    label: "Check in for your first day",
    requires: { notFlags: ["checked_in"] },
    outcome: { text: "Kavita hands you a laminated ID card. Your name is spelled wrong. \"Desk B3, Work Floor. Through that door, near the water cooler.\"", npcSay: "Welcome to Lala Tech!", say: "Thank you!", effects: { mentalHealth: 3 }, relationships: { kavita: 4 }, setFlags: ["checked_in"], minutes: 10, pose: "talk", emote: "star" },
  },
  {
    id: "reception_courier",
    label: "Ask about your courier",
    requires: { flags: ["checked_in"] },
    oncePerDay: true,
    variants: [
      { text: "Your parcel is here. Bunty opened it 'by mistake'. It was your new mouse. He is using it.", npcSay: "Sorry yaar.", effects: { mentalHealth: -3 }, relationships: { kavita: 2 }, minutes: 5, pose: "talk" },
      { text: "No courier, but a fresh tip: Lala Sir came at 8:55 today and wrote down everyone's arrival time.", npcSay: "Bata rahi hoon bas.", effects: { bossReputation: 1 }, relationships: { kavita: 2 }, minutes: 5, pose: "talk", emote: "alert" },
    ],
  },
  {
    id: "reception_late_entry",
    label: "Ask Kavita to fix your entry time",
    requires: { flags: ["checked_in"], minDay: 2 },
    oncePerDay: true,
    prompt: "The register says you came in at 10:12. Kavita raises an eyebrow.",
    choices: [
      { id: "sweets", label: "Offer her kaju katli", outcome: { text: "10:12 becomes 9:28. Nobody saw anything.", npcSay: "Kaunsa time? Main nahi jaanti.", effects: { bossReputation: 3, salarySatisfaction: -1 }, relationships: { kavita: 5 }, minutes: 5, pose: "talk", decision: "Bribed reception with kaju katli" } },
      { id: "honest", label: "Leave it, be honest", outcome: { text: "The register stays. Lala Sir will read it at 6 PM with his tea.", effects: { mentalHealth: 2, bossReputation: -2 }, relationships: { kavita: 1 }, minutes: 2 } },
    ],
  },
];

const LALA_ACTIONS: GameAction[] = [
  {
    id: "lala_greet",
    label: "Greet Lala Sir",
    oncePerDay: true,
    prompt: "Lala Sir looks up from the CCTV monitor.",
    choices: [
      { id: "gm", label: "\"Good morning, Sir!\"", outcome: { text: "\"Morning? It's almost afternoon in Singapore.\" Still, he nods.", npcSay: "Hmm. Good.", effects: { bossReputation: 3 }, relationships: { lala: 3 }, minutes: 5, pose: "talk" } },
      { id: "car", label: "Compliment his new car", outcome: { text: "Twenty minutes on mileage and sunroof. He likes you now. Slightly.", npcSay: "Sunroof hai, sunroof!", effects: { bossReputation: 6, mentalHealth: -3 }, relationships: { lala: 6 }, minutes: 20, pose: "talk", decision: "Praised Lala Sir's car" } },
      { id: "idea", label: "Pitch an idea to improve the office", outcome: { text: "\"Good idea. Do it after office hours.\" You now own a new project.", npcSay: "Do it after 7.", effects: { bossReputation: 2, energy: -4, mentalHealth: -4 }, minutes: 15, pose: "talk" } },
    ],
  },
  {
    id: "lala_demo_approval",
    label: "Present the demo for approval",
    requires: { missionActive: "m_demo", progressAtLeast: { demo: 100 }, notTodayFlags: ["demo_approved"] },
    prompt: "Lala Sir leans back. \"Show me. Quickly. Client is calling at 4.\"",
    choices: [
      { id: "confident", label: "Present it confidently", outcome: { text: "He asks to make the logo bigger, then approves. A miracle.", npcSay: "Logo bigger. Otherwise OK!", effects: { bossReputation: 6, mentalHealth: 3 }, setTodayFlags: ["demo_approved"], minutes: 25, pose: "present", emote: "check", decision: "Presented the demo to Lala Sir" } },
      { id: "humble", label: "\"All credit to Rakesh sir's guidance\"", outcome: { text: "Approved. Rakesh will hear about it and owe you one.", npcSay: "Rakesh is good. You also OK.", effects: { bossReputation: 3 }, relationships: { rakesh: 8 }, setTodayFlags: ["demo_approved"], minutes: 20, pose: "present", emote: "check", decision: "Gave Rakesh credit for the demo" } },
    ],
  },
  {
    id: "lala_excel",
    label: "Submit the Excel report",
    requires: { missionActive: "m_excel", progressAtLeast: { excel: 100 }, notFlags: ["excel_submitted"] },
    outcome: { text: "He scrolls for ten seconds. \"Add one more column: 'Remarks'.\" But he accepts it.", npcSay: "One more column. Remarks.", effects: { bossReputation: 4 }, setFlags: ["excel_submitted"], minutes: 15, pose: "present", emote: "check" },
  },
  {
    id: "lala_feedback",
    label: "Ask for appraisal feedback",
    requires: { missionActive: "r_appraisal", notTodayFlags: ["lala_feedback"] },
    outcome: { text: "\"You are doing OK. But you must think like an owner.\" Owners get equity. You get advice.", npcSay: "Think like an owner!", effects: { mentalHealth: -4, salarySatisfaction: -3 }, setTodayFlags: ["lala_feedback"], minutes: 20, pose: "talk" },
  },
  {
    id: "lala_hike",
    label: "Ask about a salary hike",
    requires: { minDay: 2 },
    oncePerDay: true,
    outcome: { text: "\"Hike? The company is in investment phase. Appraisal is a mindset.\"", npcSay: "Investment phase hai.", effects: { salarySatisfaction: -6, bossReputation: -2 }, minutes: 10, pose: "talk", emote: "question", decision: "Asked Lala Sir for a hike" },
  },
];

const deskActions: GameAction[] = [
  {
    id: "desk_claim",
    label: "Claim this desk",
    requires: { notFlags: ["desk_found"] },
    outcome: { text: "Desk B3. The chair squeaks and the drawer has someone's 2019 tiffin, but it's yours.", say: "Mera desk!", setFlags: ["desk_found"], minutes: 5, emote: "star" },
  },
  {
    id: "desk_login",
    label: "Log in to your computer",
    requires: { flags: ["desk_found"], notTodayFlags: ["logged_in"] },
    variants: [
      { text: "Password expired. New password must have a symbol, an emoji and your grandmother's maiden name. Logged in.", say: "Finally…", setFlags: ["logged_in"], setTodayFlags: ["logged_in"], minutes: 20, effects: { mentalHealth: -2 }, pose: "type" },
      { text: "Windows is installing 47 updates. You stare at the blue screen. Logged in, eventually.", say: "Update hi update…", setFlags: ["logged_in"], setTodayFlags: ["logged_in"], minutes: 25, effects: { energy: -2 }, pose: "type" },
    ],
  },
  {
    id: "desk_work",
    label: "Work on your task",
    hint: "Progress depends on your energy.",
    requires: { todayFlags: ["logged_in"] },
    work: { key: "auto", base: 34 },
    outcome: { text: "Heads down. Headphones on. Real work happens.", minutes: 60, effects: { energy: -8, productivity: 4, mentalHealth: -2 }, pose: "type" },
  },
  {
    id: "desk_status_mail",
    label: "Send a status update email",
    requires: { todayFlags: ["logged_in"] },
    oncePerDay: true,
    outcome: { text: "\"Hi Team, PFA status. Work is in progress. Regards.\" Lala Sir is cc'd. Visibility +100.", effects: { bossReputation: 4 }, minutes: 15, pose: "type" },
  },
  {
    id: "desk_look_busy",
    label: "Look busy (Alt+Tab)",
    requires: { todayFlags: ["logged_in"] },
    outcome: { text: "Excel open, YouTube minimised, serious face on. Nobody suspects anything.", effects: { mentalHealth: 4, productivity: -3, energy: 2 }, minutes: 20, pose: "type", emote: "dots" },
  },
];

// ---------------------------------------------------------------------------
// Interactions
// ---------------------------------------------------------------------------

export const INTERACTIONS: MapInteraction[] = [
  // ------------------------------------------------------------ the player's own desk
  {
    objectId: "poi:myDesk",
    roomId: "devfloor",
    objectType: "desk",
    displayName: "Your Desk (B3)",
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
    availableActions: deskActions,
  },

  // ------------------------------------------------------------ founder's cabin
  {
    objectId: "poi:reviewTable",
    roomId: "review",
    objectType: "founder-desk",
    displayName: "Lala Sir's Desk",
    interactionType: "approval",
    target: { kind: "poi", id: "reviewTable", slot: 2 },
    availableActions: LALA_ACTIONS,
  },
  {
    objectId: "poi:reviewScreen",
    roomId: "review",
    objectType: "tv",
    displayName: "Lala Sir's TV",
    interactionType: "inspect",
    target: { kind: "poi", id: "reviewScreen" },
    availableActions: [
      {
        id: "tv_watch",
        label: "Watch the motivational video",
        oncePerDay: true,
        outcome: { text: "\"Your salary is not your worth. Your hard work is your worth.\" Lala Sir sees you watching and approves.", effects: { bossReputation: 3, mentalHealth: -3 }, minutes: 15, pose: "think" },
      },
    ],
  },

  // ------------------------------------------------------------ meeting room
  {
    objectId: "poi:meetingSofa",
    roomId: "meeting",
    objectType: "meeting",
    displayName: "Meeting Room",
    interactionType: "meeting",
    target: { kind: "poi", id: "meetingSofa" },
    availableActions: [
      {
        id: "meeting_attend",
        label: "Attend the status meeting",
        oncePerDay: true,
        requires: { minDay: 2 },
        prompt: "Rakesh opens a 43-tab Excel. \"Quick round, 5 minutes.\" It is never 5 minutes.",
        choices: [
          { id: "speak", label: "Speak up with a plan", outcome: { text: "You propose a realistic timeline. Rakesh writes it down and promises the client half of it.", effects: { bossReputation: 5, mentalHealth: -3 }, setTodayFlags: ["meeting_attended"], minutes: 45, pose: "present", decision: "Spoke up in the status meeting" } },
          { id: "notes", label: "Quietly take notes", outcome: { text: "You become the official Minutes Of Meeting person. Forever.", effects: { productivity: 3, energy: -3 }, setTodayFlags: ["meeting_attended"], minutes: 45, pose: "think" } },
          { id: "scope", label: "Challenge the scope", outcome: { text: "\"Is the demo even possible by 4?\" Silence. Rakesh: \"Let's take this offline.\" Brave.", effects: { bossReputation: -5, mentalHealth: 6 }, relationships: { rakesh: -5 }, setTodayFlags: ["meeting_attended"], minutes: 40, pose: "talk", decision: "Challenged the scope in a meeting" } },
        ],
      },
      {
        id: "meeting_client_call",
        label: "Join the client call",
        requires: { missionActive: "r_client_call", minTime: H(17), notTodayFlags: ["client_call_done"] },
        outcome: { text: "\"Can you hear me? You're on mute. No, YOU are on mute.\" 70 minutes later, the client is happy.", effects: { energy: -10, bossReputation: 4 }, setTodayFlags: ["client_call_done"], minutes: 70, pose: "talk" },
      },
      {
        id: "meeting_nap",
        label: "Hide here for a power nap",
        outcome: { text: "Fifteen glorious minutes on the round sofa. Shankar saw you. Shankar sees everything.", effects: { energy: 12, bossReputation: -2 }, relationships: { shankar: -1 }, minutes: 15, pose: "idle", emote: "dots" },
      },
    ],
  },
  {
    objectId: "poi:issueBoard",
    roomId: "meeting",
    objectType: "noticeboard",
    displayName: "Noticeboard",
    interactionType: "read",
    target: { kind: "poi", id: "issueBoard" },
    availableActions: [
      {
        id: "notice_read",
        label: "Read today's notices",
        variants: [
          { text: "NOTICE: Fun Friday is mandatory. Attendance will be marked. Fun will be measured.", minutes: 5, effects: { mentalHealth: -1 }, pose: "think" },
          { text: "NOTICE: Salary will be credited on the 1st, 7th or 15th, subject to client payment and planetary positions.", minutes: 5, effects: { salarySatisfaction: -2 }, pose: "think" },
          { text: "NOTICE: Please do not keep tiffin in the server room. The servers are vegetarian.", minutes: 5, effects: { mentalHealth: 2 }, pose: "think" },
          { text: "NOTICE: Office timing is 9:30 to 6:30. Leaving at 6:30 is, however, a choice.", minutes: 5, pose: "think" },
        ],
      },
      {
        id: "notice_rules",
        label: "Read the company rules",
        oncePerDay: true,
        outcome: { text: "Rule 1: Lala Sir is always right. Rule 2: If Lala Sir is wrong, see Rule 1. Rule 3: No chai after 5 PM (nobody follows rule 3).", minutes: 5, pose: "think", emote: "question" },
      },
    ],
  },

  // ------------------------------------------------------------ work floor
  {
    objectId: "poi:branchBoard",
    roomId: "devfloor",
    objectType: "progress-board",
    displayName: "Project Progress Board",
    interactionType: "read",
    target: { kind: "poi", id: "branchBoard" },
    availableActions: [
      {
        id: "board_update",
        label: "Update your task status",
        requires: { todayFlags: ["logged_in"] },
        oncePerDay: true,
        outcome: { text: "You move your sticky note from 'In Progress' to 'Almost Done'. It has been 'Almost Done' since 2021.", effects: { bossReputation: 2 }, minutes: 10, pose: "present" },
      },
    ],
  },
  {
    objectId: "poi:activityBoard",
    roomId: "devfloor",
    objectType: "updates-board",
    displayName: "Daily Updates Board",
    interactionType: "read",
    target: { kind: "poi", id: "activityBoard" },
    availableActions: [
      {
        id: "updates_read",
        label: "Read the daily updates",
        outcome: { text: "Client escalations, a birthday cake reminder and three 'urgent' tasks with no owner. Business as usual.", minutes: 5, effects: { mentalHealth: -1 }, pose: "think" },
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
        id: "huddle_sync",
        label: "Quick sync with the team",
        oncePerDay: true,
        outcome: { text: "Five people, one whiteboard, zero markers that work. You still unblock yourself.", effects: { productivity: 4 }, progress: { auto: 8 }, minutes: 20, pose: "talk" },
      },
    ],
  },
  {
    objectId: "poi:pairing",
    roomId: "devfloor",
    objectType: "pairing",
    displayName: "Pairing Station",
    interactionType: "desk",
    target: { kind: "poi", id: "pairing" },
    availableActions: [
      {
        id: "pair_amit",
        label: "Pair with Amit",
        requires: { todayFlags: ["logged_in"] },
        oncePerDay: true,
        outcome: { text: "Amit fixes in 10 minutes what took you 2 hours, then explains nothing. Still counts.", effects: { productivity: 6, mentalHealth: -2 }, progress: { auto: 25 }, relationships: { amit: 3 }, minutes: 40, pose: "think" },
      },
    ],
  },
  {
    objectId: "poi:aiTerminal",
    roomId: "devfloor",
    objectType: "chatbot",
    displayName: "Office ChatBot Kiosk",
    interactionType: "inspect",
    target: { kind: "poi", id: "aiTerminal" },
    availableActions: [
      {
        id: "bot_ask",
        label: "Ask the chatbot for advice",
        variants: [
          { text: "ChatBot: \"Have you tried working harder?\" It was trained on Lala Sir's WhatsApp forwards.", minutes: 5, pose: "type" },
          { text: "ChatBot: \"Your leave balance is: 0. Your work balance is: infinite.\"", minutes: 5, effects: { mentalHealth: -1 }, pose: "type" },
          { text: "ChatBot: \"Tip: Ctrl+S before Lala Sir walks by.\" Genuinely useful.", minutes: 5, effects: { productivity: 1 }, pose: "type" },
        ],
      },
    ],
  },
  {
    objectId: "poi:exitDoor",
    roomId: "devfloor",
    objectType: "exit",
    displayName: "Biometric & Main Door",
    interactionType: "exit",
    target: { kind: "poi", id: "exitDoor" },
    availableActions: [
      {
        id: "exit_punch_out",
        label: "Punch out",
        prompt: "The biometric machine blinks. It takes three tries to read your thumb.",
        choices: [
          { id: "go_home", label: "Punch out and go home", requires: { minTime: PROPER_LEAVING_MINUTE }, outcome: { text: "Beep. Another day survived.", say: "Bye everyone!", endDay: true, minutes: 0 } },
          { id: "leave_closing", label: "Leave at official closing time", requires: { minTime: COMPANY.officeHours.end, maxTime: PROPER_LEAVING_MINUTE - 1 }, outcome: { text: "Lala Sir, from his cabin: \"Half day?\" You pretend not to hear.", say: "Bye…", effects: { bossReputation: -6, mentalHealth: 6 }, decision: "Left 'early' at official closing time", endDay: true } },
          { id: "leave_early", label: "Sneak out early", requires: { maxTime: COMPANY.officeHours.end - 1 }, outcome: { text: "You tiptoe past the cabin. Shankar sees you. By morning, so does everyone.", say: "Shh…", effects: { bossReputation: -12, mentalHealth: 8 }, decision: "Sneaked out of office early", endDay: true } },
          { id: "stay_back", label: "Stay back a little longer", requires: { maxTime: PROPER_LEAVING_MINUTE - 1 }, outcome: { text: "You sit back down. Nobody leaves before Lala Sir. Lala Sir never leaves.", effects: { bossReputation: 3, mentalHealth: -5 }, minutes: 45 } },
        ],
      },
    ],
  },

  // ------------------------------------------------------------ reception
  {
    objectId: "poi:receptionDesk",
    roomId: "reception",
    objectType: "reception-desk",
    displayName: "Reception Desk",
    interactionType: "talk",
    target: { kind: "poi", id: "receptionDesk" },
    availableActions: RECEPTION_ACTIONS,
  },
  {
    objectId: "npc:kavita",
    roomId: "reception",
    objectType: "npc",
    displayName: "Kavita",
    interactionType: "talk",
    target: { kind: "actor", actorId: "kavita" },
    availableActions: RECEPTION_ACTIONS,
  },
  {
    objectId: "poi:waitingArea",
    roomId: "reception",
    objectType: "waiting-sofa",
    displayName: "Waiting Sofa",
    interactionType: "break",
    target: { kind: "poi", id: "waitingArea" },
    availableActions: [
      {
        id: "wait_candidates",
        label: "Chat with interview candidates",
        oncePerDay: true,
        variants: [
          { text: "The candidate asks about work-life balance. You laugh for slightly too long.", effects: { mentalHealth: 3, productivity: -2 }, minutes: 15, pose: "talk", emote: "dots" },
          { text: "He is interviewing for your role, at double your salary. He seems nice.", effects: { salarySatisfaction: -6, mentalHealth: -2 }, minutes: 10, pose: "talk", emote: "alert", decision: "Met a candidate interviewing for your role" },
        ],
      },
      {
        id: "wait_hide",
        label: "Hide here from Rakesh",
        outcome: { text: "Nobody from the floor ever comes to reception. Twenty peaceful minutes.", effects: { mentalHealth: 5, energy: 4, bossReputation: -2 }, minutes: 20 },
      },
    ],
  },
  {
    objectId: "poi:awardsShelf",
    roomId: "reception",
    objectType: "awards-shelf",
    displayName: "Awards Shelf",
    interactionType: "inspect",
    target: { kind: "poi", id: "awardsShelf" },
    availableActions: [
      {
        id: "awards_read",
        label: "Read the awards",
        outcome: { text: "'Best Emerging Startup — Ward No. 7, 2016'. 'Lala Sir — Visionary of the Month' (printed in-house).", effects: { mentalHealth: 2 }, minutes: 5, emote: "star" },
      },
    ],
  },

  // ------------------------------------------------------------ cafeteria
  {
    objectId: "poi:cafeCounter",
    roomId: "cafeteria",
    objectType: "food-counter",
    displayName: "Food Counter",
    interactionType: "break",
    target: { kind: "poi", id: "cafeCounter" },
    availableActions: [
      {
        id: "cafe_thali",
        label: "Buy a veg thali (Rs 80)",
        oncePerDay: true,
        requires: { minTime: H(12, 30) },
        variants: [
          { text: "Dal, sabzi, four rotis and a gulab jamun the size of a coin. Energy restored.", say: "Thali time!", effects: { energy: 22, mentalHealth: 4, salarySatisfaction: -2 }, minutes: 35, emote: "heart" },
          { text: "The paneer is 'out of stock'. Again. Still, rotis are rotis.", say: "Phir se aloo…", effects: { energy: 18, mentalHealth: 1, salarySatisfaction: -2 }, minutes: 35, emote: "dots" },
        ],
      },
      {
        id: "cafe_samosa",
        label: "Grab a samosa",
        outcome: { text: "Hot samosa, cold chutney. A small, oily happiness.", say: "Ek samosa!", effects: { energy: 7, mentalHealth: 3, productivity: -1 }, minutes: 10, emote: "heart" },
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
    availableActions: [
      {
        id: "cafe_team_lunch",
        label: "Have lunch with the team",
        oncePerDay: true,
        requires: { minTime: H(12, 30) },
        prompt: "Two tables are half full. Where do you sit?",
        choices: [
          { id: "devs", label: "With Amit and Pooja", outcome: { text: "Talk turns to bad code and worse managers. You fit right in.", effects: { mentalHealth: 6, energy: 6 }, relationships: { amit: 4, pooja: 4 }, minutes: 40, pose: "talk", decision: "Lunched with the developers" } },
          { id: "bunty", label: "Next to Bunty (Lala Sir's nephew)", outcome: { text: "Forty minutes on crypto. But he mentions you to his uncle.", effects: { bossReputation: 4, mentalHealth: -4 }, relationships: { bunty: 6 }, minutes: 40, pose: "talk", decision: "Lunched with Bunty" } },
          { id: "alone", label: "Alone, scrolling reels", outcome: { text: "Peace, quiet and 200 reels about quitting your job.", effects: { mentalHealth: 3, salarySatisfaction: -2 }, minutes: 30 } },
        ],
      },
    ],
  },

  // ------------------------------------------------------------ pantry
  {
    objectId: "poi:coffee",
    roomId: "lounge",
    objectType: "chai-counter",
    displayName: "Chai Counter",
    interactionType: "break",
    target: { kind: "poi", id: "coffee" },
    availableActions: [
      {
        id: "pantry_chai",
        label: "Take a chai break",
        variants: [
          { text: "Shankar's adrak chai. Energy restored. Overheard: Rakesh is interviewing elsewhere.", say: "Ahh, chai.", effects: { energy: 15, mentalHealth: 5, productivity: -2 }, setTodayFlags: ["chai"], minutes: 15, emote: "coffee" },
          { text: "Cutting chai and a Parle-G. Overheard: Bunty crashed the company car into the gate. Again.", say: "Ek aur chai!", effects: { energy: 15, mentalHealth: 6, productivity: -2 }, setTodayFlags: ["chai"], minutes: 15, emote: "coffee" },
          { text: "Elaichi chai. Overheard: appraisals are 'delayed' because Lala Sir bought a new car.", say: "Chai is life.", effects: { energy: 14, mentalHealth: 4, salarySatisfaction: -2 }, setTodayFlags: ["chai"], minutes: 15, emote: "coffee" },
        ],
      },
    ],
  },
  {
    objectId: "poi:lounge",
    roomId: "lounge",
    objectType: "pantry-table",
    displayName: "Pantry Table",
    interactionType: "break",
    target: { kind: "poi", id: "lounge" },
    availableActions: [
      {
        id: "pantry_tiffin",
        label: "Eat your tiffin",
        oncePerDay: true,
        requires: { minTime: H(12, 30) },
        outcome: { text: "Rajma chawal from home. Three colleagues 'just taste' it. You get half.", say: "Lunch time!", effects: { energy: 20, mentalHealth: 4 }, minutes: 30, emote: "heart" },
      },
      {
        id: "pantry_gossip",
        label: "Gossip with colleagues",
        outcome: { text: "You learn who is resigning, who is dating, and that the AC remote is in Lala Sir's drawer.", effects: { mentalHealth: 4, productivity: -3 }, minutes: 15, pose: "talk", emote: "dots" },
      },
    ],
  },

  // ------------------------------------------------------------ IT room
  {
    objectId: "poi:serverRacks",
    roomId: "server",
    objectType: "cctv",
    displayName: "CCTV & Server Racks",
    interactionType: "inspect",
    target: { kind: "poi", id: "serverRacks" },
    availableActions: [
      {
        id: "cctv_check",
        label: "Peek at the CCTV monitor",
        oncePerDay: true,
        outcome: { text: "Sixteen camera feeds. Fifteen point at the work floor. One points at Lala Sir's car.", minutes: 5, pose: "investigate" },
      },
    ],
  },
  {
    objectId: "poi:serverConsole",
    roomId: "server",
    objectType: "helpdesk",
    displayName: "IT Helpdesk",
    interactionType: "helpdesk",
    target: { kind: "poi", id: "serverConsole" },
    availableActions: [
      {
        id: "it_ticket",
        label: "Raise an IT ticket",
        variants: [
          { text: "Ticket #4521: 'Mouse not working.' Status: Have you tried another mouse?", minutes: 10, effects: { mentalHealth: -2 }, pose: "type" },
          { text: "Ticket #4522: 'Need VPN access.' Status: VPN is a privilege, not a right.", minutes: 10, effects: { mentalHealth: -2 }, pose: "type" },
          { text: "Ticket #4523: 'Laptop has 4 GB RAM.' Status: Close Chrome tabs.", minutes: 10, effects: { mentalHealth: -1, productivity: 1 }, pose: "type" },
        ],
      },
    ],
  },

  // ------------------------------------------------------------ people
  {
    objectId: "npc:lala",
    roomId: "review",
    objectType: "npc",
    displayName: "Lala Sir",
    interactionType: "talk",
    target: { kind: "poi", id: "reviewTable", slot: 2 },
    availableActions: LALA_ACTIONS,
  },
  {
    objectId: "npc:rakesh",
    roomId: "devfloor",
    objectType: "npc",
    displayName: "Rakesh",
    interactionType: "talk",
    target: { kind: "actor", actorId: "rakesh" },
    availableActions: [
      {
        id: "rakesh_intro",
        label: "Introduce yourself",
        requires: { notFlags: ["met_manager"] },
        prompt: "Rakesh doesn't look up from Excel. \"Ah, new joinee. Good. Sharma Sweets login button is not working. 5 minute fix. EOD please.\"",
        choices: [
          { id: "yes", label: "\"Yes sir, EOD done!\"", outcome: { text: "Rakesh finally looks up and smiles. You have made a promise you do not understand.", npcSay: "Good attitude!", effects: { bossReputation: 4, mentalHealth: -3 }, relationships: { rakesh: 5 }, setFlags: ["met_manager"], startMissions: ["m_login_bug"], minutes: 15, pose: "talk", decision: "Promised the login fix by EOD" } },
          { id: "doc", label: "\"Is there a requirements doc?\"", outcome: { text: "\"Doc? We are agile.\" He forwards you a 2017 email thread with 84 replies.", npcSay: "We are agile, boss.", effects: { productivity: 4 }, relationships: { rakesh: -2 }, setFlags: ["met_manager"], startMissions: ["m_login_bug"], minutes: 20, pose: "talk" } },
          { id: "eod", label: "\"Which EOD exactly?\"", outcome: { text: "\"Client's EOD. They are in New Jersey.\" So… tomorrow morning? Or tonight? Yes.", npcSay: "US time, obviously.", effects: { mentalHealth: 2 }, setFlags: ["met_manager"], startMissions: ["m_login_bug"], minutes: 15, pose: "talk" } },
        ],
      },
      {
        id: "rakesh_submit_login",
        label: "Submit the login fix",
        requires: { missionActive: "m_login_bug", progressAtLeast: { login_bug: 100 }, notFlags: ["login_bug_submitted"] },
        outcome: { text: "Rakesh clicks the button. It works. He emails the client: \"As discussed, I have fixed it.\"", npcSay: "Good. Next task tomorrow.", effects: { bossReputation: 3 }, relationships: { rakesh: 5 }, setFlags: ["login_bug_submitted"], minutes: 10, pose: "present", emote: "check" },
      },
      {
        id: "rakesh_status",
        label: "Give a status update",
        requires: { flags: ["met_manager"] },
        oncePerDay: true,
        outcome: { text: "You say 'in progress' three different ways. Rakesh updates cell F42 to green.", npcSay: "Keep it up, EOD!", effects: { bossReputation: 3 }, relationships: { rakesh: 2 }, minutes: 10, pose: "talk" },
      },
      {
        id: "rakesh_extension",
        label: "Ask for a deadline extension",
        requires: { flags: ["met_manager"] },
        oncePerDay: true,
        prompt: "Rakesh sighs like you asked for a kidney.",
        choices: [
          { id: "polite", label: "Politely explain the blockers", outcome: { text: "\"OK, I'll tell the client tomorrow morning.\" He won't. But the pressure eases.", npcSay: "Let me check.", effects: { mentalHealth: 5, bossReputation: -3 }, relationships: { rakesh: -2 }, minutes: 15, pose: "talk", decision: "Asked Rakesh for more time" } },
          { id: "never", label: "Never mind, I'll manage", outcome: { text: "\"That's the spirit!\" Your spirit disagrees.", npcSay: "That's the spirit!", effects: { bossReputation: 2, mentalHealth: -4 }, minutes: 5, pose: "talk" } },
        ],
      },
    ],
  },
  {
    objectId: "npc:neha",
    roomId: "devfloor",
    objectType: "npc",
    displayName: "Neha (HR)",
    interactionType: "talk",
    target: { kind: "actor", actorId: "neha" },
    availableActions: [
      {
        id: "neha_leave",
        label: "Ask about the leave policy",
        oncePerDay: true,
        outcome: { text: "\"Leave is allowed with 3 weeks' notice, a medical certificate and manager, founder and astrologer approval.\"", npcSay: "Policy is policy! 😊", effects: { mentalHealth: -2 }, setFlags: ["asked_hr_policy"], minutes: 10, pose: "talk" },
      },
      {
        id: "neha_salary",
        label: "Ask when salary comes",
        oncePerDay: true,
        outcome: { text: "\"Salary comes on time! Time is relative, though.\" She hands you a Fun Friday form.", npcSay: "Fun Friday is mandatory!", effects: { salarySatisfaction: -3 }, setFlags: ["asked_hr_policy"], minutes: 10, pose: "talk" },
      },
      {
        id: "neha_self_review",
        label: "Submit your self-review",
        requires: { missionActive: "r_appraisal", notTodayFlags: ["self_review_submitted"] },
        outcome: { text: "You rate yourself 4/5. Neha suggests 3/5 'to leave room for growth'.", npcSay: "Room for growth!", effects: { mentalHealth: -2 }, setTodayFlags: ["self_review_submitted"], minutes: 30, pose: "talk" },
      },
    ],
  },
  {
    objectId: "npc:amit",
    roomId: "devfloor",
    objectType: "npc",
    displayName: "Amit",
    interactionType: "talk",
    target: { kind: "actor", actorId: "amit" },
    availableActions: [
      {
        id: "amit_help",
        label: "Ask for help with your task",
        requires: { todayFlags: ["logged_in"] },
        oncePerDay: true,
        outcome: { text: "Amit sighs, takes your keyboard, types for 4 minutes and says \"see\". You did not see. But it works.", npcSay: "See? Simple.", effects: { productivity: 4 }, progress: { auto: 20 }, relationships: { amit: 2 }, minutes: 20, pose: "talk" },
      },
      {
        id: "amit_chai",
        label: "Bring him a chai",
        oncePerDay: true,
        outcome: { text: "Amit's eyes soften. \"You're alright, kid.\" Mentorship unlocked.", npcSay: "Thanks yaar.", effects: { energy: -2, mentalHealth: 2 }, relationships: { amit: 8 }, minutes: 10, pose: "talk", emote: "heart" },
      },
    ],
  },
  {
    objectId: "npc:bunty",
    roomId: "lounge",
    objectType: "npc",
    displayName: "Bunty",
    interactionType: "talk",
    target: { kind: "actor", actorId: "bunty" },
    availableActions: [
      {
        id: "bunty_talk",
        label: "Make small talk",
        outcome: { text: "He shows you twelve reels of his Goa trip. You laugh at the right moments. Survival skills.", npcSay: "Bro, see this one!", effects: { mentalHealth: -3 }, relationships: { bunty: 4 }, minutes: 15, pose: "talk" },
      },
    ],
  },
  {
    objectId: "npc:shankar",
    roomId: "lounge",
    objectType: "npc",
    displayName: "Shankar",
    interactionType: "talk",
    target: { kind: "actor", actorId: "shankar" },
    availableActions: [
      {
        id: "shankar_chai_desk",
        label: "Request chai at your desk",
        outcome: { text: "Shankar nods. Fifteen minutes later, chai appears at your desk. Magic.", npcSay: "Bhejta hoon.", effects: { energy: 8 }, relationships: { shankar: 2 }, setTodayFlags: ["chai"], minutes: 5, pose: "talk" },
      },
      {
        id: "shankar_gossip",
        label: "Ask for office gossip",
        oncePerDay: true,
        variants: [
          { text: "\"Lala Sir is planning a 'family outing'. It's a client site visit.\"", npcSay: "Kisi ko mat batana!", relationships: { shankar: 2 }, effects: { mentalHealth: 2 }, minutes: 10, pose: "talk" },
          { text: "\"Neha madam is hiring your replacement. Just kidding. Maybe.\"", npcSay: "Mazaak tha!", relationships: { shankar: 2 }, effects: { mentalHealth: -2 }, minutes: 10, pose: "talk" },
        ],
      },
    ],
  },
  {
    objectId: "npc:iyer",
    roomId: "devfloor",
    objectType: "npc",
    displayName: "Iyer Uncle (Accounts)",
    interactionType: "talk",
    target: { kind: "actor", actorId: "iyer" },
    availableActions: [
      {
        id: "iyer_salary",
        label: "Ask about your salary",
        oncePerDay: true,
        outcome: { text: "\"Client payment is pending. Once Sharma Sweets pays, you will be paid. Have patience.\"", npcSay: "Patience, young man.", effects: { salarySatisfaction: -4 }, setFlags: ["asked_accounts_salary"], minutes: 10, pose: "talk" },
      },
      {
        id: "iyer_reimburse",
        label: "Submit a travel reimbursement",
        oncePerDay: true,
        prompt: "Iyer Uncle adjusts his glasses. \"Original bill? Manager signature? Founder signature? Form 7B?\"",
        choices: [
          { id: "fight", label: "Fight for your ₹240 auto fare", outcome: { text: "After 30 minutes and two signatures, he approves ₹180. 'Rounding.'", npcSay: "₹180. Final.", effects: { salarySatisfaction: 3, energy: -5 }, relationships: { iyer: -3 }, minutes: 30, pose: "talk" } },
          { id: "drop", label: "Let it go", outcome: { text: "Some battles are not worth ₹240.", effects: { salarySatisfaction: -2, mentalHealth: 2 }, minutes: 5, pose: "talk" } },
        ],
      },
    ],
  },
  {
    objectId: "npc:pooja",
    roomId: "devfloor",
    objectType: "npc",
    displayName: "Pooja (QA)",
    interactionType: "talk",
    target: { kind: "actor", actorId: "pooja" },
    availableActions: [
      {
        id: "pooja_test",
        label: "Ask her to test your work",
        requires: { todayFlags: ["logged_in"] },
        oncePerDay: true,
        outcome: { text: "She finds 6 bugs, 2 of which are features. The rest you fix right there.", npcSay: "Found one. Found another.", effects: { productivity: 3, mentalHealth: -2 }, progress: { auto: 12 }, relationships: { pooja: 3 }, minutes: 25, pose: "talk" },
      },
    ],
  },
  {
    objectId: "npc:vikram",
    roomId: "devfloor",
    objectType: "npc",
    displayName: "Vikram (IT)",
    interactionType: "talk",
    target: { kind: "actor", actorId: "vikram" },
    availableActions: [
      {
        id: "vikram_signoff",
        label: "Get the deployment signed off",
        requires: { missionActive: "r_deploy", progressAtLeast: { deploy: 100 }, notTodayFlags: ["deploy_signed_off"] },
        outcome: { text: "\"Did you take a backup?\" \"…Yes.\" Signed off. You take a backup immediately after.", npcSay: "Backup liya na?", setTodayFlags: ["deploy_signed_off"], relationships: { vikram: 3 }, minutes: 15, pose: "talk", emote: "check" },
      },
      {
        id: "vikram_laptop",
        label: "Request a better laptop",
        oncePerDay: true,
        outcome: { text: "\"Ticket raised. ETA: next financial year. Meanwhile, close Chrome.\"", npcSay: "Restart karke dekho.", effects: { mentalHealth: -2 }, minutes: 10, pose: "talk" },
      },
    ],
  },
  {
    objectId: "npc:sneha",
    roomId: "devfloor",
    objectType: "npc",
    displayName: "Sneha",
    interactionType: "talk",
    target: { kind: "actor", actorId: "sneha" },
    availableActions: [
      {
        id: "sneha_button",
        label: "Ask her opinion on the button colour",
        oncePerDay: true,
        outcome: { text: "Twenty minutes on 'brand blue' versus 'trust blue'. You pick the one she wanted. Friendship +1.", npcSay: "Trust blue, obviously.", effects: { productivity: 2 }, relationships: { sneha: 4 }, minutes: 20, pose: "talk" },
      },
    ],
  },
];

export const INTERACTION_BY_ID: Record<string, MapInteraction> = Object.fromEntries(INTERACTIONS.map((i) => [i.objectId, i]));

/** Every action by id (actions shared between objects resolve to the same entry). */
export const ACTION_BY_ID: Record<string, GameAction> = Object.fromEntries(INTERACTIONS.flatMap((i) => i.availableActions.map((a) => [a.id, a])));
