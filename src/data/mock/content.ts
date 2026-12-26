/** MOCK DATA — text templates for simulated commits, PRs, issues and workflows. */

export const COMMIT_MESSAGES = [
  "fix: handle empty cart on checkout",
  "feat: add CSV export to reports",
  "refactor: extract pricing calculator",
  "chore: bump dependencies",
  "test: cover refund edge cases",
  "fix: tooltip overflow on small screens",
  "feat: dark mode for settings page",
  "perf: memoize chart series",
  "docs: update API usage examples",
  "fix: race condition in session refresh",
  "feat: retry failed webhook deliveries",
  "style: align table headers",
  "fix: null check in order mapper",
  "feat: canary deploy stage",
  "ci: cache go modules in runner",
  "feat: keyboard shortcuts for search",
  "fix: timezone drift in daily totals",
  "refactor: split auth middleware",
  "feat: add focus ring tokens",
  "fix: flaky integration test for taxes",
];

export const PR_TITLES = [
  "Add split payments to checkout",
  "Dark mode for dashboard",
  "Export reports as CSV",
  "Fix tax rounding for EU orders",
  "Canary deploys for API",
  "Design tokens v2",
  "Improve chart tooltip accessibility",
  "Cache runner dependencies",
  "Refactor auth middleware",
  "Paginate order history",
  "Add rate limiting to public API",
  "Upgrade to React 19",
];

export const ISSUE_TITLES = [
  "Checkout button unresponsive on Safari",
  "Dashboard loads slowly with 10k rows",
  "Flaky test: payments_refund_spec",
  "Dark mode contrast too low on badges",
  "Runner runs out of disk on large builds",
  "Focus ring missing on icon buttons",
  "Webhook retries spam the logs",
  "Export fails for reports over 50MB",
  "Session expires during long forms",
  "Docs: missing env var for staging",
];

export const WORKFLOWS = ["CI / build-and-test", "Deploy / staging", "Deploy / production", "Lint & typecheck"];

export const CI_FAILURE_REASONS = [
  "2 tests failed in payments_refund_spec",
  "Type error in src/charts/series.ts",
  "Terraform plan drift detected",
  "Container image failed health check",
  "Lint: 3 errors in auth middleware",
];

export const BRANCH_PREFIXES = ["feat", "fix", "chore", "refactor"];
