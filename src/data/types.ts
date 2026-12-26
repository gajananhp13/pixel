export type HairStyle =
  | "short"
  | "bob"
  | "long"
  | "spiky"
  | "bun"
  | "ponytail"
  | "curly"
  | "buzz";

export interface Appearance {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  shirt: string;
  pants: string;
  shoes: string;
  glasses?: boolean;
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
  /** GitHub avatar (real contributors only). */
  avatarUrl?: string;
  /** Bots (dependabot, github-actions…) never get a desk. */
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
  /** Link to the repository on GitHub (real repositories only). */
  url?: string;
  private?: boolean;
  /** Counters: fixed baselines for mock repositories, live numbers for GitHub ones. */
  baseline: {
    stars: number;
    openIssues: number;
    openPRs: number;
    commitsToday: number;
    branches: string[];
  };
}

// ---------------------------------------------------------------------------
// Repository state shared by the mock simulator, the server and the UI.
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

// ---------------------------------------------------------------------------
// Workspace: what the UI shows. "mock" is the Phase 1 simulator; "github" is
// real data from the signed-in user's GitHub App installations.
// ---------------------------------------------------------------------------

export type WorkspaceMode = "mock" | "github";

export interface WorkspaceUser {
  login: string;
  name: string;
  avatarUrl?: string;
}

export interface WorkspacePayload {
  mode: WorkspaceMode;
  /** Why the workspace is mock: GitHub is not configured on the server, or nobody is signed in. */
  reason?: "not_configured" | "signed_out";
  /** True when the server can start a GitHub sign-in. */
  signInAvailable?: boolean;
  /** Where "Sign in" goes: GitHub, or the development-only login. */
  signInUrl?: string;
  /** Link to install the GitHub App on more repositories. */
  installUrl?: string;
  org: string;
  user?: WorkspaceUser;
  repos: Repository[];
  /** Developers with a desk in the office (at most one per workstation). */
  team: Developer[];
  /** Everyone who appears in the activity, including people without a desk and bots. */
  people: Developer[];
  snapshots: RepoSnapshot[];
  /** ISO time of the last completed repository sync, if any. */
  syncedAt?: string;
  /** True while a background sync for this user's repositories is running. */
  syncing?: boolean;
}
