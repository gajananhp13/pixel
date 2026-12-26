/**
 * Mutable state of the "smart" props in the office: the main branch board,
 * the activity board, the review screen, the issue board and the CI/CD
 * pipeline in the server room. The AnimationManager writes, the renderer reads.
 */
import type { Tone } from "@/animation/types";

export interface BoardCommit {
  sha: string;
  color: string;
  at: number;
  merge?: boolean;
  prNumber?: number;
}

export interface BranchLane {
  name: string;
  commits: BoardCommit[];
  status: "active" | "conflict" | "merging";
  since: number;
  prNumber?: number;
}

export interface ActivityLine {
  id: string;
  text: string;
  tone: Tone;
  color: string;
  at: number;
  wallClock: number;
}

export interface IssueNote {
  number: number;
  title: string;
  repoId: string;
  color: string;
  addedAt: number;
  removingAt?: number;
}

export interface ReviewState {
  prNumber: number;
  title: string;
  state: "open" | "approved" | "merged" | "conflict";
  authorColor: string;
  repoId: string;
  at: number;
}

export interface ServerState {
  status: "idle" | "failure" | "success";
  label: string;
  since: number;
}

const NOTE_COLORS: Record<string, string> = {
  "checkout-api": "#fde68a",
  "web-dashboard": "#fbcfe8",
  "infra-pipelines": "#bae6fd",
  "design-system": "#bbf7d0",
};

export class WorldProps {
  main: BoardCommit[] = [];
  lanes: BranchLane[] = [];
  activity: ActivityLine[] = [];
  notes: IssueNote[] = [];
  review: ReviewState | null = null;
  server: ServerState = { status: "idle", label: "No checks yet", since: 0 };
  boardRepoLabel = "main";

  noteColor(repoId: string) {
    return NOTE_COLORS[repoId] ?? "#fef3c7";
  }

  addCommit(branch: string, sha: string, color: string, now: number) {
    if (branch === "main" || branch === "master") {
      this.main.push({ sha, color, at: now });
      if (this.main.length > 14) this.main.shift();
      return;
    }
    let lane = this.lanes.find((l) => l.name === branch);
    if (!lane) {
      lane = { name: branch, commits: [], status: "active", since: now };
      this.lanes.push(lane);
      if (this.lanes.length > 3) this.lanes.shift();
    }
    lane.commits.push({ sha, color, at: now });
    if (lane.commits.length > 5) lane.commits.shift();
  }

  merge(branch: string, prNumber: number, color: string, now: number) {
    let lane = this.lanes.find((l) => l.name === branch);
    if (!lane) {
      lane = { name: branch, commits: [{ sha: "", color, at: now }], status: "active", since: now, prNumber };
      this.lanes.push(lane);
      if (this.lanes.length > 3) this.lanes.shift();
    }
    lane.status = "merging";
    lane.since = now;
    lane.prNumber = prNumber;
  }

  conflict(branch: string, prNumber: number, color: string, now: number) {
    let lane = this.lanes.find((l) => l.name === branch);
    if (!lane) {
      lane = { name: branch, commits: [{ sha: "", color, at: now }], status: "conflict", since: now, prNumber };
      this.lanes.push(lane);
      if (this.lanes.length > 3) this.lanes.shift();
    }
    lane.status = "conflict";
    lane.since = now;
    lane.prNumber = prNumber;
  }

  /** Called every frame: finish merge animations. */
  tick(now: number) {
    for (const lane of [...this.lanes]) {
      if (lane.status === "merging" && now - lane.since > 1.6) {
        this.lanes = this.lanes.filter((l) => l !== lane);
        this.main.push({ sha: "", color: lane.commits[lane.commits.length - 1]?.color ?? "#a78bfa", at: now, merge: true, prNumber: lane.prNumber });
        if (this.main.length > 14) this.main.shift();
      }
    }
    this.notes = this.notes.filter((n) => !(n.removingAt && now - n.removingAt > 1.2));
  }

  pushActivity(line: Omit<ActivityLine, "wallClock">) {
    this.activity.unshift({ ...line, wallClock: Date.now() });
    if (this.activity.length > 6) this.activity.pop();
  }

  addNote(repoId: string, number: number, title: string, now: number) {
    if (this.notes.some((n) => n.number === number && n.repoId === repoId && !n.removingAt)) return;
    this.notes.push({ number, title, repoId, color: this.noteColor(repoId), addedAt: now });
    if (this.notes.length > 12) this.notes.shift();
  }

  removeNote(repoId: string, number: number, now: number) {
    const note = this.notes.find((n) => n.number === number && n.repoId === repoId && !n.removingAt);
    if (note) note.removingAt = now;
  }

  reset() {
    this.main = [];
    this.lanes = [];
    this.activity = [];
    this.notes = [];
    this.review = null;
    this.server = { status: "idle", label: "No checks yet", since: 0 };
  }
}
