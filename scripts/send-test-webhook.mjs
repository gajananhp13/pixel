#!/usr/bin/env node
/**
 * Sends signed, GitHub-shaped webhook deliveries to the local server, so the
 * GitHub mode can be tried without a real repository (pair with DEV_LOGIN=1).
 *
 *   node scripts/send-test-webhook.mjs setup          # installation with a demo repository
 *   node scripts/send-test-webhook.mjs push           # one of the events below
 *   node scripts/send-test-webhook.mjs all            # a short story: push, PR, review, merge, issue, CI
 *   node scripts/send-test-webhook.mjs bad-signature  # must be rejected with 401
 *
 * Events: setup, push, pr-open, review, pr-merge, issue-open, issue-close, ci-pass, ci-fail
 * Reads APP_URL and GITHUB_WEBHOOK_SECRET from the environment or .env.local.
 */
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

function loadEnvFile(file) {
  try {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* optional */
  }
}
loadEnvFile(".env.local");

const APP_URL = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const SECRET = process.env.GITHUB_WEBHOOK_SECRET;
if (!SECRET || SECRET === "replace-me") {
  console.error("Set GITHUB_WEBHOOK_SECRET in .env.local first.");
  process.exit(1);
}

// ---- a small fictional repository and team (test data only) -----------------
const INSTALLATION = { id: 4242001, account: { login: "demo-org", id: 777001, type: "Organization" } };
const REPO = {
  id: 900001,
  name: "demo-app",
  full_name: "demo-org/demo-app",
  private: false,
  description: "Test repository fed by scripts/send-test-webhook.mjs",
  language: "TypeScript",
  default_branch: "main",
  html_url: "https://github.com/demo-org/demo-app",
  stargazers_count: 12,
  owner: { login: "demo-org", id: 777001, type: "Organization" },
};
const PEOPLE = [
  { login: "ada-dev", id: 81001, name: "Ada Developer" },
  { login: "lin-codes", id: 81002, name: "Lin Codes" },
  { login: "sam-reviews", id: 81003, name: "Sam Reviews" },
  { login: "kai-ops", id: 81004, name: "Kai Ops" },
];
const user = (p) => ({ login: p.login, id: p.id, type: "User", avatar_url: `https://avatars.githubusercontent.com/u/${p.id}` });
const pick = (i) => PEOPLE[i % PEOPLE.length];
const now = () => new Date().toISOString();
const sha = () => Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
const n = Number(process.env.PR_NUMBER) || 100 + Math.floor(Math.random() * 800);

function pr(number, author, extra = {}) {
  return {
    number,
    title: `Add dark mode toggle (#${number})`,
    state: "open",
    html_url: `${REPO.html_url}/pull/${number}`,
    user: user(author),
    head: { ref: `feat/dark-mode-${number}`, sha: sha() },
    base: { ref: "main", sha: sha() },
    created_at: now(),
    updated_at: now(),
    merged: false,
    ...extra,
  };
}

const builders = {
  setup: () => [
    "installation",
    { action: "created", installation: INSTALLATION, repositories: [{ id: REPO.id, name: REPO.name, full_name: REPO.full_name, private: false }], sender: user(PEOPLE[0]) },
  ],
  push: () => {
    const a = pick(Math.floor(Math.random() * 4));
    const id = sha();
    return [
      "push",
      {
        ref: "refs/heads/main",
        before: sha(),
        after: id,
        created: false,
        deleted: false,
        repository: REPO,
        installation: { id: INSTALLATION.id },
        sender: user(a),
        commits: [{ id, distinct: true, message: "Fix flaky login test\n\nRetry the token refresh once.", timestamp: now(), url: `${REPO.html_url}/commit/${id}`, author: { name: a.name, username: a.login } }],
        head_commit: { id, message: "Fix flaky login test", timestamp: now(), author: { name: a.name, username: a.login } },
      },
    ];
  },
  "pr-open": () => ["pull_request", { action: "opened", number: n, pull_request: pr(n, PEOPLE[1]), repository: REPO, installation: { id: INSTALLATION.id }, sender: user(PEOPLE[1]) }],
  review: () => [
    "pull_request_review",
    {
      action: "submitted",
      review: { id: Date.now(), state: "approved", user: user(PEOPLE[2]), submitted_at: now(), html_url: `${REPO.html_url}/pull/${n}#review` },
      pull_request: pr(n, PEOPLE[1]),
      repository: REPO,
      installation: { id: INSTALLATION.id },
      sender: user(PEOPLE[2]),
    },
  ],
  "pr-merge": () => [
    "pull_request",
    {
      action: "closed",
      number: n,
      pull_request: pr(n, PEOPLE[1], { state: "closed", merged: true, merged_at: now(), merged_by: user(PEOPLE[2]) }),
      repository: REPO,
      installation: { id: INSTALLATION.id },
      sender: user(PEOPLE[2]),
    },
  ],
  "issue-open": () => [
    "issues",
    {
      action: "opened",
      issue: { number: n + 1, title: "Settings page crashes on Safari", state: "open", html_url: `${REPO.html_url}/issues/${n + 1}`, user: user(PEOPLE[3]), created_at: now(), updated_at: now() },
      repository: REPO,
      installation: { id: INSTALLATION.id },
      sender: user(PEOPLE[3]),
    },
  ],
  "issue-close": () => [
    "issues",
    {
      action: "closed",
      issue: { number: n + 1, title: "Settings page crashes on Safari", state: "closed", html_url: `${REPO.html_url}/issues/${n + 1}`, user: user(PEOPLE[3]), created_at: now(), closed_at: now(), updated_at: now() },
      repository: REPO,
      installation: { id: INSTALLATION.id },
      sender: user(PEOPLE[0]),
    },
  ],
  "ci-pass": () => ciRun("success"),
  "ci-fail": () => ciRun("failure"),
};

function ciRun(conclusion) {
  const id = Date.now();
  return [
    "workflow_run",
    {
      action: "completed",
      workflow_run: {
        id,
        name: "CI",
        run_number: id % 1000,
        run_attempt: 1,
        head_branch: "main",
        head_sha: sha(),
        status: "completed",
        conclusion,
        html_url: `${REPO.html_url}/actions/runs/${id}`,
        created_at: now(),
        updated_at: now(),
        actor: user(PEOPLE[0]),
        triggering_actor: user(PEOPLE[0]),
      },
      repository: REPO,
      installation: { id: INSTALLATION.id },
      sender: user(PEOPLE[0]),
    },
  ];
}

async function send(name, { badSignature = false } = {}) {
  const [event, payload] = builders[name]();
  const body = JSON.stringify(payload);
  const signature = "sha256=" + createHmac("sha256", badSignature ? "wrong-secret" : SECRET).update(body).digest("hex");
  const delivery = randomUUID();
  const res = await fetch(`${APP_URL}/api/github/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-GitHub-Event": event, "X-GitHub-Delivery": delivery, "X-Hub-Signature-256": signature },
    body,
  });
  const text = await res.text();
  console.log(`${name.padEnd(13)} ${event.padEnd(20)} -> ${res.status} ${text}`);
  return { res, delivery, event, body, signature };
}

const which = process.argv[2] || "all";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (which === "bad-signature") {
  const { res } = await send("push", { badSignature: true });
  process.exit(res.status === 401 ? 0 : 1);
} else if (which === "duplicate") {
  // the same delivery twice: the second must be reported as a duplicate
  const first = await send("push");
  const res = await fetch(`${APP_URL}/api/github/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-GitHub-Event": first.event, "X-GitHub-Delivery": first.delivery, "X-Hub-Signature-256": first.signature },
    body: first.body,
  });
  console.log(`redelivery    ${first.event.padEnd(20)} -> ${res.status} ${await res.text()}`);
} else if (which === "all") {
  for (const step of ["setup", "push", "pr-open", "review", "pr-merge", "issue-open", "ci-fail", "ci-pass", "issue-close"]) {
    await send(step);
    await sleep(Number(process.env.STEP_MS) || 4000);
  }
} else if (builders[which]) {
  await send(which);
} else {
  console.error(`Unknown event "${which}". Try: ${Object.keys(builders).join(", ")}, all, duplicate, bad-signature`);
  process.exit(1);
}
