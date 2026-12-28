# Implementation Status — Solo Founder Simulator

_Last updated: 2026-12-27 · branch `founder`_

> Everyone wants to be a founder. Until they have to do everything themselves.

A single-player, browser-only game. You are the founder, and the office is full of bots.
There is no backend, database, auth, payments or real integration. Everything is fictional and stored in this browser.

## Phase 0 — Audit and plan: done
- Kept: map, rooms, coordinates, paths, furniture, movement, collision, camera, UI layout, asset pipeline, map editor.
- Decisions: NPCs are bots that will later get an AI brain (scripted now). The player is the only human. Tasks are split into levels. GitHub backend removed. In-game clock kept.

## Phase 1 — Game-only foundation: done
- [x] Removed `src/server`, `src/app/api`, the live GitHub event source, webhook script, GitHub docs and `.env.example`.
- [x] Workspace is mock-only. Settings live in localStorage (`solo-founder.settings.v1`).
- [x] Rebrand: product, sign, rooms and POI names, nav (Office, Startup, Journal, Bots, Settings).
- [x] Saved map edits keep working (`lala-office-map-v1` key unchanged on purpose).

## Phase 2 — Founder state and economy: done
- [x] State: cash, energy, quality, reputation, users, customers, waitlist, revenue; MVP progress; flags; counters; seeded RNG.
- [x] INR everywhere via `formatINR` / `formatINRShort` in `src/game/data/startup.ts`.
- [x] Starting state: ₹50,000, 0 users/customers/investors, energy 100.
- [x] Monthly burn = desk ₹6,000 + rent & food ₹9,000 + tools ₹3,000 + hosting (once live) + contractors − cost cuts.
- [x] MRR = customers × price. Runway = cash ÷ ((burn − MRR) ÷ 30), shown as "Profitable" when MRR ≥ burn.
- [x] Costs are checked before effects. Cash and other stats never go below 0, and customers never exceed users.
- [x] Quality and reputation gains diminish as they rise. Some actions are once per day or have a daily cap.

## Phase 3 — Bots, levels, challenges, day loop: done
- [x] 11 bots (`src/game/data/bots.ts`) on the original desks: Guru (mentor), Varma VC, Priya (customer), Kodi (dev), Hype (marketing), Chotu (chai), Munim (finance), Bugsy (QA), Uptime (ops), Pixel (design), Reva (front desk).
- [x] AI seam: `src/game/brain.ts` (`BotBrain`, `registerBrain`, `botLine`). Scripted today.
- [x] 7 levels (`src/game/data/levels.ts`): Find a problem → Build MVP → Launch → Early traction → First revenue → Grow → Sustainable. Progression is based on state, not the day number.
- [x] 32 interactive objects and bots with costed actions (`src/game/data/interactions.ts`); outcome formulas in `src/game/formulas.ts`.
- [x] 25 data-driven challenges (`src/game/data/challenges.ts`) across product, customers, finance, marketing, investors and founder life. Each has a free option, cooldowns and once-per-game guards. At most one random challenge per day.
- [x] Clock 9:00 AM–11:30 PM. Overnight: burn out, revenue in, organic growth, churn, conversions, quality wear and energy recovery (rest helps, late nights hurt).
- [x] Endings: bankrupt (cash ≤ 0), burnout (3 nights under 10 energy), or the end of the 30-day campaign.

## Phase 4 — Report and Founder Wrapped: done
- [x] `src/game/report.ts`: outcome (Profitable Solo Founder, Runway Speedrunner, The Almost Founder, Serial Pivotter, The Feature Factory, Marketing Machine, Customer Whisperer, Bootstrapped Survivor) and founder type, all from real counters and stats.
- [x] Founder Wrapped card, copyable share text, New campaign.

## Phase 5 — Founder decisions and a 10-person team: done
- **Team:** 10 department heads (`src/game/data/bots.ts`, `EMPLOYEES`): Kodi, Pixel, Hype, Bugsy, Uptime, Munim, Priya, Arjun (new), Meera (new) and Reva. Each has a department, salary and work lines. The VC and chai bots are now off-site event voices only. Guru stays as an unpaid mentor.
- **Economy:** ₹10 lakh seed round (10% equity sold). Payroll is the first burn line. New bounded `morale` stat (starts at 70).
- **Overnight:**
  - answering nothing all day costs morale;
  - morale under 30 erodes quality and can make an unhappy person (personal mood under 20) resign;
  - morale of 75 or more gives a small quality bonus.
- **Decisions** (`src/game/data/decisions.ts`, 61 of them, at least 6 per person, each with a free answer):
  - Rules: `nextDecisionFor`, `openDecision`, `answerDecision`. At most 2 asks per person per day, with a 45-minute cooldown. "Not now" defers to tomorrow (morale −2).
  - The levels can be cleared through decisions alone.
- **Auto-popup** (`runtime.ts` `startDecisionWatcher`, every 200 ms): walking within ~2 tiles of someone with a "!" opens the dialog:
  - they face you and say an opener, and `DecisionPrompt` opens;
  - a result card follows;
  - it doesn't re-trigger until you walk away.
- **Animation:**
  - diagonal three-quarter sprites (`Character.diag`, `SpriteFactory` `turn`);
  - a `run` pose; hold Shift to run at 210 px/s (walking is 120), with dust puffs and 1 energy per ~8 s of running;
  - bots jog on urgent (non-ambient) walks.
- **UI:**
  - stats panel: morale meter, payroll, decisions waiting, Team list (click to find someone);
  - Team page: salary, mood, decisions answered;
  - onboarding copy; "Office life" is on by default;
  - the report adds decisions made, team morale and who quit.
- Save key: `solo-founder-save-v3`.
- E-key task menus on employees still work as quick extra tasks. Decisions are the main loop.

## UI
- [x] Onboarding (name, startup name, idea), challenge dialog with costs and disabled unaffordable choices, day report, Founder Wrapped.
- [x] Right panel: founder dashboard (cash, runway, burn, revenue, users, customers, energy, quality, reputation, level tasks, today's log).
- [x] Startup page (levels, money breakdown, product facts, day-by-day table); Journal (game log, filters, key decisions); Bots page; Guru Bot advice panel (rules over game state).
- [x] Founder inbox (bell) from game log wins, warnings and setbacks; office boards painted from game state.
- [x] Bot buzz (old DevEvent simulator) is off by default and cosmetic: it never changes game state.

## Verification
- `npx tsc --noEmit` and `npm run build` pass.
- Headless sims (random play and a sensible strategy, 320 campaigns each) found no negative stats, no customers > users and no stuck dialogs. A sensible player can reach "Profitable Solo Founder"; overspending ends in bankruptcy.
- Browser play-test: onboarding, WASD walk, E interact, front desk action, end day, day report, Founder Wrapped, restart, Startup, Journal and Bots pages. No console errors.

## Known issues / next
- Balance is first-pass: quality and reputation can still reach high values with steady effort.
- Replay view is still in the code but not in the nav.
- Bots use scripted lines; plug an AI brain in through `registerBrain`.
