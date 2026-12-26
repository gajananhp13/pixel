/**
 * MOCK DATA — fictional repositories for the Phase 1 simulator.
 * Phase 2 loads the user's connected GitHub repositories instead.
 */
import type { Repository } from "../types";

export const MOCK_ORG = "nimbus-labs";

export const MOCK_REPOSITORIES: Repository[] = [
  {
    id: "checkout-api",
    fullName: `${MOCK_ORG}/checkout-api`,
    description: "Payments and order checkout service",
    language: "Go",
    defaultBranch: "main",
    baseline: { stars: 214, openIssues: 4, openPRs: 2, commitsToday: 9, branches: ["main", "feat/split-payments", "fix/tax-rounding", "chore/deps"] },
  },
  {
    id: "web-dashboard",
    fullName: `${MOCK_ORG}/web-dashboard`,
    description: "Customer-facing analytics dashboard",
    language: "TypeScript",
    defaultBranch: "main",
    baseline: { stars: 389, openIssues: 6, openPRs: 3, commitsToday: 14, branches: ["main", "feat/dark-mode", "feat/export-csv", "fix/chart-tooltip"] },
  },
  {
    id: "infra-pipelines",
    fullName: `${MOCK_ORG}/infra-pipelines`,
    description: "CI/CD workflows and Terraform modules",
    language: "HCL",
    defaultBranch: "main",
    baseline: { stars: 57, openIssues: 2, openPRs: 1, commitsToday: 5, branches: ["main", "feat/canary-deploys", "fix/runner-cache"] },
  },
  {
    id: "design-system",
    fullName: `${MOCK_ORG}/design-system`,
    description: "Shared React component library",
    language: "TypeScript",
    defaultBranch: "main",
    baseline: { stars: 142, openIssues: 3, openPRs: 1, commitsToday: 4, branches: ["main", "feat/token-v2", "fix/focus-ring"] },
  },
];

export const REPO_BY_ID: Record<string, Repository> = Object.fromEntries(
  MOCK_REPOSITORIES.map((r) => [r.id, r]),
);
