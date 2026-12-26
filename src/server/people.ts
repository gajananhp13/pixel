/**
 * Real contributors -> office characters.
 *
 * Everyone in the user's repositories becomes a Developer (for names in the
 * feed). The most active humans (one per workstation) get a desk, and keep
 * it across visits through desk_assignments. Appearance is derived from the
 * login, so the same person always looks the same.
 */
import type { Appearance, Developer, HairStyle } from "@/data/types";
import { WORKSTATIONS } from "@/engine/world/officeLayout";
import { db, tx, type Row } from "./db";

const SKINS = ["#f5d0b5", "#f1c7a3", "#e8b48f", "#d9a07b", "#c68863", "#b97d5a", "#a0694a", "#8d5a3c", "#6e4530"];
const HAIR = ["#2a1b17", "#1c1917", "#120d0c", "#3b2416", "#4a2c22", "#7a4a2a", "#c58a3d", "#b4472b", "#d9c3a0", "#6b6b6b", "#5b3fa0", "#2f6f8f"];
const STYLES: HairStyle[] = ["short", "bob", "long", "spiky", "bun", "ponytail", "curly", "buzz"];
const SHIRTS = ["#f472b6", "#3b82f6", "#10b981", "#f97316", "#8b5cf6", "#eab308", "#ef4444", "#0ea5e9", "#d946ef", "#22c55e", "#14b8a6", "#f43f5e"];
const PANTS = ["#334155", "#1e293b", "#3f3f46", "#1e3a8a", "#27272a", "#374151", "#44403c", "#312e81"];
const SHOES = ["#1f2937", "#111827", "#18181b", "#292524", "#0f172a", "#1c1917"];
const ACCENTS = ["#f472b6", "#60a5fa", "#34d399", "#fb923c", "#a78bfa", "#facc15", "#f87171", "#38bdf8", "#e879f9", "#4ade80", "#2dd4bf", "#fb7185"];
const HEADPHONES = ["#ef4444", "#22d3ee", "#a3e635", "#f59e0b"];

/** FNV-1a: small, stable string hash. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function appearanceFor(login: string): { appearance: Appearance; color: string } {
  const pick = <T,>(arr: readonly T[], salt: string) => arr[hash(`${salt}:${login}`) % arr.length];
  const shirt = pick(SHIRTS, "shirt");
  return {
    appearance: {
      skin: pick(SKINS, "skin"),
      hair: pick(HAIR, "hair"),
      hairStyle: pick(STYLES, "style"),
      shirt,
      pants: pick(PANTS, "pants"),
      shoes: pick(SHOES, "shoes"),
      glasses: hash(`glasses:${login}`) % 4 === 0,
      headphones: hash(`phones:${login}`) % 5 === 0 ? pick(HEADPHONES, "phones-color") : undefined,
    },
    color: ACCENTS[SHIRTS.indexOf(shirt) % ACCENTS.length] ?? pick(ACCENTS, "accent"),
  };
}

const DESK_IDS = WORKSTATIONS.map((w) => w.id);
const ACTIVITY_DAYS = 30;

interface Activity {
  total: number;
  approvals: number;
  issues: number;
  repoIds: Set<string>;
  lastAt: string;
}

export function buildPeople(userId: number, repoIds: string[]): { team: Developer[]; people: Developer[] } {
  if (!repoIds.length) return { team: [], people: [] };
  const d = db();
  const ph = repoIds.map(() => "?").join(",");
  const since = new Date(Date.now() - ACTIVITY_DAYS * 86400_000).toISOString();

  const activity = new Map<string, Activity>();
  const touch = (login: string, repoId: string, at = "", n = 0, approvals = 0, issues = 0) => {
    if (!login || login === "github") return;
    const a = activity.get(login) ?? { total: 0, approvals: 0, issues: 0, repoIds: new Set<string>(), lastAt: "" };
    a.total += n;
    a.approvals += approvals;
    a.issues += issues;
    a.repoIds.add(repoId);
    if (at > a.lastAt) a.lastAt = at;
    activity.set(login, a);
  };

  const rows = d
    .prepare(
      `SELECT actor_id, repo_id, COUNT(*) AS n, MAX(ts) AS last_at,
              SUM(CASE WHEN type = 'pr_approved' THEN 1 ELSE 0 END) AS approvals,
              SUM(CASE WHEN type IN ('issue_created','issue_closed') THEN 1 ELSE 0 END) AS issues
         FROM events WHERE repo_id IN (${ph}) AND ts >= ? GROUP BY actor_id, repo_id`,
    )
    .all(...repoIds, since) as Row[];
  for (const r of rows) touch(String(r.actor_id), String(r.repo_id), String(r.last_at), Number(r.n), Number(r.approvals), Number(r.issues));

  // people with open work count too, even if they were quiet lately
  for (const r of d.prepare(`SELECT author, repo_id FROM pull_requests WHERE repo_id IN (${ph}) AND state IN ('open','approved','conflict')`).all(...repoIds) as Row[]) {
    touch(String(r.author), String(r.repo_id), "", 1);
  }
  for (const r of d.prepare(`SELECT author, repo_id FROM issues WHERE repo_id IN (${ph}) AND state = 'open'`).all(...repoIds) as Row[]) {
    touch(String(r.author), String(r.repo_id));
  }

  const logins = [...activity.keys()];
  const info = new Map<string, Row>();
  if (logins.length) {
    for (let i = 0; i < logins.length; i += 400) {
      const chunk = logins.slice(i, i + 400);
      for (const r of d.prepare(`SELECT * FROM contributors WHERE login IN (${chunk.map(() => "?").join(",")})`).all(...chunk) as Row[]) info.set(String(r.login), r);
    }
  }
  const isBot = (login: string) => info.get(login)?.is_bot === 1 || /\[bot\]$/.test(login);

  // pick who sits at a desk: most active humans, ties broken by recency
  const ranked = logins
    .filter((l) => !isBot(l))
    .sort((a, b) => activity.get(b)!.total - activity.get(a)!.total || activity.get(b)!.lastAt.localeCompare(activity.get(a)!.lastAt));
  const seated = ranked.slice(0, DESK_IDS.length);
  const desks = assignDesks(userId, seated);
  const lead = ranked[0];

  const toDeveloper = (login: string): Developer => {
    const c = info.get(login);
    const a = activity.get(login)!;
    const { appearance, color } = appearanceFor(login);
    const bot = isBot(login);
    const role = bot
      ? "Automation"
      : login === lead
        ? "Lead maintainer"
        : a.total >= 3 && a.approvals / a.total >= 0.4
          ? "Reviewer"
          : a.total >= 2 && a.issues / a.total >= 0.5
            ? "Issue triage"
            : "Developer";
    const handle = c?.display_login ? String(c.display_login) : login;
    return {
      id: login,
      name: c?.name ? String(c.name) : handle,
      handle,
      role,
      repoIds: [...a.repoIds],
      deskId: desks.get(login) ?? "",
      appearance,
      color,
      avatarUrl: c?.avatar_url ? String(c.avatar_url) : undefined,
      isBot: bot,
    };
  };

  const people = logins.map(toDeveloper).sort((a, b) => a.name.localeCompare(b.name));
  const team = seated.map((l) => people.find((p) => p.id === l)!).filter(Boolean);
  return { team, people };
}

/** Keeps earlier desk assignments for people still seated; gives free desks to newcomers. */
function assignDesks(userId: number, logins: string[]): Map<string, string> {
  return tx(() => {
    const d = db();
    const current = new Map<string, string>();
    for (const r of d.prepare("SELECT login, desk_id FROM desk_assignments WHERE user_id = ?").all(userId) as Row[]) current.set(String(r.login), String(r.desk_id));
    const keep = new Set(logins);
    for (const [login] of current) {
      if (!keep.has(login)) {
        d.prepare("DELETE FROM desk_assignments WHERE user_id = ? AND login = ?").run(userId, login);
        current.delete(login);
      }
    }
    const taken = new Set(current.values());
    const free = DESK_IDS.filter((id) => !taken.has(id));
    const ins = d.prepare("INSERT INTO desk_assignments (user_id, login, desk_id) VALUES (?, ?, ?)");
    for (const login of logins) {
      if (current.has(login)) continue;
      const desk = free.shift();
      if (!desk) break;
      ins.run(userId, login, desk);
      current.set(login, desk);
    }
    return current;
  });
}
