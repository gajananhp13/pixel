/**
 * PORTFOLIO CONTENT — every fact shown in Gajanan Patange · Portfolio lives here.
 * Components and the game world only read these structures, so adding a
 * project, skill or achievement never touches the engine or the UI code.
 *
 * Rule: real information only. No invented metrics, customers, revenue or
 * awards. Anything not yet built is marked `status: "planned"`.
 */

export interface LinkItem {
  label: string;
  href: string;
  kind: "github" | "linkedin" | "portfolio" | "email" | "live" | "resume" | "other";
}

export const PROFILE = {
  name: "Gajanan Patange",
  role: "Forward Deployed Engineer",
  company: "Ethosh",
  location: "Pune, India",
  education: "Final-year B.Tech, Computer Science",
  intro:
    "I build full-stack products and AI-powered features: healthcare applications with React, TypeScript, FastAPI and AWS at work, and AI tools like Scrapify on my own time.",
  focus: ["Full-stack development", "AI engineering", "LLM applications", "RAG systems", "AI agents", "Backend engineering", "Cloud deployments"],
  /** From the public GitHub profile README. */
  funFact: "Lazy but efficient in work.",
};

/** Contact email: the public address on github.com/gajananhp13. */
export const EMAIL = "gajananpatangepg@gmail.com";

/**
 * Drop the PDF at public/resume.pdf. If it is missing, resume buttons fall
 * back to the portfolio site instead of showing a broken link.
 */
export const RESUME = { url: "/resume.pdf", fileName: "Gajanan-Patange-Resume.pdf", fallback: "https://gpatange.vercel.app" };

export const LINKS: LinkItem[] = [
  { label: "GitHub", href: "https://github.com/gajananhp13", kind: "github" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/gajanan-patange-820498259/", kind: "linkedin" },
  { label: "Portfolio", href: "https://gpatange.vercel.app", kind: "portfolio" },
  { label: "Email", href: `mailto:${EMAIL}`, kind: "email" },
];

// ---------------------------------------------------------------------------
// Skills (no proficiency percentages, on purpose)
// ---------------------------------------------------------------------------

export interface SkillGroup {
  id: string;
  title: string;
  /** Monitor colour on the workstation. */
  color: string;
  skills: { name: string; usedIn?: string[] }[];
}

export const SKILLS: SkillGroup[] = [
  {
    id: "frontend",
    title: "Frontend",
    color: "#38bdf8",
    skills: [
      { name: "React.js", usedIn: ["Ethosh", "Coditas", "BeachRecs"] },
      { name: "Next.js", usedIn: ["Scrapify", "Portfolio"] },
      { name: "JavaScript", usedIn: ["Coditas"] },
      { name: "TypeScript", usedIn: ["Ethosh", "Scrapify", "Portfolio"] },
      { name: "Tailwind CSS", usedIn: ["BeachRecs", "Portfolio"] },
    ],
  },
  {
    id: "backend",
    title: "Backend",
    color: "#4ade80",
    skills: [
      { name: "Python", usedIn: ["Ethosh"] },
      { name: "FastAPI", usedIn: ["Ethosh"] },
      { name: "Node.js", usedIn: ["Scrapify"] },
      { name: "REST APIs", usedIn: ["Ethosh"] },
    ],
  },
  {
    id: "ai",
    title: "AI Engineering",
    color: "#a78bfa",
    skills: [
      { name: "LLMs", usedIn: ["Scrapify", "BeachRecs"] },
      { name: "RAG" },
      { name: "LangChain" },
      { name: "AI agents" },
      { name: "Generative AI", usedIn: ["Ethosh", "Scrapify"] },
    ],
  },
  {
    id: "cloud",
    title: "Cloud & Tools",
    color: "#fbbf24",
    skills: [
      { name: "AWS S3", usedIn: ["Ethosh"] },
      { name: "AWS EC2", usedIn: ["Ethosh"] },
      { name: "AWS Bedrock", usedIn: ["Ethosh"] },
      { name: "Git" },
      { name: "GitHub", usedIn: ["Coditas"] },
      { name: "PostgreSQL" },
      { name: "Supabase" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Architecture diagrams (whiteboard + project pages)
// ---------------------------------------------------------------------------

export type NodeLayer = "frontend" | "backend" | "api" | "database" | "ai" | "cloud" | "external";

export interface ArchNode {
  id: string;
  label: string;
  layer: NodeLayer;
  /** Position on a 100 × 60 grid. */
  x: number;
  y: number;
  detail: string;
  planned?: boolean;
}

export interface Architecture {
  id: string;
  title: string;
  note?: string;
  nodes: ArchNode[];
  edges: { from: string; to: string; label?: string }[];
}

export const LAYER_COLOR: Record<NodeLayer, string> = {
  frontend: "#38bdf8",
  backend: "#4ade80",
  api: "#22d3ee",
  database: "#f472b6",
  ai: "#a78bfa",
  cloud: "#fbbf24",
  external: "#94a3b8",
};

export const LAYER_LABEL: Record<NodeLayer, string> = {
  frontend: "Frontend",
  backend: "Backend",
  api: "API",
  database: "Data",
  ai: "AI service",
  cloud: "Cloud",
  external: "External",
};

export const ARCHITECTURES: Architecture[] = [
  {
    id: "scrapify",
    title: "Scrapify",
    nodes: [
      { id: "ui", label: "Next.js UI", layer: "frontend", x: 10, y: 30, detail: "React Server Components and a responsive UI with dark/light themes. Scrape history stays in the browser's local storage: no database, no tracking." },
      { id: "api", label: "Server routes", layer: "api", x: 36, y: 30, detail: "Serverless Next.js routes take a URL, run the scrape and hand the content to the AI step." },
      { id: "scraper", label: "Playwright scraper", layer: "backend", x: 62, y: 12, detail: "Loads the page and extracts headings, paragraphs, links, images, tables and JSON-LD." },
      { id: "site", label: "Target website", layer: "external", x: 88, y: 12, detail: "Any public page the visitor wants to extract." },
      { id: "genkit", label: "Genkit flow", layer: "ai", x: 62, y: 48, detail: "Orchestrates the model call that summarises and classifies the extracted content." },
      { id: "gemini", label: "Gemini", layer: "ai", x: 88, y: 48, detail: "Google's Gemini model produces the summary and classification." },
      { id: "export", label: "Exporter", layer: "backend", x: 36, y: 52, detail: "Turns structured results into JSON, CSV, Excel or a ZIP download." },
      { id: "redis", label: "Upstash Redis", layer: "database", x: 10, y: 52, detail: "Keeps visitor and scrape counters for the live statistics." },
      { id: "host", label: "Vercel", layer: "cloud", x: 36, y: 8, detail: "Hosts the app at scrapifyit.vercel.app." },
    ],
    edges: [
      { from: "ui", to: "api", label: "URL" },
      { from: "api", to: "scraper" },
      { from: "scraper", to: "site", label: "fetch" },
      { from: "api", to: "genkit" },
      { from: "genkit", to: "gemini", label: "prompt" },
      { from: "api", to: "export" },
      { from: "api", to: "redis", label: "stats" },
      { from: "host", to: "api" },
    ],
  },
  {
    id: "beachrecs",
    title: "BeachRecs",
    nodes: [
      { id: "ui", label: "React + Tailwind", layer: "frontend", x: 12, y: 30, detail: "The web app visitors use to explore beaches and read safety information." },
      { id: "map", label: "Leaflet map", layer: "frontend", x: 40, y: 10, detail: "Interactive map that places beaches and lets visitors pick one." },
      { id: "firebase", label: "Firebase", layer: "database", x: 40, y: 50, detail: "Backend services and data storage for the app." },
      { id: "ai", label: "Gemini AI", layer: "ai", x: 70, y: 30, detail: "Generates AI-powered safety guidance and recommendations for a chosen beach." },
      { id: "tiles", label: "Map tiles", layer: "external", x: 70, y: 8, detail: "Map imagery rendered by Leaflet." },
    ],
    edges: [
      { from: "ui", to: "map" },
      { from: "ui", to: "firebase", label: "data" },
      { from: "ui", to: "ai", label: "ask" },
      { from: "map", to: "tiles" },
    ],
  },
  {
    id: "100x-resume",
    title: "100x Resume (concept)",
    note: "Concept stage: every component below is planned, not built.",
    nodes: [
      { id: "app", label: "Web app", layer: "frontend", x: 12, y: 30, detail: "Where candidates and recruiters would view verified profiles and fit reports.", planned: true },
      { id: "verify", label: "Verification workflows", layer: "backend", x: 42, y: 12, detail: "Planned workflows that check the claims on a candidate's profile.", planned: true },
      { id: "integrations", label: "Integrations", layer: "external", x: 74, y: 12, detail: "Planned connections to the external sources used for verification.", planned: true },
      { id: "fit", label: "Job-fit engine", layer: "ai", x: 42, y: 48, detail: "Planned analysis that compares a verified profile against a job description.", planned: true },
      { id: "store", label: "Profile store", layer: "database", x: 74, y: 48, detail: "Planned storage for candidate profiles and verification results.", planned: true },
    ],
    edges: [
      { from: "app", to: "verify" },
      { from: "verify", to: "integrations" },
      { from: "app", to: "fit" },
      { from: "fit", to: "store" },
      { from: "verify", to: "store" },
    ],
  },
  {
    id: "startup-hq",
    title: "Interactive portfolio (this site)",
    nodes: [
      { id: "next", label: "Next.js 16 app", layer: "frontend", x: 12, y: 30, detail: "App Router with React 19 and Tailwind v4. Hosts the game canvas and the portfolio panels." },
      { id: "engine", label: "Canvas 2D engine", layer: "backend", x: 42, y: 10, detail: "A small custom engine: depth-sorted sprites, A* movement, a camera and particle effects. No game framework." },
      { id: "state", label: "zustand stores", layer: "database", x: 42, y: 50, detail: "UI state, open panels and the visitor's position in the office." },
      { id: "content", label: "Portfolio data", layer: "api", x: 74, y: 30, detail: "Typed data files (profile, skills, projects, experience). Every office object points to an entry here." },
      { id: "vercel", label: "Static hosting", layer: "cloud", x: 74, y: 52, detail: "Runs fully in the browser: no backend, database or tracking." },
    ],
    edges: [
      { from: "next", to: "engine" },
      { from: "next", to: "state" },
      { from: "engine", to: "content", label: "object → entry" },
      { from: "state", to: "content" },
      { from: "vercel", to: "next" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export interface Project {
  id: string;
  number: string;
  name: string;
  tagline: string;
  status: "live" | "shipped" | "planned";
  statusLabel: string;
  problem: string;
  description: string;
  stack: string[];
  features: { text: string; planned?: boolean }[];
  decisions: { title: string; why: string }[];
  architectureId?: string;
  achievement?: string;
  links: LinkItem[];
  /** Pixel "screenshot" colours for the in-game preview screen. */
  palette: [string, string, string];
}

export const PROJECTS: Project[] = [
  {
    id: "scrapify",
    number: "01",
    name: "Scrapify",
    tagline: "AI-powered web scraping and structured information extraction.",
    status: "live",
    statusLabel: "Live",
    problem: "Getting clean, structured data out of a web page usually means writing a custom scraper and then reading everything yourself.",
    description: "Paste a URL: Scrapify extracts the page's structure, summarises and classifies it with Gemini, and exports the result in the format you need.",
    stack: ["Next.js", "TypeScript", "Playwright", "Genkit", "Gemini", "Upstash Redis"],
    features: [
      { text: "Website extraction: headings, paragraphs, links, images, tables and JSON-LD" },
      { text: "AI summarisation and classification with Gemini" },
      { text: "Structured data extraction" },
      { text: "Exports to JSON, CSV, Excel or ZIP" },
      { text: "Private history in local storage (no database, no tracking)" },
      { text: "Responsive UI with dark and light themes" },
    ],
    decisions: [
      { title: "Serverless routes", why: "Scraping runs per request, so there is no server to keep alive between visits." },
      { title: "History in the browser", why: "Keeping history in local storage means no user data is stored on a server." },
      { title: "Genkit around Gemini", why: "A flow layer keeps prompts and model calls in one place, separate from the UI." },
    ],
    architectureId: "scrapify",
    links: [
      { label: "GitHub", href: "https://github.com/gajananhp13/Scrapify", kind: "github" },
      { label: "Live app", href: "https://scrapifyit.vercel.app", kind: "live" },
    ],
    palette: ["#0f172a", "#22d3ee", "#a78bfa"],
  },
  {
    id: "beachrecs",
    number: "02",
    name: "BeachRecs",
    tagline: "AI-powered beach safety platform.",
    status: "shipped",
    statusLabel: "Hackathon MVP",
    problem: "Visitors pick beaches without knowing whether they are safe to visit.",
    description: "An interactive map of beaches with safety information and AI-generated guidance, built as an MVP for a hackathon.",
    stack: ["React.js", "Tailwind CSS", "Leaflet.js", "Firebase", "Gemini AI"],
    features: [
      { text: "Interactive beach map with Leaflet" },
      { text: "Beach safety information" },
      { text: "AI-powered guidance with Gemini" },
      { text: "Firebase backend" },
    ],
    decisions: [
      { title: "Leaflet for maps", why: "Lightweight, open-source mapping that fits a fast hackathon build." },
      { title: "Firebase", why: "Managed backend services, so hackathon time went into the product instead of infrastructure." },
    ],
    architectureId: "beachrecs",
    achievement: "Runner-Up Honorable Mention, The Ultimate MVP Hackathon",
    links: [{ label: "GitHub", href: "https://github.com/gajananhp13/Project-AG-Beachrecs-", kind: "github" }],
    palette: ["#0c4a6e", "#38bdf8", "#fde68a"],
  },
  {
    id: "100x-resume",
    number: "03",
    name: "100x Resume",
    tagline: "Candidate verification and job-fit intelligence.",
    status: "planned",
    statusLabel: "Concept",
    problem: "Recruiters cannot easily verify what a resume claims, or tell how well a candidate fits a specific role.",
    description: "A platform concept that verifies candidate profiles and scores their fit for a job. It is in the concept and architecture stage: nothing below is presented as built.",
    stack: ["Planned: web app", "Verification workflows", "AI job-fit analysis"],
    features: [
      { text: "Candidate profile verification workflows", planned: true },
      { text: "Integrations with external sources for verification", planned: true },
      { text: "Job-fit analysis against a job description", planned: true },
    ],
    decisions: [{ title: "Verification first", why: "A fit score is only useful if the profile it scores has been checked." }],
    architectureId: "100x-resume",
    links: [],
    palette: ["#1e1b4b", "#f472b6", "#fbbf24"],
  },
];

// ---------------------------------------------------------------------------
// Experience
// ---------------------------------------------------------------------------

export interface Experience {
  id: string;
  company: string;
  role: string;
  period: string;
  current?: boolean;
  summary: string;
  points: string[];
  stack: string[];
  /** Company logo (public/assets/logos) and the crop of the mark inside the file. */
  logo?: { src: string; crop: { x: number; y: number; w: number; h: number }; bg?: string };
}

export const EXPERIENCE: Experience[] = [
  {
    id: "ethosh",
    company: "Ethosh",
    role: "Forward Deployed Engineer",
    period: "July 2026 – Present",
    current: true,
    summary: "Building full-stack healthcare applications and AI-powered features.",
    points: [
      "Full-stack healthcare applications",
      "Frontends in React and TypeScript",
      "Backends in FastAPI and Python",
      "AWS S3, EC2 and Bedrock",
      "JWT authentication and role-based authorization",
      "AI-powered application development",
      "CI/CD and deployment workflows",
    ],
    stack: ["React", "TypeScript", "FastAPI", "Python", "AWS", "JWT"],
    logo: { src: "/assets/logos/ethosh.jpg", crop: { x: 40, y: 78, w: 688, h: 140 } },
  },
  {
    id: "coditas",
    company: "Coditas",
    role: "Associate Software Engineer Intern",
    period: "January 2026 – May 2026",
    summary: "Frontend development and delivery tooling.",
    points: ["React.js development", "JavaScript and ES6+", "Debugging and structured logging", "GitHub Actions", "CI/CD improvements"],
    stack: ["React", "JavaScript", "GitHub Actions"],
    logo: { src: "/assets/logos/coditas.png", crop: { x: 40, y: 43, w: 220, h: 64 } },
  },
];

// ---------------------------------------------------------------------------
// Achievements
// ---------------------------------------------------------------------------

export interface Achievement {
  id: string;
  title: string;
  event: string;
  kind: "award" | "rank" | "hackathon";
  detail: string;
  link?: LinkItem;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "mvp-hackathon",
    title: "Runner-Up Honorable Mention",
    event: "The Ultimate MVP Hackathon",
    kind: "award",
    detail: "Awarded for BeachRecs, the AI-powered beach safety platform.",
    link: { label: "BeachRecs on GitHub", href: "https://github.com/gajananhp13/Project-AG-Beachrecs-", kind: "github" },
  },
  { id: "win-social-good", title: "Winner", event: "The Ultimate Social Good MVP (virtual hackathon)", kind: "award", detail: "Virtual hackathon winner." },
  { id: "win-hawkhacks", title: "Winner", event: "HawkHacks (virtual hackathon)", kind: "award", detail: "Virtual hackathon winner." },
  { id: "mst-newwro", title: "2nd Runner-Up", event: "MST x Newwro Hackathon", kind: "award", detail: "Second runner-up." },
  { id: "dipex", title: "Finalist", event: "DIPEX-2025 State-Level Project Competition", kind: "award", detail: "State-level finalist." },
  { id: "interviewbit", title: "1st institute rank", event: "InterviewBit", kind: "rank", detail: "Ranked first in my institute on InterviewBit." },
  { id: "cocubes", title: "Score of 585", event: "CoCubes assessment", kind: "rank", detail: "CoCubes aptitude and technical assessment." },
  {
    id: "sih-2025",
    title: "Smart Tourism project",
    event: "Smart India Hackathon 2025",
    kind: "hackathon",
    detail: "Hackathon build.",
    link: { label: "Repository", href: "https://github.com/gajananhp13/SIH2025-Project-Smart-tourism", kind: "github" },
  },
  {
    id: "algorand-series-2",
    title: "Algorand Hack Series 2 project",
    event: "Algorand Hack Series 2",
    kind: "hackathon",
    detail: "Hackathon build on Algorand.",
    link: { label: "Repository", href: "https://github.com/gajananhp13/Algorand-Hack-Series-2-project", kind: "github" },
  },
  {
    id: "algohack",
    title: "GoldChain: DeFi on Algorand",
    event: "AlgoHack",
    kind: "hackathon",
    detail: "Hackathon build.",
    link: { label: "Repository", href: "https://github.com/gajananhp13/GoldChain-Defi-on-Algorand-Algohack-Project", kind: "github" },
  },
  {
    id: "zetaquest",
    title: "ZetaQuest",
    event: "ZetaChain Vibeathon",
    kind: "hackathon",
    detail: "Hackathon build on ZetaChain.",
    link: { label: "Repository", href: "https://github.com/gajananhp13/ZetaQuest-Zetachain-Vibeathon", kind: "github" },
  },
  {
    id: "webmind",
    title: "Insightful Designs",
    event: "Webmind Innovation Hackathon",
    kind: "hackathon",
    detail: "Hackathon build.",
    link: { label: "Repository", href: "https://github.com/gajananhp13/Insightful-Designs-webmind-innovation-hackathon", kind: "github" },
  },
  // Event organizing: add entries here (kind "hackathon" or a new kind) with real names and roles.
];

// ---------------------------------------------------------------------------
// Server room: AI and infrastructure
// ---------------------------------------------------------------------------

export interface ServerNode {
  id: string;
  label: string;
  color: string;
  what: string;
  how: string;
  tools: string[];
}

export const SERVER_NODES: ServerNode[] = [
  {
    id: "agents",
    label: "AI Agents",
    color: "#a78bfa",
    what: "An LLM that plans steps and calls tools (APIs, search, code) in a loop until a task is done.",
    how: "One of my focus areas: designing tool definitions, guarding each step, and keeping a human in the loop where it matters.",
    tools: ["LLMs", "LangChain", "Tool calling"],
  },
  {
    id: "rag",
    label: "RAG Pipelines",
    color: "#f472b6",
    what: "Retrieval-augmented generation: fetch the relevant documents first, then let the model answer from them instead of from memory.",
    how: "Chunking, embedding and retrieval in front of the model, so answers stay grounded in the source data.",
    tools: ["RAG", "LangChain", "Vector search"],
  },
  {
    id: "llm",
    label: "LLM Integrations",
    color: "#22d3ee",
    what: "Wiring a model into a product: prompts, structured outputs, streaming and error handling.",
    how: "Gemini through Genkit in Scrapify, Gemini in BeachRecs, AWS Bedrock in AI-powered work at Ethosh.",
    tools: ["Gemini", "Genkit", "AWS Bedrock"],
  },
  {
    id: "api",
    label: "Backend APIs",
    color: "#4ade80",
    what: "The services that sit between the UI, the data and the models.",
    how: "FastAPI and Python services with JWT authentication and role-based authorization at Ethosh; serverless Next.js routes in Scrapify.",
    tools: ["FastAPI", "Python", "Node.js", "REST", "JWT"],
  },
  {
    id: "cloud",
    label: "Cloud Infrastructure",
    color: "#fbbf24",
    what: "Where it all runs: storage, compute, managed AI services and the pipelines that deploy them.",
    how: "AWS S3, EC2 and Bedrock at Ethosh, CI/CD with GitHub Actions, and Vercel for my own projects.",
    tools: ["AWS S3", "AWS EC2", "AWS Bedrock", "GitHub Actions", "Vercel"],
  },
];

// ---------------------------------------------------------------------------
// Product development board (real projects, real stages)
// ---------------------------------------------------------------------------

export type BoardColumn = "backlog" | "progress" | "testing" | "deployed";

export const BOARD_COLUMNS: { id: BoardColumn; label: string; color: string }[] = [
  { id: "backlog", label: "Backlog", color: "#94a3b8" },
  { id: "progress", label: "In progress", color: "#38bdf8" },
  { id: "testing", label: "Testing", color: "#fbbf24" },
  { id: "deployed", label: "Deployed", color: "#4ade80" },
];

export interface BoardTask {
  id: string;
  projectId: string;
  title: string;
  column: BoardColumn;
  detail: string;
}

export const BOARD_TASKS: BoardTask[] = [
  { id: "t1", projectId: "scrapify", title: "Page extraction", column: "deployed", detail: "Headings, paragraphs, links, images, tables and JSON-LD from any public page." },
  { id: "t2", projectId: "scrapify", title: "Gemini summaries", column: "deployed", detail: "AI summarisation and classification through a Genkit flow." },
  { id: "t3", projectId: "scrapify", title: "JSON / CSV / Excel export", column: "deployed", detail: "Structured results downloadable in several formats." },
  { id: "t4", projectId: "beachrecs", title: "Beach map + safety info", column: "deployed", detail: "Hackathon MVP: Leaflet map, safety information and Gemini guidance." },
  { id: "t5", projectId: "startup-hq", title: "Interactive pixel portfolio", column: "testing", detail: "This site: the office game turned into an explorable portfolio." },
  { id: "t6", projectId: "100x-resume", title: "Verification architecture", column: "progress", detail: "Designing how candidate claims get verified before any fit scoring." },
  { id: "t7", projectId: "100x-resume", title: "Job-fit analysis", column: "backlog", detail: "Planned: compare a verified profile against a job description." },
  { id: "t8", projectId: "100x-resume", title: "External integrations", column: "backlog", detail: "Planned: connect the sources used for verification." },
];

/** How a product moves from idea to deployment (shown on the board). */
export const WORKFLOW = [
  { step: "Problem", text: "Start from a real problem and who has it." },
  { step: "Prototype", text: "Build the smallest version that proves the idea." },
  { step: "Build", text: "Typed code, clear boundaries between UI, API and AI." },
  { step: "Test", text: "Try it end to end, fix what breaks." },
  { step: "Deploy", text: "Ship it, with CI/CD doing the repetitive work." },
];

// ---------------------------------------------------------------------------
// GALLERY — your own photos. Drop image files in public/gallery/ and list them
// here; empty slots show as "add a photo" frames, never stock pictures.
// ---------------------------------------------------------------------------

export interface Photo {
  src: string;
  caption: string;
  date?: string;
  place?: string;
}

export const GALLERY: Photo[] = [
  // { src: "/gallery/hackathon.jpg", caption: "Demo day at the hackathon", date: "2025", place: "Pune" },
];

/** Frames shown in the gallery room even before photos are added. */
export const GALLERY_SLOTS = 8;

// ---------------------------------------------------------------------------
// Demo Theater: project demo videos
// ---------------------------------------------------------------------------

export interface Demo {
  id: string;
  title: string;
  tagline: string;
  /** Self-hosted file under public/videos, e.g. "/videos/scrapify.mp4". Plays on the in-world screen. */
  mp4?: string;
  /** YouTube / Loom embed URL, e.g. "https://www.youtube-nocookie.com/embed/VIDEO_ID". Plays in the panel. */
  embed?: string;
  color: string;
}

/** Add `mp4` or `embed` to a demo and it plays in the theater. Without either it shows "coming soon". */
export const DEMOS: Demo[] = [
  { id: "scrapify", title: "Scrapify", tagline: "AI web scraping with summaries and CSV / Excel export", color: "#38bdf8" },
  { id: "beachrecs", title: "BeachRecs", tagline: "Beach safety map with AI guidance", color: "#34d399" },
  { id: "100x-resume", title: "100x Resume", tagline: "A resume tool concept", color: "#f472b6" },
];
