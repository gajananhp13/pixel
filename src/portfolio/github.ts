/**
 * Live GitHub data for the dashboard on the wall and the computer's terminal.
 * Uses the public REST API (no token): recent push events give commits,
 * branches and an activity heatmap. Cached in localStorage for 10 minutes.
 */
export const GH_USER = "gajananhp13";
const CACHE_KEY = "gh-live-v2";
/** Public, no-token mirror of the profile contribution calendar (third-party service). */
const CALENDAR_URL = `https://github-contributions-api.jogruber.de/v4/${"gajananhp13"}?y=last`;
const TTL_MS = 10 * 60 * 1000;

export interface GhCommit {
  sha: string;
  message: string;
  repo: string;
  branch: string;
  at: number; // ms
}

export interface GhData {
  status: "idle" | "loading" | "ready" | "error";
  fetchedAt: number;
  commits: GhCommit[]; // newest first
  /** commits per day, key YYYY-MM-DD */
  days: Record<string, number>;
  /** Full-year contribution calendar (oldest first); empty when the calendar service is unreachable. */
  calendar: { date: string; count: number; level: number }[];
  calendarTotal: number;
  repos: { name: string; pushedAt: number; language: string | null; stars: number }[];
  error?: string;
}

let data: GhData = { status: "idle", fetchedAt: 0, commits: [], days: {}, calendar: [], calendarTotal: 0, repos: [] };

/** Current and longest daily streaks from the calendar (today may still be empty). */
export function streaks(cal: GhData["calendar"]) {
  let longest = 0;
  let run = 0;
  for (const d of cal) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let current = 0;
  let i = cal.length - 1;
  if (i >= 0 && cal[i].count === 0) i--;
  for (; i >= 0 && cal[i].count > 0; i--) current++;
  return { current, longest };
}
const listeners = new Set<() => void>();

export const getGithub = () => data;
export function subscribeGithub(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const set = (next: GhData) => {
  data = next;
  for (const fn of listeners) fn();
};

export const dayKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function timeAgo(ms: number) {
  const s = Math.max(1, Math.floor((Date.now() - ms) / 1000));
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

interface PushEvent {
  type: string;
  created_at: string;
  repo: { name: string };
  payload: { ref?: string; commits?: { sha: string; message: string; author?: { name?: string } }[] };
}

/** Load once (or when the cache is older than 10 minutes). Safe to call every frame. */
export async function ensureGithub() {
  if (typeof window === "undefined" || data.status === "loading") return;
  if (data.status === "ready" && Date.now() - data.fetchedAt < TTL_MS) return;
  if (data.status === "error" && Date.now() - data.fetchedAt < 60_000) return;
  if (data.status === "idle") {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as GhData;
        if (Date.now() - cached.fetchedAt < TTL_MS) {
          set({ ...cached, status: "ready" });
          return;
        }
        data = { ...cached, status: "idle" }; // show stale data while refreshing
      }
    } catch {
      /* ignore bad cache */
    }
  }
  set({ ...data, status: "loading" });
  try {
    const calP = fetch(CALENDAR_URL)
      .then((r) => (r.ok ? (r.json() as Promise<{ total?: Record<string, number>; contributions?: { date: string; count: number; level: number }[] }>) : null))
      .catch(() => null);
    const [evRes, repoRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GH_USER}/events/public?per_page=100`),
      fetch(`https://api.github.com/users/${GH_USER}/repos?sort=pushed&per_page=8`),
    ]);
    if (!evRes.ok) throw new Error(`GitHub ${evRes.status}`);
    const events = (await evRes.json()) as PushEvent[];
    const repos = repoRes.ok ? ((await repoRes.json()) as { name: string; pushed_at: string; language: string | null; stargazers_count: number }[]) : [];
    const commits: GhCommit[] = [];
    const days: Record<string, number> = {};
    for (const e of events) {
      if (e.type !== "PushEvent") continue;
      const at = Date.parse(e.created_at);
      const branch = (e.payload.ref ?? "refs/heads/main").replace("refs/heads/", "");
      for (const c of e.payload.commits ?? []) {
        commits.push({ sha: c.sha.slice(0, 7), message: c.message.split("\n")[0], repo: e.repo.name.split("/")[1] ?? e.repo.name, branch, at });
        days[dayKey(at)] = (days[dayKey(at)] ?? 0) + 1;
      }
    }
    commits.sort((a, b) => b.at - a.at);
    const cal = await calP;
    const calendar = (cal?.contributions ?? []).slice(-371);
    set({
      status: "ready",
      fetchedAt: Date.now(),
      commits,
      days,
      calendar,
      calendarTotal: calendar.reduce((n, d) => n + d.count, 0),
      repos: repos.map((r) => ({ name: r.name, pushedAt: Date.parse(r.pushed_at), language: r.language, stars: r.stargazers_count })),
    });
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
      /* storage blocked */
    }
  } catch (err) {
    set({ ...data, status: "error", fetchedAt: Date.now(), error: err instanceof Error ? err.message : "network error" });
  }
}
