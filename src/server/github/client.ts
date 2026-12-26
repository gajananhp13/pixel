/**
 * Minimal GitHub REST client for a GitHub App:
 *  - app JWT -> installation access tokens (cached until shortly before expiry)
 *  - user-to-server tokens from the OAuth web flow (with refresh)
 *  - rate-limit aware fetch: stops non-essential calls when the budget runs low
 */
import { env, githubPrivateKey } from "../env";
import { githubAppJwt } from "../crypto";

const API = "https://api.github.com";

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly rateLimitedUntil?: number,
  ) {
    super(message);
  }
}

interface RateState {
  remaining: number;
  resetAt: number;
}

const g = globalThis as unknown as {
  __pwRate?: Map<string, RateState>;
  __pwInstallTokens?: Map<number, { token: string; expiresAt: number }>;
};
const rate = (g.__pwRate ??= new Map());
const installTokens = (g.__pwInstallTokens ??= new Map());

/** Budget we keep in reserve for webhooks-driven calls (conflict checks) and sign-ins. */
const RESERVE = 200;

export function hasBudget(bucket: string, need = 1): boolean {
  const r = rate.get(bucket);
  if (!r || r.resetAt < Date.now()) return true;
  return r.remaining - need > RESERVE;
}

export interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Rate-limit bucket: one per token family ("app", "inst:<id>", "user:<id>"). */
  bucket: string;
  token: string;
  tokenType?: "token" | "Bearer";
}

export async function githubRequest<T>(pathOrUrl: string, opts: RequestOptions): Promise<T> {
  const r = rate.get(opts.bucket);
  if (r && r.remaining <= 0 && r.resetAt > Date.now()) {
    throw new GitHubError("GitHub rate limit reached", 429, r.resetAt);
  }
  const url = pathOrUrl.startsWith("http") ? pathOrUrl : `${API}${pathOrUrl}`;
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "pixel-developer-world",
      Authorization: `${opts.tokenType ?? "Bearer"} ${opts.token}`,
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });

  const remaining = Number(res.headers.get("x-ratelimit-remaining"));
  const reset = Number(res.headers.get("x-ratelimit-reset"));
  if (Number.isFinite(remaining) && Number.isFinite(reset) && res.headers.has("x-ratelimit-remaining")) {
    rate.set(opts.bucket, { remaining, resetAt: reset * 1000 });
  }

  if (res.status === 403 || res.status === 429) {
    const retryAfter = Number(res.headers.get("retry-after"));
    const limited = remaining === 0 || Number.isFinite(retryAfter);
    if (limited) {
      const until = Number.isFinite(retryAfter) && retryAfter > 0 ? Date.now() + retryAfter * 1000 : reset * 1000;
      rate.set(opts.bucket, { remaining: 0, resetAt: until });
      throw new GitHubError("GitHub rate limit reached", 429, until);
    }
  }
  if (!res.ok) {
    let message = res.statusText;
    try {
      message = ((await res.json()) as { message?: string }).message ?? message;
    } catch {
      /* not JSON */
    }
    throw new GitHubError(`GitHub ${res.status} on ${pathOrUrl.split("?")[0]}: ${message}`, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// App and installation auth
// ---------------------------------------------------------------------------

function appJwt(): string {
  const appId = env.appId;
  const pem = githubPrivateKey();
  if (!appId || !pem) throw new GitHubError("GitHub App is not configured", 503);
  return githubAppJwt(appId, pem);
}

export async function installationToken(installationId: number): Promise<string> {
  const cached = installTokens.get(installationId);
  if (cached && cached.expiresAt - 5 * 60_000 > Date.now()) return cached.token;
  const res = await githubRequest<{ token: string; expires_at: string }>(`/app/installations/${installationId}/access_tokens`, {
    method: "POST",
    bucket: "app",
    token: appJwt(),
  });
  installTokens.set(installationId, { token: res.token, expiresAt: Date.parse(res.expires_at) });
  return res.token;
}

/** GET as an installation. */
export async function asInstallation<T>(installationId: number, path: string): Promise<T> {
  return githubRequest<T>(path, { bucket: `inst:${installationId}`, token: await installationToken(installationId) });
}

export function forgetInstallationToken(installationId: number) {
  installTokens.delete(installationId);
}

// ---------------------------------------------------------------------------
// User (OAuth web flow for GitHub Apps)
// ---------------------------------------------------------------------------

export interface UserTokenResponse {
  access_token: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
}

async function tokenRequest(params: Record<string, string>): Promise<UserTokenResponse> {
  if (!env.clientId || !env.clientSecret) throw new GitHubError("GitHub App is not configured", 503);
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "pixel-developer-world" },
    body: JSON.stringify({ client_id: env.clientId, client_secret: env.clientSecret, ...params }),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const data = (await res.json()) as UserTokenResponse & { error?: string; error_description?: string };
  if (!res.ok || data.error || !data.access_token) {
    throw new GitHubError(data.error_description ?? data.error ?? "Token exchange failed", res.ok ? 400 : res.status);
  }
  return data;
}

export const exchangeOAuthCode = (code: string, redirectUri: string) => tokenRequest({ code, redirect_uri: redirectUri });

export const refreshUserToken = (refreshToken: string) => tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });

export function asUser<T>(userId: number, token: string, path: string): Promise<T> {
  return githubRequest<T>(path, { bucket: `user:${userId}`, token });
}

// ---------------------------------------------------------------------------
// Payload shapes we read (only the fields we use)
// ---------------------------------------------------------------------------

export interface GhUser {
  id: number;
  login: string;
  name?: string | null;
  avatar_url?: string;
  type?: string;
}

export interface GhRepo {
  id: number;
  name: string;
  full_name: string;
  private?: boolean;
  description?: string | null;
  language?: string | null;
  default_branch?: string;
  html_url?: string;
  stargazers_count?: number;
  owner?: GhUser;
}

export interface GhInstallation {
  id: number;
  account?: GhUser | null;
  suspended_at?: string | null;
}

export interface GhPull {
  number: number;
  title: string;
  state: "open" | "closed";
  html_url: string;
  user: GhUser | null;
  head: { ref: string; sha: string };
  base: { ref: string; sha: string };
  created_at: string;
  updated_at?: string;
  merged_at?: string | null;
  merged?: boolean;
  merged_by?: GhUser | null;
  mergeable?: boolean | null;
  mergeable_state?: string;
  draft?: boolean;
}

export interface GhIssue {
  number: number;
  title: string;
  state: "open" | "closed";
  html_url: string;
  user: GhUser | null;
  created_at: string;
  closed_at?: string | null;
  updated_at?: string;
  closed_by?: GhUser | null;
  pull_request?: unknown;
}

export interface GhWorkflowRun {
  id: number;
  name?: string | null;
  run_number?: number;
  run_attempt?: number;
  head_branch?: string | null;
  head_sha?: string;
  status?: string | null;
  conclusion?: string | null;
  html_url?: string;
  created_at?: string;
  updated_at?: string;
  actor?: GhUser | null;
  triggering_actor?: GhUser | null;
  display_title?: string;
}

export interface GhCommit {
  sha: string;
  html_url?: string;
  commit: { message: string; author?: { name?: string; email?: string; date?: string } | null };
  author?: GhUser | null;
}
