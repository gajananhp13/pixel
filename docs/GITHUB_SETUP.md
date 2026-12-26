# Connecting GitHub (Phase 2)

Pixel Developer World connects to GitHub through a **GitHub App**. The App is used for three things:

- **Sign-in.** People sign in with their GitHub account through the App's user authorization.
- **Access.** Each person sees only the repositories where the App is installed *and* that they can access on GitHub.
- **Live events.** GitHub sends webhooks (pushes, pull requests, reviews, issues, workflow runs) to the server. The server verifies them, stores them and streams them to open browsers.

Until the App is configured, the app runs on the Phase 1 sample data.

## 1. Create the GitHub App

On GitHub, open **Settings → Developer settings → GitHub Apps → New GitHub App** (for an organization, use the organization's settings instead).

| Field | Value |
| --- | --- |
| GitHub App name | Any unique name, for example `pixel-world-yourteam` |
| Homepage URL | Your `APP_URL`, for example `http://localhost:3000` |
| Callback URL | `APP_URL/api/auth/callback`, for example `http://localhost:3000/api/auth/callback` |
| Expire user authorization tokens | ✅ On. Refresh tokens are supported. |
| Request user authorization (OAuth) during installation | Optional. If it's on, installing also signs you in. |
| Webhook → Active | ✅ On |
| Webhook URL | `APP_URL/api/github/webhook`. For local development, use a tunnel; see step 4. |
| Webhook secret | A long random string. Use the same value as `GITHUB_WEBHOOK_SECRET`. |

**Repository permissions** (read-only is enough):

| Permission | Access | Why |
| --- | --- | --- |
| Contents | Read | Push events, commits, branches |
| Pull requests | Read | PRs, reviews, merge-conflict checks |
| Issues | Read | Issues |
| Actions | Read | Workflow runs (CI/CD) |
| Metadata | Read | Required by GitHub |

No account permissions are needed.

**Subscribe to events:** Push, Pull request, Pull request review, Issues, Workflow run and Repository. GitHub always sends installation events.

**Where can this GitHub App be installed?** Choose *Only on this account* for a single team, or *Any account*.

After you create the App:

1. Note the **App ID** and the app's URL name (the *slug* in `github.com/apps/<slug>`).
2. Under **Client secrets**, generate a client secret. Note it and the **Client ID**.
3. Under **Private keys**, generate a key. Save the downloaded `.pem` file as `secrets/github-app.private-key.pem`. The `secrets/` folder is ignored by git.

## 2. Configure the server

Copy the values into `.env.local`; `.env.example` describes every option:

```
APP_URL=http://localhost:3000
GITHUB_APP_ID=123456
GITHUB_APP_SLUG=pixel-world-yourteam
GITHUB_CLIENT_ID=Iv23li...
GITHUB_CLIENT_SECRET=...
GITHUB_PRIVATE_KEY_PATH=./secrets/github-app.private-key.pem
GITHUB_WEBHOOK_SECRET=<same value as in the App>
SESSION_SECRET=<long random string>
```

You can generate a random secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Restart `npm run dev`. Then open `http://localhost:3000/api/health`. It should show `"githubConfigured": true`. Otherwise, `missing` lists the setting names that still need values; the values themselves are never shown.

## 3. Install and sign in

1. Install the App on the repositories you want to see: `https://github.com/apps/<slug>/installations/new`.
2. In Pixel Developer World, click **Sign in with GitHub**.
3. The server loads your repositories and fetches the last 7 days of history: commits on the default branch, pull requests, issues and workflow runs. The office fills with the most active contributors, one per workstation. A small spinner next to "Live from GitHub" shows that a sync is running.

You can add repositories later from the repository menu (**Add repositories on GitHub**). Use **Profile → Sync from GitHub now** to refresh.

## 4. Webhooks during local development

GitHub can't reach `localhost`, so forward webhooks through a tunnel. For example, with [smee.io](https://smee.io):

1. Open smee.io and click **Start a new channel**. Put the channel URL in the App's **Webhook URL**.
2. Run the forwarder next to `npm run dev`:

   ```powershell
   npx smee-client --url https://smee.io/<your-channel> --target http://localhost:3000/api/github/webhook
   ```

ngrok or Cloudflare Tunnel work too. Point them at port 3000 and use `https://<tunnel>/api/github/webhook` as the Webhook URL.

## Trying it without a GitHub App

With `DEV_LOGIN=1` in `.env.local` (only honored by `next dev` on localhost), you can try the live mode before you create an App:

```powershell
node scripts/send-test-webhook.mjs setup
```

```powershell
node scripts/send-test-webhook.mjs all
```

Then open `http://localhost:3000/api/dev/login`. You are signed in as a local test user who sees every repository in the database. The script sends correctly signed deliveries for a fictional `demo-org/demo-app`. Other commands: `push`, `pr-open`, `review`, `pr-merge`, `issue-open`, `issue-close`, `ci-pass`, `ci-fail`, `duplicate` (a redelivery must be ignored) and `bad-signature` (must be rejected with 401).

In this mode, nothing calls the GitHub API. History sync and merge-conflict checks need a real App.

## Production notes

- Run one long-lived Node process (`npm run build`, then `npm start`) behind HTTPS, and set `APP_URL` to the public `https://` URL. Session cookies are then marked `Secure`.
- The SQLite file lives at `DATABASE_PATH`, by default `./data/pixel-world.db`. Put it on persistent storage and back it up. Events older than 30 days are pruned automatically.
- The live stream uses Server-Sent Events. If a reverse proxy buffers responses, turn buffering off for `/api/stream`. The app already sends `X-Accel-Buffering: no` for nginx.
- Live fan-out and rate limits are kept in memory, so they work for a single instance. To run several instances, move them to a shared pub/sub service and store, such as Redis or Postgres `LISTEN`/`NOTIFY`.
