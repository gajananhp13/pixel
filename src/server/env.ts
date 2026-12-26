/**
 * Server-side configuration. Everything here is read from the environment
 * (.env.local in development) and never shipped to the browser.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const PLACEHOLDER = /^(|replace-me|your-.*)$/i;

function read(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v && !PLACEHOLDER.test(v) ? v : undefined;
}

export const env = {
  get appUrl() {
    return (read("APP_URL") ?? "http://localhost:3000").replace(/\/$/, "");
  },
  get appId() {
    return read("GITHUB_APP_ID");
  },
  /** The app's URL name (github.com/apps/<slug>), used for the install link. */
  get appSlug() {
    return read("GITHUB_APP_SLUG");
  },
  get clientId() {
    return read("GITHUB_CLIENT_ID");
  },
  get clientSecret() {
    return read("GITHUB_CLIENT_SECRET");
  },
  get webhookSecret() {
    return read("GITHUB_WEBHOOK_SECRET");
  },
  get sessionSecret() {
    return read("SESSION_SECRET");
  },
  get databasePath() {
    // runtime paths from the environment: keep the bundler from tracing the whole project
    return path.resolve(/*turbopackIgnore: true*/ process.cwd(), read("DATABASE_PATH") ?? "./data/pixel-world.db");
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
  /**
   * Development-only sign-in that skips GitHub (see /api/dev/login).
   * Requires DEV_LOGIN=1 and is always off in production builds.
   */
  get devLoginEnabled() {
    return process.env.NODE_ENV === "development" && read("DEV_LOGIN") === "1";
  },
};

let cachedKey: string | null = null;

/** The GitHub App private key (PEM), from GITHUB_PRIVATE_KEY or GITHUB_PRIVATE_KEY_PATH. */
export function githubPrivateKey(): string | undefined {
  if (cachedKey) return cachedKey;
  const inline = read("GITHUB_PRIVATE_KEY");
  if (inline) {
    cachedKey = inline.replace(/\\n/g, "\n");
    return cachedKey;
  }
  const file = read("GITHUB_PRIVATE_KEY_PATH");
  if (!file) return undefined;
  try {
    cachedKey = readFileSync(path.resolve(/*turbopackIgnore: true*/ process.cwd(), file), "utf8");
    return cachedKey;
  } catch {
    return undefined;
  }
}

/** Names of required settings that are missing (never their values). */
export function missingGithubConfig(): string[] {
  const missing: string[] = [];
  if (!env.appId) missing.push("GITHUB_APP_ID");
  if (!env.clientId) missing.push("GITHUB_CLIENT_ID");
  if (!env.clientSecret) missing.push("GITHUB_CLIENT_SECRET");
  if (!env.webhookSecret) missing.push("GITHUB_WEBHOOK_SECRET");
  if (!env.sessionSecret) missing.push("SESSION_SECRET");
  if (!githubPrivateKey()) missing.push("GITHUB_PRIVATE_KEY_PATH");
  return missing;
}

export function githubConfigured(): boolean {
  return missingGithubConfig().length === 0;
}

/** True when sign-in can work at all: real GitHub, or the dev-only login. */
export function signInAvailable(): boolean {
  return githubConfigured() || (env.devLoginEnabled && !!env.sessionSecret);
}

export function installUrl(): string | undefined {
  return env.appSlug ? `https://github.com/apps/${env.appSlug}/installations/new` : undefined;
}
