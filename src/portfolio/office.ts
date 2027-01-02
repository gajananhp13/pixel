/**
 * OFFICE CONFIGURATION — what each existing map object, room and bot means in
 * Gajanan's portfolio office. Nothing moves on the map: objects keep their coordinates and get
 * a portfolio destination instead. To point an object somewhere else, change
 * its entry here; the engine never needs to know.
 */
import type { PoiId, RoomId } from "@/animation/types";

export type PanelId = "about" | "skills" | "projects" | "whiteboard" | "experience" | "achievements" | "server" | "devboard" | "contact" | "guide" | "gallery" | "resume" | "demos" | "computer";

export interface PanelRequest {
  id: PanelId;
  /** Optional deep link: a project id, an architecture id, a server node id… */
  focus?: string;
}

export interface ObjectConfig {
  name: string;
  description: string;
  /** "[E] <verb> <name>" */
  verb: string;
  panel: PanelRequest;
}

export const PANEL_TITLES: Record<PanelId, string> = {
  about: "About Gajanan",
  skills: "Developer Workstation",
  projects: "Project Showcase",
  whiteboard: "Engineering Whiteboard",
  experience: "Meeting Room · Experience",
  achievements: "Achievement Shelf",
  server: "Server Room · AI & Infra",
  devboard: "Product Roadmap Board",
  contact: "Contact & Resume",
  guide: "Visitor Guide",
  gallery: "Gallery",
  resume: "Resume",
  demos: "Seminar Hall · Talks",
  computer: "My Computer",
};

export const OBJECTS: Record<PoiId, ObjectConfig> = {
  reviewTable: { name: "Gajanan's Desk", description: "Who I am, what I focus on, and where to find me.", verb: "Meet Gajanan at", panel: { id: "about" } },
  reviewScreen: { name: "Profile Screen", description: "Links, contact details and the resume.", verb: "Open", panel: { id: "contact" } },
  myDesk: { name: "Developer Workstation", description: "The technologies I work with, by category.", verb: "Explore", panel: { id: "computer" } },
  branchBoard: { name: "Engineering Whiteboard", description: "Interactive architecture diagrams for my projects.", verb: "Explore", panel: { id: "whiteboard" } },
  activityBoard: { name: "Product Roadmap Board", description: "Backlog → In progress → Testing → Deployed, from real projects.", verb: "Inspect", panel: { id: "devboard" } },
  huddle: { name: "Product Showcase Table", description: "Every product I've built, in detail.", verb: "Explore", panel: { id: "projects" } },
  pairing: { name: "Product Lab Desks", description: "Where products get built: open a project.", verb: "Explore", panel: { id: "projects" } },
  aiTerminal: { name: "Demo Kiosk", description: "Scrapify, live: try the deployed app.", verb: "Use", panel: { id: "projects", focus: "scrapify" } },
  issueBoard: { name: "Career Timeline Wall", description: "Where I've worked and what I did there.", verb: "Read", panel: { id: "experience" } },
  meetingSofa: { name: "Meeting Table", description: "Professional experience records.", verb: "Review", panel: { id: "experience" } },
  serverRacks: { name: "AI & Infra Racks", description: "Agents, RAG, LLM integrations, APIs and cloud.", verb: "Inspect", panel: { id: "server" } },
  serverConsole: { name: "Infra Console", description: "Cloud infrastructure and deployment.", verb: "Open", panel: { id: "server", focus: "cloud" } },
  coffee: { name: "Coffee Machine", description: "Grab a chai and get in touch.", verb: "Use", panel: { id: "contact" } },
  lounge: { name: "Skill Workbench", description: "Every language, framework and tool in my stack.", verb: "Browse", panel: { id: "skills" } },
  exitDoor: { name: "Exit", description: "Contact details and resume before you go.", verb: "Leave via", panel: { id: "contact" } },
  receptionDesk: { name: "Reception", description: "Where everything is in the office.", verb: "Ask", panel: { id: "guide" } },
  waitingArea: { name: "Visitor Sofa", description: "Prefer reading? Open the quick portfolio.", verb: "Rest at", panel: { id: "guide" } },
  socialWall: { name: "Social Wall", description: "GitHub, LinkedIn, portfolio and email.", verb: "Connect at", panel: { id: "contact" } },
  trophyCase: { name: "Hall of Fame", description: "Hackathon wins, rankings and milestones.", verb: "Browse", panel: { id: "achievements" } },
  resumeTable: { name: "Resume Table", description: "A stack of resumes. Take one.", verb: "Read", panel: { id: "resume" } },
  auditoriumScreen: { name: "Presentation Screen", description: "Project demo talks.", verb: "Attend", panel: { id: "demos" } },
  auditoriumPosters: { name: "Registration Desk", description: "Today's talks. Pick one to attend.", verb: "Check", panel: { id: "demos" } },
  awardsShelf: { name: "Achievement Shelf", description: "Hackathons, awards and rankings.", verb: "Look at", panel: { id: "achievements" } },
};

export const ROOMS_CONFIG: Record<RoomId, { name: string; description: string }> = {
  review: { name: "Gajanan's Cabin", description: "My desk and profile screen: who I am and how to reach me." },
  devfloor: { name: "Product Floor", description: "Workstation, engineering whiteboard, roadmap board and the product showcase." },
  meeting: { name: "Meeting Room", description: "Professional experience records and the career timeline." },
  lounge: { name: "Tech Skill Workshop", description: "My languages, frameworks and tools, laid out on the workbenches." },
  server: { name: "Server Room", description: "AI agents, RAG pipelines, LLM integrations, backend APIs and cloud." },
  reception: { name: "Reception", description: "Visitor guide, achievement shelf and the exit." },
  auditorium: { name: "Seminar Hall", description: "Project demos presented like tech talks." },
};

/** Office bots: each one points visitors to a destination. */
export const BOT_GUIDES: Record<string, { title: string; line: string; panel: PanelRequest }> = {
  guru: { title: "Cabin bot", line: "Gajanan's desk is right here. Want the introduction?", panel: { id: "about" } },
  priya: { title: "Product bot", line: "Three products so far. Shall I open the showcase?", panel: { id: "projects" } },
  kodi: { title: "Engineering bot", line: "Every node on the whiteboard is clickable. Try it!", panel: { id: "whiteboard" } },
  hype: { title: "Showcase bot", line: "Have you seen the achievement shelf at reception?", panel: { id: "achievements" } },
  munim: { title: "Roadmap bot", line: "I keep the roadmap board honest. Backlog to deployed.", panel: { id: "devboard" } },
  bugsy: { title: "QA bot", line: "Things move to Deployed only after testing. Look at the board.", panel: { id: "devboard" } },
  uptime: { title: "Infra bot", line: "The server room explains the AI and cloud side.", panel: { id: "server" } },
  pixel: { title: "Design bot", line: "The workstation lists every technology in the stack.", panel: { id: "skills" } },
  reva: { title: "Reception bot", line: "Welcome to Gajanan's portfolio office! I can point you anywhere.", panel: { id: "guide" } },
  arjun: { title: "Careers bot", line: "The meeting room has the experience records.", panel: { id: "experience" } },
  meera: { title: "Contact bot", line: "Want to get in touch? The resume is one click away.", panel: { id: "contact" } },
};

/** Lines bots say while wandering (replaces founder-game chatter). */
export const OFFICE_CHAT = [
  "Ship it!",
  "Is this a feature or a bug?",
  "Tests are green.",
  "Deploying to Vercel…",
  "Who moved the whiteboard?",
  "RAG > guessing.",
  "Prompt looks good.",
  "Typed it in TypeScript.",
  "Server lights look healthy.",
  "PR approved!",
];

export const COFFEE_CHAT = ["Chai ☕ loading…", "One more chai!", "2-minute break", "Coffee = commits"];

/** Destinations listed in the visitor guide and HUD, in walking order. */
export const GUIDE: { panel: PanelId; poi: PoiId; room: RoomId }[] = [
  { panel: "about", poi: "reviewTable", room: "review" },
  { panel: "skills", poi: "myDesk", room: "devfloor" },
  { panel: "projects", poi: "huddle", room: "devfloor" },
  { panel: "whiteboard", poi: "branchBoard", room: "devfloor" },
  { panel: "devboard", poi: "activityBoard", room: "devfloor" },
  { panel: "experience", poi: "meetingSofa", room: "meeting" },
  { panel: "server", poi: "serverRacks", room: "server" },
  { panel: "achievements", poi: "awardsShelf", room: "reception" },
  { panel: "demos", poi: "auditoriumScreen", room: "auditorium" },
  { panel: "contact", poi: "exitDoor", room: "reception" },
];
