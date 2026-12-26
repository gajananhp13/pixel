# Pixel Developer World — Project Architecture

A pixel-art office in which a team's GitHub activity is acted out by characters.
Phase 1 is the frontend, driven by a mock event simulator. Phase 2 adds a
backend: a GitHub App, a SQLite store and a live Server-Sent Events stream.
It plugs into the same event contract, so the renderer and the animation
mapping did not change. Signed-out visitors still get the mock office.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5.9 |
| Styling | Tailwind CSS v4 (`@theme` tokens in `src/app/globals.css`) |
| Icons | lucide-react |
| State | zustand (`src/store/appStore.ts`) |
| Pixel renderer | Custom Canvas 2D engine (`src/engine`), with no game framework |
| Backend (Phase 2) | Next.js route handlers, SQLite via built-in `node:sqlite`, Server-Sent Events, GitHub App |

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
 │  • (Phase 2) WS/SSE│                            └──────┬───────┘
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
  id: string;            // stable id: Phase 2 uses the GitHub delivery id
  type: DevEventType;    // commit_pushed | pr_opened | pr_approved | pr_merged | merge_conflict
                         // | issue_created | issue_closed | ci_success | ci_failure
  repoId: string; actorId: string; timestamp: string; title: string;
  branch?: string; ref?: EventRef; status?: EventStatus;
  relatedActorIds?: string[]; metadata?: Record<string, string | number | boolean>;
  origin: "mock" | "replay" | "github";
}
```

Any source that implements `DevEventSource` (`attach`, `start`, `stop`,
`isRunning`) can feed the bus. **To connect a backend in Phase 2, add a
WebSocket/SSE source that emits `DevEvent`s and register it in
`src/runtime/bootstrap.ts`.** Nothing downstream changes.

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
  components/
    layout/            AppShell, TopBar (repo selector, notifications, profile), Sidebar, MobileNav
    world/             PixelWorld, WorldHud, EventControls, SelectionPopup, LocationCard, ReplayBar
    panels/            RightPanel, RepositoryPanel, ActivityFeed, DeveloperProfile,
                       NotificationSystem, AssistantPanel (Phase 3 placeholder)
    views/             Repositories, Activity, Team, Replay, Settings pages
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
- **Frame timing**: each frame is sub-stepped at 50 ms or less, so movement stays real-time at low frame rates. Gaps longer than 1 s (a background tab) are capped rather than fast-forwarded.
- Development builds expose the mounted engine as `window.__pixelWorld` for debugging.

## Assets and originality

- Floor, wall, furniture, plant and office-object sprites are copied from the reference folder (`objects/`) by `scripts/copy-assets.ps1`. The originals are untouched.
- Characters, portraits, boards (branch graph, activity, issues, pipeline, review screen), screens, LEDs, the clock, the AI terminal and all effects are drawn in code, with original designs.
- Product name, logo (a pixel grid) and UI are original. No third-party product assets, branding or code were used.

## Phase 2: backend and GitHub

Setup: [docs/GITHUB_SETUP.md](docs/GITHUB_SETUP.md). The same Next.js app serves the API through route handlers in `src/app/api`. All server code lives in `src/server` and is never imported by client components.

```
GitHub ──webhook──▶ /api/github/webhook ── verify HMAC ─▶ mapWebhook() (pure) ─▶ ingest (one SQLite transaction:
                                                            delivery id + state changes + events, INSERT OR IGNORE)
                                                                                 │
              follow-ups (queue): conflict checks, repo sync ◀──────────────────┤
                                                                                 ▼
browser ◀── SSE /api/stream ◀── in-memory bus (filtered per user's repositories, id = event seq)
browser ──▶ /api/workspace (repos, seated team, people, snapshots) · /api/events (history) · /api/settings
```

| Module | Role |
| --- | --- |
| `server/env.ts` | Reads configuration; `/api/health` reports missing names only |
| `server/db.ts` | `node:sqlite` connection, schema, pruning, `tx()` |
| `server/crypto.ts` | Token encryption (AES-256-GCM), webhook HMAC check, App JWT (RS256) |
| `server/session.ts` | Random cookie token; only its SHA-256 is stored |
| `server/http.ts` | Errors, in-memory rate limits, same-origin check |
| `server/github/client.ts` | REST client: installation tokens, user tokens (with refresh), rate-limit budget |
| `server/github/mapWebhook.ts` | Payload → `DevEvent`s + `StateChange`s + follow-ups. Pure, with deterministic event ids |
| `server/github/sync.ts` | `handleWebhook`, background queue, repository sync and 7-day backfill, merge-conflict checks |
| `server/store.ts` | Applies changes and stores events; read models: repositories, snapshots, history |
| `server/people.ts` | Contributors → `Developer`s: appearance from the login, most active 12 get stable desks |
| `server/users.ts` | Users, tokens, repository access (`/user/installations`), settings |
| `server/workspace.ts` | Builds the workspace payload; refreshes access |
| `server/bus.ts` | Live fan-out to open streams |

Client side, `data/workspace.ts` is the single source for the team, repositories and snapshots in both modes. `runtime/bootstrap.ts` asks `/api/workspace` which mode to use. GitHub mode registers `events/sources/LiveEventSource.ts`, which implements the same `DevEventSource` contract as the simulator, so the EventManager, the mapping layer and the engine did not change. The world's team is fixed while it is mounted; "Seat new teammates" remounts it (`worldKey`).

Scaling past one process means moving `bus.ts` and the rate-limit buckets to Redis or Postgres `LISTEN`/`NOTIFY`, and SQLite to Postgres. Only `src/server` changes.
