<div align="center">

<img src="docs/readme/hero.svg" alt="Solo Founder Simulator: a pixel-art founder decision game" width="100%"/>

<br/>

**You raised ₹10 lakh. You hired ten people. Now every one of them wants a decision.**

A pixel-art founder game that runs in your browser. Walk around your office, get stopped by your department heads, make the call, and try to keep the company alive for 30 days.

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-16-2a2350?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-8b5cf6?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3b82f6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-22c55e?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
<br/>
![Backend](https://img.shields.io/badge/backend-none-fbbf24?style=for-the-badge)
![Engine](https://img.shields.io/badge/engine-hand--rolled%20canvas-f472b6?style=for-the-badge)
![Currency](https://img.shields.io/badge/currency-%E2%82%B9%20INR-38bdf8?style=for-the-badge)
[![Stars](https://img.shields.io/github/stars/gajananhp13/pixel?style=for-the-badge&color=2a2350&logo=github)](https://github.com/gajananhp13/pixel/stargazers)

<br/>

[**▶ Play locally**](#-play-in-60-seconds) · [**How it plays**](#-how-it-plays) · [**The team**](#-meet-the-team) · [**Write a decision**](#-add-your-own-decision-in-30-seconds) · [**Under the hood**](#-under-the-hood) · [**Roadmap**](#-roadmap)

</div>

<img src="docs/readme/divider.svg" width="100%" alt=""/>

<div align="center">
<img src="docs/readme/shot-office.png" alt="The real game: the whole office map with the team at their desks, the stats panel and the team list" width="100%"/>
<sub><i>The actual game: mentor's cabin, work floor, meeting room, server room, chai pantry, cafeteria and reception. A ❗ means someone needs you.</i></sub>
</div>

## 🎮 What is this?

Founder Twitter says it's easy. This game says: **try it.**

You start on Day 1 with seed money, an idea (a tiffin app, a tuition app, a kirana app or an AI gym coach) and a ten-person team. The questions start right away:

> **Kodi (Engineering):** *"Boring and proven, or the shiny new framework everyone's tweeting about?"*
> **Munim (Finance):** *"At this burn we have less than two months left. Where do we cut?"*
> **Meera (People):** *"Two of the team are clearly burnt out. Mandatory day off?"*

Every answer moves real numbers: cash, morale, MVP progress, users, quality and reputation. Salaries go out every night. Unhappy people quit. Cash never goes negative, because the game refuses any answer you can't afford.

Thirty days later you get a **Founder Report** that tells you what kind of founder you really are, based only on what actually happened in your run.


## 🔁 How it plays

<div align="center">
<img src="docs/readme/loop.svg" alt="Walk, get stopped, decide, ripple, night: repeat for 30 days" width="100%"/>
</div>

1. **Walk** the office with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>. Hold <kbd>Shift</kbd> to run; it kicks up dust and costs a little energy.
2. **Anyone with a ❗ has a question for you.** Get within about two tiles and they turn to face you, say *"Boss, got a minute?"*, and the decision opens.
3. **Make the call.** Each answer shows its cost and its likely effect. *"Not now"* is always there and always free, but the team notices.
4. **See the ripple.** They react ("On it, boss!" or "Hmm… okay"), the stats move, and quest objectives tick off.
5. **End the day** at the main door. Payroll goes out, morale settles, and somebody might hand in their notice.

<div align="center">
<img src="docs/readme/shot-kodi.png" alt="Kodi stops the founder: which tech stack?" width="100%"/>
<br/><sub><i>Walk past Kodi and he stops you. The office blurs, and the call is yours.</i></sub>
<br/><br/>
<img src="docs/readme/shot-floor.png" alt="Close-up of the work floor: Arjun and Meera at their desks, Meera with a question" width="70%"/>
<br/><sub><i>Up close: every desk, chair, printer and plant is drawn in the engine. Meera has a question.</i></sub>
</div>

## 👥 Meet the team

<div align="center">
<img src="docs/readme/shot-team.png" alt="The in-game Team page: salary, mood and decisions for each department head" width="100%"/>
</div>

| | Head | Department | Brings you questions like… |
|---|---|---|---|
| 🧑‍💻 | **Kodi** | Engineering | Tech stack, MVP scope, sprints, tech debt, a raise |
| 🧭 | **Priya** | Product | Target audience, user interviews, roadmap, pivots |
| 🛠️ | **Uptime** | DevOps | Hosting, monitoring, scaling, on-call, security |
| 🎨 | **Pixel** | Design | Brand, landing page, onboarding, usability tests |
| 📒 | **Munim** | Finance | Budget, GST, runway cuts, loans, bridge rounds |
| 🤝 | **Arjun** | Sales | Pricing, discounts, commissions, enterprise deals |
| 📣 | **Hype** | Marketing | Pre-launch buzz, the launch post, campaigns, influencers |
| 💛 | **Meera** | People | Burnout, team lunches, conflicts, appraisals |
| 🐞 | **Bugsy** | QA | Beta tests, release gates, critical bugs |
| 🛎️ | **Reva** | Support & Office | Walk-in visitors, angry customers, reviews, the broken AC |

Each of them has a salary, a mood and an opinion of you. **Ignore people and their mood drops. Let morale fall far enough and they walk.**

> The team runs on hand-written mock dialogue today. Every bot already has a seam for an AI brain ([`src/game/brain.ts`](src/game/brain.ts)), so the words can change later without touching the game rules.

## 🗺️ Seven levels, thirty days

<div align="center">
<img src="docs/readme/levels.svg" alt="Level 1 Find a problem to Level 7 Sustainable" width="100%"/>
</div>

| Level | Goal | Cleared by… |
|---|---|---|
| 1 · Find a real problem | Pick an audience, talk to users, get a reality check | Priya, Reva's walk-ins, Munim's budget talk |
| 2 · Build the MVP | MVP to 100%, pricing, hosting, quality 35+ | Kodi, Arjun, Uptime, Bugsy, Pixel |
| 3 · Launch | Approve the launch post and ship it | Hype |
| 4 · Early traction | Real users, feedback, a shipped update | Priya, Bugsy |
| 5 · First revenue | Paying customers | Arjun, Hype |
| 6 · Grow | 25 paying customers with a solid product | The whole team |
| 7 · Sustainable | ₹1,00,000 monthly revenue | Everything you've learned |

Survive all 30 days (or go broke trying) to unlock the **Founder Report**: your founder type (*The Customer Whisperer*, *The Feature Factory*, *Revolving Door*, *The People's Founder*…), the key decisions you made, and a shareable summary.

## ⚡ Play in 60 seconds

You need **Node 20+**.

```bash
git clone https://github.com/gajananhp13/pixel.git
cd pixel
npm install
npm run dev
```

Open **http://localhost:3000**, name your startup, pick an idea and press **Start Day 1**.

| Key | Does |
|---|---|
| <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / arrows | Walk (diagonals included) |
| <kbd>Shift</kbd> | Run |
| <kbd>E</kbd> | Use the nearest thing: laptop, whiteboard, chai counter, door… |
| Scroll / <kbd>+</kbd> <kbd>-</kbd> | Zoom |
| <kbd>Esc</kbd> | Close / deselect |

Progress saves in your browser's `localStorage`. There's no account, no server and no tracking.

```bash
npm run typecheck   # tsc --noEmit
npm run build       # production build
```

## ✍️ Add your own decision in 30 seconds

Every question in the game is plain data in [`src/game/data/decisions.ts`](src/game/data/decisions.ts). Want Hype to ask about a meme campaign?

```ts
{
  id: "h_meme",
  employeeId: "hype",
  title: "Meme marketing?",
  question: "Boss, a meme page with 2 lakh followers will post about us for ₹15k. Do it?",
  requires: { flags: ["launched"] },          // only after launch
  choices: [
    c("yes", "Ship the meme", "Users up, reputation risky",
      { text: "It goes semi-viral.", effects: { users: 300, reputation: -2, morale: 3 } },
      { cash: 15000 }),                        // the cost is checked before any effect
    c("no", "We're a serious company", "Morale −1",
      { text: "Hype sulks for an hour.", effects: { morale: -1 } }),
    later(),                                   // the free "not now" answer
  ],
},
```

That's it. The rules engine handles eligibility, priority, cooldowns (at most 2 questions per person per day), cost checks, effects, quest progress and the Founder Report log.

**The house rules for new content:**
- Every decision needs at least one free answer, so nobody gets stuck when cash is low.
- Never claim something the state doesn't support: no "you launched!" before launch, and no revenue without customers.
- Keep it fictional and kind. Satire of startup life, not of real people.

## 🔧 Under the hood

```mermaid
flowchart LR
    A[⌨️ Keyboard] --> E[WorldEngine<br/>canvas · camera · A* pathfinding]
    E -->|founder position| W[Decision watcher<br/>every 200 ms]
    W -->|"near someone with ❗"| R[rules.ts<br/>pure · deterministic · seeded RNG]
    R --> S[(Zustand store<br/>+ localStorage)]
    S --> UI[React UI<br/>dialogs · stats · team]
    R -->|speech · emotes · poses| E
    D[data/*.ts<br/>decisions · levels · challenges] --> R
```

- **A hand-rolled 2D engine**, with no game framework. Sprites are drawn pixel by pixel at runtime by [`SpriteFactory`](src/engine/render/SpriteFactory.ts), in eight facing directions plus a run cycle. Movement uses 8-way A* pathfinding without corner cutting.
- **Pure game rules.** [`rules.ts`](src/game/rules.ts) is just functions from state to state with a seeded RNG, so a whole 30-day campaign can be replayed headless. That's how balance is tested: thousands of simulated runs with random and "smart" founders.
- **Everything is data.** Ideas, levels, decisions, random events, salaries and formulas all live in `src/game/data/`.
- **No backend.** No auth, no database, no analytics, no real money or APIs. The whole company is mock data, fictional and in INR.

<details>
<summary><b>📁 Project layout</b></summary>

```
src/
├─ app/                 Next.js App Router shell, fonts, global game UI kit
├─ components/
│  ├─ world/            PixelWorld canvas, GameDialog (decisions, reports), HUD
│  ├─ panels/           Stats panel, notifications, Guru Bot assistant
│  ├─ views/            Startup, Journal, Team, Settings pages
│  └─ ui/               Chunky game buttons, switches, badges
├─ engine/
│  ├─ core/             WorldEngine (loop, input, overlays), Camera
│  ├─ characters/       Character state, movement, steering, diagonals, running
│  ├─ render/           SpriteFactory (procedural pixel sprites), Effects (dust, confetti)
│  └─ world/            Office layout, tile map, A* pathfinder
└─ game/
   ├─ data/             decisions · bots · levels · challenges · startup ideas
   ├─ rules.ts          the whole game as pure functions
   ├─ runtime.ts        bridges rules ↔ engine (popups, markers, animations)
   ├─ store.ts          Zustand store + save/load
   ├─ report.ts         Founder Report and shareable summary
   └─ brain.ts          the seam where AI bot brains will plug in
```

More detail: [`PROJECT_ARCHITECTURE.md`](PROJECT_ARCHITECTURE.md) and [`IMPLEMENTATION_STATUS.md`](IMPLEMENTATION_STATUS.md).

</details>

## 🧭 Roadmap

- [x] Walkable pixel office with collision, camera and an in-game clock
- [x] 10-person team with salaries, moods and quitting
- [x] 61 decisions that pop up automatically, each with a free answer
- [x] Diagonal walking and <kbd>Shift</kbd> to run
- [x] 7 levels, random events, the Day-30 Founder Report
- [ ] **AI brains for the team**: real conversations through the `brain.ts` seam
- [ ] Hiring and firing: grow past ten, or make the hard call
- [ ] More startup ideas and an endless mode
- [ ] Sound effects and a chiptune soundtrack
- [ ] A shareable Founder Wrapped image card

Got an idea for a decision, an event or a founder type? **Open an issue or a PR.** The best ones are drawn from real (painful) startup life.

<img src="docs/readme/divider.svg" width="100%" alt=""/>

<div align="center">

**If this made you laugh, wince, or quietly close your pitch deck, leave a ⭐.**
It tells the team their work matters. (Meera is watching morale.)

<sub>Built with Next.js, React, TypeScript, Tailwind and Zustand. All characters, companies and numbers are fictional.</sub>

</div>
