# Startup HQ — Project Architecture

Startup HQ turns the pixel office into an explorable developer portfolio. The
map, engine, movement, collision and camera are unchanged; each existing
object and room now points to portfolio content.

## Portfolio layer (`src/portfolio`)

| File | Role |
| --- | --- |
| `content.ts` | All facts: profile, links, skills, projects, architecture diagrams, experience, achievements, server-room topics, roadmap board. Add a project or skill here only. |
| `office.ts` | What each map object (POI), room and bot means: panel to open, prompt verb, names. |
| `store.ts` | zustand: phase (welcome / office / quick), open panel, "[E]" prompt, location, explored destinations (localStorage). |
| `runtime.ts` | Renames rooms/objects, turns world selections into panels, places the visitor, paints office boards, 150 ms proximity watcher, resume check. |

UI lives in `src/components/portfolio`: `WelcomeScreen`, `PortfolioPanel` (in-office
window), `QuickPortfolio` (no-game fallback), `OfficeHud` (location, progress,
prompt, touch d-pad) and `sections/*` (shared by panels and the quick portfolio).

Engine changes are minimal: `TileMap.isWall/clearLine` and a line-of-sight check
in `CharacterManager.nearestInteractable` (no interacting through walls), and the
visitor turns to face what they use when pressing E.

The resume is served from `public/resume.pdf`; while it is missing, resume
buttons open the portfolio site instead of a broken link.

The founder game (`src/game`) and the bot-buzz event pipeline stay in the
codebase but are not started or shown.

---

# Solo Founder Simulator — Project Architecture

A single-player pixel-art game. You are a solo founder in a co-working office
full of bots; you have 30 days and ₹50,000 to turn an idea into a business.
It runs entirely in the browser: no backend, database, auth, payments or real
integrations. Game state is saved to localStorage. The map, engine and UI
layout come from the earlier "Pixel Developer World / Lala Office" project.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5.9 |
| Styling | Tailwind CSS v4 (`@theme` tokens in `src/app/globals.css`) |
| Icons | lucide-react |
| State | zustand (`src/store/appStore.ts`) |
| Pixel renderer | Custom Canvas 2D engine (`src/engine`), with no game framework |
| Game state | zustand (`src/game/store.ts`), pure rules in `src/game/rules.ts`, saved to localStorage |

Why a custom canvas engine instead of Phaser: the world needs only depth-sorted
sprites, A* movement, a camera and a few particle effects. A small engine keeps
the bundle light, has no global game loop competing with React, and gives full
control over crisp pixel rendering (DPR-aware transforms, no smoothing).

## Running

```
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

`scripts/copy-assets.ps1` copies the curated subset of the reference asset folder
(`objects/`) into `public/assets/` under semantic names. It never modifies `objects/`.

## Data flow

```
 ┌────────────────────┐   publish(event, {mode})   ┌──────────────┐
 │ DevEventSource     │ ─────────────────────────▶ │ EventManager │  de-dupe by id,
 │  • MockEventSource │                            │  (event bus) │  chronological history
 │   (bot buzz, off)  │                            └──────┬───────┘
 └────────────────────┘                                   │ subscribers
          ▲                         ┌─────────────────────┼──────────────────────┐
          │ trigger()               ▼                     ▼                      ▼
   UI controls            store: feed, toasts,   mapEventToAnimation()   ReplayController
   (EventControls,        notifications          (pure data mapping)     (re-publishes with
    profile, rooms)       (src/runtime/                  │                mode "replay")
                           bootstrap.ts)                 ▼
                                               AnimationInstruction
                                                         │
                                                         ▼
                                    WorldEngine.play() → AnimationManager
                                       ├─ CharacterManager (scripts: walk, pose, say, emote…)
                                       ├─ WorldProps (branch board, issue board, review screen, server)
                                       └─ Effects (alerts, confetti, smoke, highlights)
```

### Publish modes

| Mode | Feed | Notifications | Animation |
| --- | --- | --- | --- |
| `live` | yes | yes (toast if important or triggered manually) | yes |
| `historical` (backfill) | yes | no | no |
| `replay` | no | no | yes |

### The normalized event (`src/events/types.ts`)

```ts
interface DevEvent {
  id: string;            // stable id
  type: DevEventType;    // commit_pushed | pr_opened | pr_approved | pr_merged | merge_conflict
                         // | issue_created | issue_closed | ci_success | ci_failure
  repoId: string; actorId: string; timestamp: string; title: string;
  branch?: string; ref?: EventRef; status?: EventStatus;
  relatedActorIds?: string[]; metadata?: Record<string, string | number | boolean>;
  origin: "mock" | "replay" | "github";
}
```

Any source that implements `DevEventSource` (`attach`, `start`, `stop`,
`isRunning`) can feed the bus. Today only the mock "bot buzz" simulator is
registered (in `src/runtime/bootstrap.ts`), and it is off by default.

### Animation contract (`src/animation/types.ts`)

`mapEventToAnimation` (`src/events/mapping/eventToAnimation.ts`) is the only
place that decides how an event looks. It returns plain data:

- `scripts`: per-character step lists (`walk`, `pose`, `say`, `emote`, `effect`, `wait`, `monitor`, `returnToDesk`).
- `effects`: world changes (`branch.commit`, `branch.merge`, `branch.conflict`, `review.show`, `issues.add/remove`, `server.status`, `alert`, `confetti`, `crowd`, `activity.push`, `highlight`).
- `focus`: where the camera should go when the user asks to see the event.

Components never hardcode animations. Changing a reaction means editing that
mapping table.

| Event | What happens in the office |
| --- | --- |
| Commit pushed | Developer walks to the **main branch board**, presents, the commit appears on its branch lane, speech bubble with the message, returns to desk |
| PR opened | Author walks to the **code review room** screen; the PR appears on the review screen |
| PR approved | Reviewer studies the screen and approves; author says thanks |
| PR merged | Branch lane merges into main on the board, **confetti**, nearby teammates **celebrate** |
| Merge conflict | Red **"MERGE CONFLICT" alert**, alert emotes, review screen turns red, developer investigates |
| Issue created / closed | Sticky note added to / removed from the **issue board** in the meeting room |
| CI success | Server room shows green status, pipeline screen updates |
| CI failure | **Server room error animation** (red racks, beacon, smoke, "BUILD FAILED"), actor's monitor shows an error, the DevOps/Platform responder walks to the server console |

## Source layout

```
src/
  app/                 Next.js entry (layout, page, globals.css)
  animation/types.ts   Animation instruction contract (pure types)
  events/
    types.ts           DevEvent, sources, labels, categories, severities
    EventManager.ts    Event bus (EventManager module)
    ReplayController.ts
    sources/MockEventSource.ts   Stateful simulator (PRs, issues, CI, branches) — MOCK
    mapping/eventToAnimation.ts  Event → AnimationInstruction
  data/
    types.ts           Developer, Repository, Appearance
    mock/              Fictional team, repositories, text templates — MOCK
  engine/              The pixel world (no React)
    core/WorldEngine.ts   Loop, rendering, input, public API used by the UI
    core/Camera.ts        Pan / zoom / focus / follow
    characters/           Character + CharacterManager (movement, scripts, office life)
    animation/AnimationManager.ts   Applies instructions to characters, props, effects
    world/                officeLayout (map data), TileMap, Pathfinder (A*), WorldProps
    render/               SpriteFactory (procedural characters), StaticLayer, props, Effects
    assets/AssetLoader.ts
    worldRef.ts           Access to the mounted engine for panels
  runtime/
    bootstrap.ts       Wires sources → bus → store + world (runs once)
    actions.ts         UI commands: focusEvent, triggerEvent, replay, simulation controls
  store/appStore.ts    zustand store (feed, notifications, selection, settings…)
  game/                The founder game (see "Game layer")
  components/
    layout/            AppShell, TopBar (repo selector, notifications, profile), Sidebar, MobileNav
    world/             PixelWorld, WorldHud, EventControls (end day, bot buzz), SelectionPopup,
                       GameActions (costed actions), GameDialog (onboarding, challenges, day report, Founder Wrapped)
    panels/            RightPanel → FounderPanel (dashboard), DeveloperProfile, AssistantPanel (Guru Bot advice)
    views/             Startup (RepositoriesView), Journal (ActivityView), Bots (TeamView), Settings
    ui/                Primitives (Badge, Avatar, Panel, Toggle…), Popover
```

### Plan module names and where they live

| Module (from the plan) | Implementation |
| --- | --- |
| PixelWorld | `components/world/PixelWorld.tsx` + `engine/core/WorldEngine.ts` |
| CharacterManager | `engine/characters/CharacterManager.ts` |
| AnimationManager | `engine/animation/AnimationManager.ts` |
| EventManager | `events/EventManager.ts` |
| RepositoryPanel | `components/panels/RepositoryPanel.tsx` |
| ActivityFeed | `components/panels/ActivityFeed.tsx` |
| DeveloperProfile | `components/panels/DeveloperProfile.tsx` |
| NotificationSystem | `components/panels/NotificationSystem.tsx` |
| Mock event interface | `events/types.ts` (`DevEventSource`) + `events/sources/MockEventSource.ts` |

## The world engine

- **Map**: 46×29 tiles of 32 px. Rooms: Code Review Room, Dev Floor, Meeting Room, Lounge, Server Room. Walls, doors, windows and wall boards are declared in `officeLayout.ts`.
- **Rendering**: floors, walls and static decor are pre-rendered once into an offscreen layer. Each frame draws that layer, then furniture and characters depth-sorted by their foot y, then world effects. Name tags, bubbles, emotes and alert banners are drawn in screen space so text stays crisp at every zoom.
- **Characters** are original procedural pixel art (`SpriteFactory`): a 28×44 frame with an auto-outline, 4 directions (left mirrors right), 11 poses (idle, walk, sit, type, talk, cheer, alert, investigate, think, approve, present), 8 hairstyles, optional glasses and headphones. Portraits for the UI come from the same generator.
- **Movement**: 8-way A* without corner cutting, plus slot reservation at points of interest so people don't stack. Developers stand up via the approach tile of their desk.
- **Office life**: when no event involves them, developers take coffee and snack breaks, chat in pairs, pair-program and check the activity board, with at most two ambient activities at once. Any event cancels ambient activity.
- **Input**: drag, WASD/arrow keys, wheel (zooms at the cursor), pinch, double-click to zoom, `+`, `-`, `0` to fit, Esc. Clicking a character opens a profile popup; clicking a board, the AI terminal or another interactive object opens its location card; clicking bare floor opens the room card, or closes the open card.
- **Day and night**: `settings.night` (saved with the other settings) drives both the world and the interface. `Outdoor.ts` and `Facade.ts` paint one layer per mode and the engine cross-fades them; `Terrace.ts` paints the roof terraces; `lighting.ts` turns day colours into night with a multiplied light map; `InteriorNight.ts` does the same indoors. Interface colours follow `<html data-theme>` in `globals.css`.
- **Frame timing**: each frame is sub-stepped at 50 ms or less, so movement stays real-time at low frame rates. Gaps longer than 1 s (a background tab) are capped rather than fast-forwarded.
- Development builds expose the mounted engine as `window.__pixelWorld` for debugging.

## Assets and originality

- Floor, wall, furniture, plant and office-object sprites are copied from the reference folder (`objects/`) by `scripts/copy-assets.ps1`. The originals are untouched.
- Characters, portraits, boards (branch graph, activity, issues, pipeline, review screen), screens, LEDs, the clock, the AI terminal and all effects are drawn in code, with original designs.
- Product name, logo (a pixel grid) and UI are original. No third-party product assets, branding or code were used.

## Game layer (`src/game`)

**Decision loop:**
- `data/decisions.ts` holds data-driven questions, one employee per question. Each question has requirements, a priority and choices that reuse the `Choice`/`ActionOutcome` types.
- `rules.ts` picks the next question for each employee (`nextDecisionFor`) and applies an answer (`answerDecision`). It validates the cost before any effect, so cash never goes negative.
- `runtime.ts` runs a 200 ms proximity watcher. It sets "!" markers through `WorldEngine.setMarker` and opens the dialog when the founder walks up.
- `components/world/GameDialog.tsx` renders `DecisionPrompt` and the result card.

```
UI (GameActions, GameDialog, EventControls) ──▶ runtime.ts ──▶ rules.ts (pure) ──▶ store.ts (zustand + localStorage)
                                                   │                                    │
                                                   └── acts it out: WorldEngine.play()  └── read by panels, views, HUD
                                                       (pose, say, emote) + paintBoards()
```

| File | Role |
| --- | --- |
| `types.ts` | Stats, startup, requirements, costs, actions, levels (missions), challenges |
| `data/startup.ts` | Ideas and audiences, constants (30 days, ₹50,000, clock), burn/MRR/runway, INR formatting |
| `data/bots.ts` | The 11 office bots, their desks and looks, the founder avatar |
| `data/levels.ts` | 7 levels with objectives (flags, progress, metrics), stages, day pacing |
| `data/interactions.ts` | Every interactive object and bot, and its costed actions |
| `data/challenges.ts` | 25 challenges: triggers (time, after-action, random), choices, cooldowns |
| `formulas.ts` | Seeded RNG and outcome formulas (launch, marketing, sales, pitches, chai…) |
| `rules.ts` | State transitions: actions, challenges, levels, end of day, overnight economy, endings |
| `report.ts` | Outcome and founder-type labels from real counters; share text |
| `brain.ts` | Bot dialogue seam: scripted today, `registerBrain()` for an AI brain later |
| `runtime.ts` | Proximity checks (WASD + E), scripts in the world, painting boards from state |

Rules: costs are checked before effects; cash and stats never go negative;
customers never exceed users; one challenge is pending at a time; every roll
comes from the seed stored in the state, so a save replays the same way.

The old DevEvent pipeline remains as optional, cosmetic "bot buzz" (off by
default). It never touches the game state.
