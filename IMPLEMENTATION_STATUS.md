# Implementation Status

_Last updated: 2026-12-22_

## Phase 1 — Frontend MVP: implemented

Everything runs in the browser on **mock data**, labelled "Mock" in the UI.
There is no backend, database, authentication or real API call.

### Layout
- [x] Top bar: logo, repository selector (all or one mock repo), "Mock data" badge, simulation status, Assistant toggle, activity-panel toggle, notifications menu (unread count, mark all read, clear, click to locate), settings, profile menu (GitHub connect shown as Phase 2, disabled)
- [x] Left sidebar: My World, Repositories, Activity, Team, Replay, Settings, plus a mock event source card. Collapsible, icon-only below 1280 px, bottom tab bar on phones
- [x] Main pixel world, right activity panel, collapsible AI assistant panel (Phase 3 placeholder)

### Pixel world
- [x] Top-down office with 5 rooms (Code Review Room, Dev Floor, Meeting Room, Lounge, Server Room), 12 workstations, furniture, plants, windows and doors
- [x] Main branch board (live branch lanes, commits and merges), GitHub activity board, issue board (sticky notes per repo), pipeline screen, review screen, server racks with status LEDs and an alarm beacon, wall clock, AI terminal
- [x] 10 original procedural characters with states: idle, walking, working (typing), discussing, celebrating, investigating, alert, thinking, approving and presenting
- [x] Ambient office life (coffee, chats, pairing, breaks)
- [x] Camera: drag, WASD/arrows, wheel or pinch zoom, double-click zoom, `+` `-` `0` Esc, HUD zoom/fit/center buttons, follow a character

### Events (all 9, each with its own animation via the mapping layer)
- [x] Commit pushed: walk to the branch board, commit added to its lane, message bubble
- [x] PR opened: walk to the code review room, PR on the review screen
- [x] PR approved: reviewer approves at the review screen
- [x] PR merged: lane merges into main, confetti, teammates celebrate
- [x] Merge conflict: red alert banner, alert emotes, review screen turns red, investigation
- [x] Issue created / closed: sticky note added to / removed from the issue board
- [x] CI success: server room turns green
- [x] CI failure: server room error animation (red racks, beacon, smoke, "BUILD FAILED"), error on the actor's monitor, DevOps responder walks to the console

### Interaction and panels
- [x] Clickable characters: profile popup with live status, repos, recent activity, Follow, Push mock commit, Zoom
- [x] Clickable rooms and objects: location card with context (latest commits, open PRs, issues, CI per repo, who is in the room) and relevant trigger buttons
- [x] Activity feed: commits, contributors, PRs, issues, deploy status, timestamps, category filter. Clicking an item highlights the location and the character
- [x] Repository panel: commits (24 h), open PRs, issues, CI/deploy status, last commit, branches
- [x] Toast notifications with "Show in office", plus the notification center
- [x] Simulation play/pause, speed 0.5–4x, "Trigger event" menu for all 9 types, actor picker
- [x] Replay: choose a range and event types, replay through the same animations with pause/speed/exit. Replayed events are not added to the feed again
- [x] Pages: Repositories, Activity (search, repo, contributor, category, grouped by hour), Team (profile cards), Replay, Settings (name tags, room labels, office life, reduce motion, character speed, simulator interval, toasts, reset office)
- [x] Assistant panel: rule-based last-hour digest, clearly labelled as not AI; chat input disabled until Phase 3

### Verification (done in the in-app browser against `npm run dev`)
- `npm run typecheck` and `npm run build` pass with no errors.
- **Acceptance test passed**:
  1. Opened the app and moved and zoomed the camera.
  2. Clicked a character; the profile popup opened.
  3. Triggered "Commit pushed" as a chosen developer.
  4. The developer walked to the main branch board, presented, the commit appeared on the board and the activity board, a speech bubble showed the message, and the developer returned to the desk and resumed typing.
  5. The commit appeared at the top of the Live activity feed and as a toast. Clicking the feed item focused and highlighted the board.
- Also verified: merge (confetti, 3 developers cheering), merge conflict (red banner and alerts), CI failure (server-room error, DevOps responder), room cards, all 6 pages, and replay start, progress and exit. No console errors.

### Known limitations
- Mock mode: history lives in memory and resets on reload (settings are kept in localStorage since Phase 2).
- Per-character scripts run in order, so a developer who is already acting out an event finishes it first. Random actor picks prefer free developers to keep this rare.
- Very small screens work (bottom navigation, overlay panels), but the office is best on a laptop or desktop.
- The reference asset folder has no usable single-character sprites, so characters are generated procedurally.

## Phase 2 — Backend and GitHub integration: implemented

Stack chosen on 2026-12-22: **GitHub App**, **SQLite through Node's built-in `node:sqlite`** (no extra dependency), **one long-running Node server** with **Server-Sent Events** for live updates. Setup guide: [docs/GITHUB_SETUP.md](docs/GITHUB_SETUP.md).

### Backend (`src/server`, `src/app/api`)
- [x] Database: users, sessions, installations, repositories, user ↔ repository access, contributors, desk assignments, pull requests, issues, events, webhook deliveries, settings. WAL mode; events older than 30 days and expired sessions are pruned
- [x] GitHub sign-in through the App's user authorization (OAuth web flow). The `state` cookie guards against CSRF. User tokens are stored with AES-256-GCM encryption and refreshed when they expire. Session cookies are random and httpOnly, and only their SHA-256 hash is stored
- [x] Repository access: each user sees only repositories where the App is installed *and* that GitHub says the user can access (`/user/installations`). Refreshed on sign-in, then every 10 minutes
- [x] Webhook receiver `POST /api/github/webhook`:
  - checks `X-Hub-Signature-256` (HMAC-SHA256, constant-time comparison) and a 10 MB size limit
  - de-duplicates by `X-GitHub-Delivery` in the same transaction as the changes, so a failed delivery can be redelivered and a successful one is never applied twice
  - maps payloads to `DevEvent`s on the server (`mapWebhook.ts`, pure). Covered events: push, pull_request (opened, reopened, closed or merged, synchronize), pull_request_review (approved), issues (opened, reopened, closed), workflow_run (completed), installation, installation_repositories and repository
- [x] Deterministic event ids (repo + object + transition), so webhooks and history backfill never duplicate each other
- [x] Merge conflicts: GitHub computes mergeability asynchronously, so after a PR is opened or updated, or the default branch moves, the server re-checks open PRs (coalesced per repository, with retries while GitHub is computing) and emits `merge_conflict` when a PR becomes `dirty`
- [x] Repository sync: branches, open PRs and issues, plus 7 days of history (commits, opened and merged PRs, opened and closed issues, workflow runs). Runs when a repository is added, when it is older than 6 hours, and on "Sync now". A background queue runs one job at a time
- [x] GitHub rate limits are respected: the server tracks the remaining budget per token, honors `Retry-After` and reset times, and skips optional detail calls when the budget is low
- [x] Live stream `GET /api/stream` (SSE): filtered to the user's repositories, with a heartbeat. The event's database sequence is the SSE id, so a reconnect resumes with `Last-Event-ID`. Events missed for less than 2 minutes still animate; older ones go to the feed only. At most 6 streams per user
- [x] API: `/api/workspace`, `/api/events` (history), `/api/settings` (GET/PUT, allowed keys only, values clamped), `/api/repos/sync`, `/api/auth/login|callback|logout`, `/api/health` (names of missing settings, never their values)
- [x] Rate limits on every user-facing route. Requests that change state require a same-origin `Origin` header

### Frontend
- [x] The workspace registry (`src/data/workspace.ts`) replaces the hard-coded mock data in every component. Mock mode (signed out, or no App configured) behaves exactly as in Phase 1
- [x] `LiveEventSource` (SSE) registered with the existing EventManager. The animation mapping and the renderer are unchanged
- [x] Contributors become characters: the most active humans of the last 30 days get a desk (12 workstations). Desks stay stable between visits, and appearance is derived from the login. Bots and people without a desk still appear in the feed, and the world effects still play without a walking character
- [x] "Seat new teammates" rebuilds the office when the most active people change; the team is never swapped mid-animation
- [x] Top bar: GitHub or Mock badge, live connection state, sign in / sign out, sync now, add repositories. Settings has a GitHub panel. Settings are saved per user (GitHub mode) or in localStorage (mock mode)
- [x] Loading, error (with retry), empty ("install the App on a repository"), expired-authorization and sign-in-error states
- [x] In GitHub mode the toolbar shows live status and Replay. Simulation and "trigger event" controls exist only in mock mode, so real data is never faked

### Verification (2026-12-22, in-app browser against `npm run dev`)
- `npm run typecheck` and `npm run build` pass with no errors or warnings.
- Mock mode unchanged: the office builds, the simulation runs, and there are no console errors.
- With `DEV_LOGIN=1` and `scripts/send-test-webhook.mjs`:
  - the signed sequence (installation, push, PR opened, approved, merged, issue opened, CI failed and passed, issue closed) was stored and streamed live
  - the toasts, feed, repository panel counters and "Seat new teammates" all updated
  - after seating, 4 contributors had desks, and a CI failure showed the red server room, "BUILD FAILED" and a responder walking over
  - a bad signature got 401, a redelivered delivery id was reported as a duplicate, and cross-site PUT/POST got 403
  - the settings API dropped unknown keys and clamped out-of-range values
  - after a reload, history, team and CI state came back from the database; after sign-out, the workspace returned to mock
- **Not verified (needs a real GitHub App):** the OAuth sign-in round trip, installation-token calls, history sync and merge-conflict checks against the GitHub API. These paths compile and follow GitHub's documented API, but they have not run against GitHub yet.

### Known limitations
- One Node process: live fan-out and rate-limit counters are in memory. Several instances need Redis or Postgres `LISTEN`/`NOTIFY`.
- History backfill covers 7 days and the default branch's commits only; pushes to other branches appear from webhooks onward.
- GitHub has no roles, so roles (lead maintainer, reviewer, issue triage, developer) are inferred from activity. The CI responder is a DevOps-titled person if there is one, else the lead maintainer, else a colleague.
- Commits whose author email isn't linked to a GitHub account show the git author name (id prefixed with `~`).

## Phase 3 — AI assistant: not started
- [ ] Repository-aware assistant in the existing Assistant panel and AI terminal
- [ ] Explain failed deploys, conflicts and PRs; summaries and review suggestions
