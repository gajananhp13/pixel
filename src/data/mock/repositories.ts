/**
 * MOCK DATA — your startup's product areas. They keep the Repository shape so
 * the optional office-buzz simulator and the UI work unchanged.
 */
import type { Repository } from "../types";
import { BRAND } from "@/game/copy";

export const MOCK_ORG = BRAND.orgSlug;

export const MOCK_REPOSITORIES: Repository[] = [
  {
    id: "product-app",
    fullName: `${MOCK_ORG}/product-app`,
    description: "The product itself: the app your customers use.",
    language: "TypeScript",
    defaultBranch: "main",
    baseline: { stars: 0, openIssues: 3, openPRs: 1, commitsToday: 4, branches: ["main", "feature/onboarding", "feature/payments"] },
  },
  {
    id: "landing-site",
    fullName: `${MOCK_ORG}/landing-site`,
    description: "Landing page, waitlist form and pricing page.",
    language: "JavaScript",
    defaultBranch: "main",
    baseline: { stars: 0, openIssues: 1, openPRs: 1, commitsToday: 2, branches: ["main", "experiment/headline-b"] },
  },
  {
    id: "infra",
    fullName: `${MOCK_ORG}/infra`,
    description: "Hosting, backups and the monthly bill.",
    language: "HCL",
    defaultBranch: "main",
    baseline: { stars: 0, openIssues: 1, openPRs: 0, commitsToday: 1, branches: ["main", "chore/cheaper-instances"] },
  },
  {
    id: "growth",
    fullName: `${MOCK_ORG}/growth`,
    description: "Campaigns, referral experiments and sales notes.",
    language: "Python",
    defaultBranch: "main",
    baseline: { stars: 0, openIssues: 2, openPRs: 1, commitsToday: 2, branches: ["main", "experiment/referrals"] },
  },
];

export const REPO_BY_ID: Record<string, Repository> = Object.fromEntries(
  MOCK_REPOSITORIES.map((r) => [r.id, r]),
);
