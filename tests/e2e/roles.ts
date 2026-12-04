// The fake users of `pnpm db:seed-dev`, the home page of each portal (SITEMAP §3) and the heading of that page.
export const ROLES = [
  { name: "student", email: "student@example.test", home: "/student/dashboard", heading: "Dashboard" },
  { name: "adviser", email: "adviser@example.test", home: "/adviser/dashboard", heading: "Advisees" },
  { name: "panel", email: "panel@example.test", home: "/panel/dashboard", heading: "Assignments" },
  { name: "coordinator", email: "coordinator@example.test", home: "/coordinator/dashboard", heading: "Dashboard" },
] as const;

export type RoleName = (typeof ROLES)[number]["name"];

/** The saved session of a role. Write it in `auth.setup.ts`. Use it with `test.use({ storageState })`. */
export const AUTH_FILE = (role: RoleName) => `tests/e2e/.auth/${role}.json`;
