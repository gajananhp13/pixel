/**
 * MOCK DATA — Lala Technologies' client projects. They keep the Repository
 * shape so the office buzz simulator and the UI work unchanged.
 */
import type { Repository } from "../types";
import { BRAND } from "@/game/copy";

export const MOCK_ORG = BRAND.orgSlug;

export const MOCK_REPOSITORIES: Repository[] = [
  {
    id: "sharma-sweets-erp",
    fullName: `${MOCK_ORG}/sharma-sweets-erp`,
    description: "Billing and inventory for Sharma Sweets (17 branches, 1 login button)",
    language: "PHP",
    defaultBranch: "main",
    baseline: { stars: 0, openIssues: 4, openPRs: 2, commitsToday: 9, branches: ["main", "task/gst-invoice", "task/login-button", "task/diwali-offer"] },
  },
  {
    id: "kyc-portal",
    fullName: `${MOCK_ORG}/kyc-portal`,
    description: "KYC upload portal for a cooperative bank. Accepts PDFs under 200 KB only.",
    language: "Java",
    defaultBranch: "main",
    baseline: { stars: 0, openIssues: 6, openPRs: 3, commitsToday: 14, branches: ["main", "task/aadhaar-masking", "task/otp-retry", "task/pdf-size"] },
  },
  {
    id: "school-fees-app",
    fullName: `${MOCK_ORG}/school-fees-app`,
    description: "Fee payment app for St. Xavier's (Pune branch). Demo every Friday.",
    language: "TypeScript",
    defaultBranch: "main",
    baseline: { stars: 0, openIssues: 2, openPRs: 1, commitsToday: 5, branches: ["main", "task/late-fee", "task/parent-login"] },
  },
  {
    id: "lala-hrms",
    fullName: `${MOCK_ORG}/lala-hrms`,
    description: "Internal HR system: attendance, leave (rejected) and Fun Friday sign-ups",
    language: "Excel VBA",
    defaultBranch: "main",
    baseline: { stars: 0, openIssues: 3, openPRs: 1, commitsToday: 4, branches: ["main", "task/biometric-sync", "task/leave-policy"] },
  },
];

export const REPO_BY_ID: Record<string, Repository> = Object.fromEntries(
  MOCK_REPOSITORIES.map((r) => [r.id, r]),
);
