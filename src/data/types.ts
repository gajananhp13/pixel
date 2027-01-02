export type HairStyle =
  | "short"
  | "bob"
  | "long"
  | "spiky"
  | "bun"
  | "ponytail"
  | "curly"
  | "curlytop"
  | "formal"
  | "buzz";

export interface Appearance {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  shirt: string;
  pants: string;
  shoes: string;
  glasses?: boolean;
  /** Clear / light glasses frames instead of dark ones. */
  clearGlasses?: boolean;
  /** Jacket over a white shirt. */
  blazer?: boolean;
  mustache?: boolean;
  stubble?: boolean;
  headphones?: string;
}

export interface Developer {
  id: string;
  name: string;
  handle: string;
  role: string;
  /** Repositories this developer usually works in. */
  repoIds: string[];
  /** Workstation id from the office layout. */
  deskId: string;
  appearance: Appearance;
  /** Accent color used in UI chips and the name tag. */
  color: string;
  /** Optional avatar image. */
  avatarUrl?: string;
  /** Bots never get a desk. */
  isBot?: boolean;
  /** The player's own avatar: never wanders off on its own. */
  isPlayer?: boolean;
  /** Standing spot for people without a workstation (founder, office assistant). */
  home?: { tx: number; ty: number; face: "up" | "down" | "left" | "right" };
}

export interface Repository {
  id: string;
  fullName: string;
  description: string;
  language: string;
  defaultBranch: string;
  /** Optional external link. */
  url?: string;
  private?: boolean;
  /** Counters: fixed baselines for the mock product areas. */
  baseline: {
    stars: number;
    openIssues: number;
    openPRs: number;
    commitsToday: number;
    branches: string[];
  };
}

// ---------------------------------------------------------------------------
// Product-area state shared by the mock simulator and the UI.
// ---------------------------------------------------------------------------

export interface PullRequestSummary {
  number: number;
  repoId: string;
  title: string;
  branch: string;
  authorId: string;
  state: "open" | "approved" | "conflict";
  reviewerId?: string;
  openedAt: string;
  url?: string;
}

export interface IssueSummary {
  number: number;
  repoId: string;
  title: string;
  authorId: string;
  openedAt: string;
  url?: string;
}

export interface RepoSnapshot {
  repoId: string;
  pullRequests: PullRequestSummary[];
  issues: IssueSummary[];
  ci: { status: "success" | "failure" | "unknown"; workflow?: string; at?: string; reason?: string; url?: string };
  branches: string[];
  lastCommit?: { sha: string; message: string; actorId: string; at: string };
}
