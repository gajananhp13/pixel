/**
 * Formulas: outcomes that depend on the current state, with bounded
 * randomness from the game's seeded RNG. Marketing never guarantees success:
 * reach depends on reputation and competition, sign-ups on audience fit and
 * quality, payment on price and quality.
 */
import type { GameState } from "./rules";
import type { Startup, StatEffects } from "./types";
import { IDEA_BY_ID, formatCount, formatINR, formatRunway, monthlyBurn, mrr, runwayDays } from "./data/startup";

export type Rng = () => number;

export interface FormulaResult {
  effects?: StatEffects;
  /** Extra sentence appended to the outcome text. */
  note?: string;
  setFlags?: string[];
  startup?: Partial<Startup>;
  progress?: Record<string, number>;
  triggerEventId?: string;
}

/** Seeded PRNG (mulberry32). The state stores the seed, so a run can be replayed. */
export function makeRng(seed: number): { next: Rng; seed: () => number } {
  let a = seed >>> 0;
  return {
    next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    seed: () => a,
  };
}

/** Rounds 2.3 to 3 with 30% chance, else 2: small numbers stay fair. */
export function probRound(x: number, rng: Rng): number {
  if (x <= 0) return 0;
  const f = Math.floor(x);
  return f + (rng() < x - f ? 1 : 0);
}

export const isLaunched = (s: GameState) => s.flags.includes("launched");
const hosting = (s: GameState) => s.flags.includes("hosting");

function idea(s: GameState) {
  return IDEA_BY_ID[s.startup?.ideaId ?? ""];
}

/** Price relative to the idea's suggested price: cheaper converts better. */
export function priceFactor(s: GameState): number {
  const base = idea(s)?.basePrice ?? 299;
  const price = s.startup?.price || base;
  return Math.max(0.35, Math.min(1.7, base / price));
}

/** People who notice a post or campaign. */
function reach(s: GameState, base: number, rng: Rng): number {
  const comp = idea(s)?.competition ?? 0.5;
  return base * (0.6 + rng() * 0.8) * (0.5 + s.stats.reputation / 100) * (1 - comp * 0.5);
}

function signupRate(s: GameState): number {
  const fit = s.startup?.audienceFit ?? 0.4;
  return 0.01 + 0.06 * fit + 0.03 * (s.stats.quality / 100);
}

/** Marketing: people who sign up (users once launched, waitlist before). */
function marketing(s: GameState, base: number, rng: Rng, label: string): FormulaResult {
  const seen = Math.round(reach(s, base, rng));
  const people = probRound(seen * signupRate(s), rng);
  if (!isLaunched(s)) {
    return {
      effects: { waitlist: people },
      note: `${formatCount(seen)} people saw it; ${people} joined the waitlist (the product isn't live yet).`,
    };
  }
  const fit = s.startup?.audienceFit ?? 0.4;
  const paying = s.startup?.price ? probRound(people * 0.01 * fit * (s.stats.quality / 100) * priceFactor(s) * 3, rng) : 0;
  const why = people < 3 ? (s.stats.quality < 30 ? " The product isn't good enough to convert visitors yet." : (s.startup?.audienceFit ?? 0) < 0.5 ? " The audience doesn't seem to care much." : " Bad luck this time.") : "";
  return {
    effects: { users: people, customers: paying },
    note: `${label}: ${formatCount(seen)} people saw it, ${people} signed up${paying ? `, ${paying} started paying` : ""}.${why}`,
  };
}

function sales(s: GameState, rng: Rng, contacts: number, bonus: number): FormulaResult {
  if (!isLaunched(s)) return { progress: { interviews: 1 }, note: "There's nothing to sell yet, so it turns into a user interview." };
  if (!s.startup?.price) return { note: "They ask the price. You don't have one. Set pricing at the whiteboard first." };
  const pool = s.stats.users - s.stats.customers;
  if (pool <= 0) return { note: "Every user already pays. Get more users first." };
  const fit = s.startup.audienceFit;
  const chance = Math.min(0.75, (0.08 + 0.4 * fit * (s.stats.quality / 100) + s.stats.reputation / 400 + bonus) * priceFactor(s));
  let won = 0;
  for (let i = 0; i < contacts && won < pool; i++) if (rng() < chance) won++;
  const why = won === 0 ? (s.stats.quality < 40 ? " They say the product feels unfinished." : priceFactor(s) < 0.8 ? " They think it's too expensive." : " Not today, they say.") : "";
  return { effects: { customers: won }, note: `You pitched ${contacts}: ${won} started paying ${formatINR(s.startup.price)}/month.${why}` };
}

export const FORMULAS: Record<string, (s: GameState, rng: Rng) => FormulaResult> = {
  /** Launch day: the waitlist converts, plus launch-day reach. */
  launch(s, rng) {
    const fromWaitlist = probRound(s.stats.waitlist * (0.45 + s.stats.quality / 200), rng);
    const seen = Math.round(reach(s, s.flags.includes("launch_post_ready") ? 600 : 250, rng));
    const fresh = probRound(seen * signupRate(s), rng);
    return {
      effects: { users: fromWaitlist + fresh, waitlist: -s.stats.waitlist, reputation: s.stats.quality >= 40 ? 4 : 1 },
      setFlags: ["launched"],
      startup: { launchedOnDay: s.day },
      note: `${fromWaitlist} of your ${s.stats.waitlist} waitlist signed up, plus ${fresh} new people from the launch post (${formatCount(seen)} saw it).`,
    };
  },
  social_post: (s, rng) => marketing(s, 150, rng, "Social post"),
  build_in_public: (s, rng) => marketing(s, 80, rng, "Build-in-public update"),
  campaign: (s, rng) => marketing(s, 1000, rng, "Aditya's campaign"),
  ads: (s, rng) => marketing(s, 2600, rng, "Ad campaign"),
  influencer: (s, rng) => marketing(s, 4000, rng, "Influencer shout-out"),
  big_campaign: (s, rng) => marketing(s, 6000, rng, "Big campaign"),
  team_sales: (s, rng) => sales(s, rng, 10, 0.06),
  annual_prepay(s, rng) {
    const price = s.startup?.price ?? 0;
    const takers = Math.min(s.stats.customers, probRound(s.stats.customers * (0.2 + rng() * 0.2), rng));
    const cash = takers * price * 10;
    return { effects: { cash }, note: `${takers} customer${takers === 1 ? "" : "s"} prepaid for the year: ${formatINR(cash)} in the bank today.` };
  },

  referrals(s, rng) {
    const happy = s.stats.customers * (0.4 + s.stats.quality / 100);
    const users = probRound(happy * (0.5 + rng()), rng);
    const paying = probRound(users * 0.2 * priceFactor(s), rng);
    return { effects: { users, customers: paying }, note: `Your customers refer ${users} friends${paying ? `; ${paying} pay straight away` : ""}.` };
  },
  sales: (s, rng) => sales(s, rng, 3, 0),
  field_sales: (s, rng) => sales(s, rng, 5, 0.05),
  close_sale: (s, rng) => sales(s, rng, 1, 0.2),
  walkin(s, rng) {
    if (!isLaunched(s)) return { progress: { interviews: 1 }, note: "A curious visitor tells you how they solve the problem today. That's an interview." };
    return sales(s, rng, 1, 0.1);
  },

  networking(s, rng) {
    const rep = 2 + Math.floor(rng() * 4);
    const intro = rng() < 0.25 + s.stats.reputation / 200;
    const people = isLaunched(s) ? probRound(3 + rng() * 6, rng) : 0;
    return {
      effects: { reputation: rep, users: people, waitlist: isLaunched(s) ? 0 : probRound(2 + rng() * 5, rng) },
      setFlags: intro ? ["vc_intro"] : [],
      note: intro ? "Someone offers to introduce you to an investor." : "Mostly business cards and free samosas.",
    };
  },

  pitch(s, rng) {
    const traction = s.stats.customers * 6 + s.stats.users / 10 + s.stats.reputation / 2 + s.stats.quality / 3 + (s.flags.includes("vc_intro") ? 10 : 0);
    const roll = traction + rng() * 25;
    if (s.stats.customers >= 3 && roll > 70 && !s.flags.includes("raised")) {
      return { triggerEventId: "c_term_sheet", note: "Varma leans forward. \"Let's talk numbers.\"" };
    }
    if (roll > 40) return { effects: { reputation: 3 }, note: "\"Interesting. Come back when you have more paying customers.\" Useful advice, no money." };
    return { effects: { energy: -5 }, note: "\"What's your moat?\" You don't have a good answer. Rejected, politely." };
  },

  ship_update(s, rng) {
    if (s.stats.quality >= 50) {
      const users = probRound(s.stats.users * (0.04 + rng() * 0.06) + 2, rng);
      return { effects: { users, reputation: 2 }, setFlags: ["update_shipped"], note: `Users notice. ${users} new sign-ups from word of mouth.` };
    }
    if (s.stats.quality < 30) return { effects: { reputation: -1 }, setFlags: ["update_shipped"], note: "The update breaks two things it was supposed to fix." };
    return { effects: { reputation: 1, users: probRound(2 + rng() * 3, rng) }, setFlags: ["update_shipped"], note: "A modest update. A few people notice." };
  },

  partner(s, rng) {
    if (s.stats.quality >= 50 && rng() < 0.7) {
      const users = probRound(30 + rng() * 60, rng);
      return { effects: { users, reputation: 3 }, note: `The partner shares you with their audience: ${users} new users.` };
    }
    return { effects: { reputation: -2 }, note: "Their users try it and bounce. The partner goes quiet." };
  },

  experiment(s, rng) {
    const r = rng();
    if (r < 0.55) {
      return { startup: { audienceFit: Math.min(1, (s.startup?.audienceFit ?? 0.4) + 0.05 + r * 0.1) }, note: "The experiment works: you learn what your audience actually responds to." };
    }
    return { note: "Inconclusive. Your sample size was 4 people and a cat." };
  },

  mentor_advice(s) {
    const burn = monthlyBurn(s.stats, s.startup, hosting(s));
    const runway = runwayDays(s.stats.cash, burn, mrr(s.stats, s.startup));
    let advice: string;
    if (!s.flags.includes("audience_set")) advice = "\"Who exactly is this for? Pick one audience.\"";
    else if ((s.progress.interviews ?? 0) < 3) advice = "\"Talk to more users before you build.\"";
    else if (runway < 20) advice = `"Runway is ${formatRunway(runway)}. Cut costs or find revenue now."`;
    else if (s.stats.energy < 35) advice = "\"A tired founder makes expensive mistakes. Rest.\"";
    else if (!isLaunched(s) && (s.progress.mvp ?? 0) >= 100) advice = "\"It's ready enough. Launch.\"";
    else if (isLaunched(s) && s.stats.quality < 40) advice = "\"Users are leaving. Fix the product before marketing it.\"";
    else if (isLaunched(s) && !s.startup?.price) advice = "\"Charge money. Pricing is a feature.\"";
    else if (isLaunched(s) && s.stats.customers === 0) advice = "\"Ask users to pay. Today.\"";
    else advice = "\"Keep doing what works. Do it twice as often.\"";
    return { note: advice };
  },

  finance_review(s) {
    const burn = monthlyBurn(s.stats, s.startup, hosting(s));
    const rev = mrr(s.stats, s.startup);
    const runway = runwayDays(s.stats.cash, burn, rev);
    return { note: `Cash ${formatINR(s.stats.cash)} · burn ${formatINR(burn)}/month · revenue ${formatINR(rev)}/month · runway ${formatRunway(runway)}.` };
  },

  idea_check(s) {
    const i = idea(s);
    const aud = i?.audiences.find((a) => a.id === s.startup?.audienceId);
    if (!aud) return { note: "\"Pick an audience first. 'Everyone' is not an audience.\"" };
    const verdict = aud.fit >= 0.8 ? "That's a sharp audience. They feel the pain." : aud.fit >= 0.5 ? "They might care, but will they pay?" : "Hmm. I doubt they have this problem.";
    return { note: `"${verdict}"` };
  },

  interview(s) {
    const i = idea(s);
    const best = i ? [...i.audiences].sort((a, b) => b.fit - a.fit)[0] : undefined;
    const n = (s.progress.interviews ?? 0) + 1;
    return { progress: { interviews: 1 }, note: n >= 2 && best ? `Pattern spotted: ${best.hint}` : "You take notes. One user is a pattern of one." };
  },

  feedback(s, rng) {
    const q = 1 + Math.floor(rng() * 3);
    return { progress: { feedback: 1 }, effects: { quality: q }, note: "You turn their complaints into a short to-do list." };
  },

  chai(s) {
    const cups = s.usedToday.chai_drink ?? 1;
    if (cups >= 3) return { effects: { energy: -6 }, note: `Cup number ${cups}. Your hands shake. Caffeine crash.` };
    return { effects: { energy: 8 }, note: cups === 2 ? "Second cup. Chotu raises an eyebrow." : "" };
  },

  pivot(s, rng) {
    const i = idea(s);
    const options = i ? i.audiences.filter((a) => a.id !== s.startup?.audienceId) : [];
    const pick = options.length ? options[Math.floor(rng() * options.length)] : undefined;
    return {
      effects: { users: -Math.round(s.stats.users * 0.6), customers: -Math.round(s.stats.customers * 0.5), quality: -15 },
      progress: { mvp: -40 },
      startup: pick ? { audienceId: pick.id, audienceFit: Math.min(1, pick.fit + 0.05) } : {},
      note: pick ? `New direction: ${pick.label}. Most of your users don't come along.` : "You pivot. Nobody is sure to what.",
    };
  },
};

export function runFormula(name: string | undefined, s: GameState, rng: Rng): FormulaResult {
  if (!name) return {};
  const f = FORMULAS[name];
  return f ? f(s, rng) : {};
}
