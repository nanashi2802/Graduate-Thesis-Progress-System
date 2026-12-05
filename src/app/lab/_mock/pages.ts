// The /lab pages, their round and their gate (IMPLEMENTATION_PLAN.md §7, DESIGN_DECISIONS.md §3).
// Add a row when a round adds a page. Change `gate` only when DESIGN_DECISIONS.md records the result.
export type LabPage = {
  path: string;
  title: string;
  round: string;
  gate: string; // the UX-P-nn round that approves it
  built: boolean;
};

export type GateState = "Not shown" | "Waiting" | "Approved" | "Approved with changes" | "Rejected";

// Copy of the "Result" column of DESIGN_DECISIONS.md §3, 26 Nov 2026.
export const GATES: Record<string, GateState> = {
  "UX-P-01": "Approved",
  "UX-P-02": "Approved",
  "UX-P-03": "Approved",
  "UX-P-04": "Approved",
  "UX-P-05": "Approved",
  "UX-P-06": "Approved",
  "UX-P-07a": "Approved",
  "UX-P-07": "Not shown",
  "UX-P-08": "Approved",
};

export const LAB_PAGES: LabPage[] = [
  { path: "/lab/foundations", title: "Foundations: tokens, type, spacing, focus", round: "R1", gate: "UX-P-01", built: true },
  { path: "/lab/glyphs", title: "Glyphs", round: "R1", gate: "UX-P-01", built: true },
  { path: "/lab/brand", title: "Brand mark: hybrid logo (UX-D-10)", round: "R1", gate: "UX-P-01", built: true },
  { path: "/lab/typography", title: "Typography options (owner request)", round: "R1", gate: "UX-P-01", built: true },
  ...["status", "blocked-action", "flag", "empty-state", "identity-line", "docket", "stepper", "theme-toggle"].map((p) => ({
    path: `/lab/patterns/${p}`,
    title: `Pattern: ${p}`,
    round: "R1",
    gate: "UX-P-01",
    built: true,
  })),
  ...["app-shell", "sidebar", "top-bar", "toast"].map((p) => ({ path: `/lab/patterns/${p}`, title: `Pattern: ${p}`, round: "R2", gate: "UX-P-02", built: true })),
  { path: "/lab/states", title: "System states", round: "R2", gate: "UX-P-02", built: true },
  { path: "/lab/motion", title: "Motion options (D-10)", round: "R2", gate: "UX-P-02", built: true },
  { path: "/lab/glyphs#candidates", title: "Glyph candidates (D-06, D-07)", round: "R2", gate: "UX-P-02", built: true },
  ...["queue-table", "kpi-strip", "inbox", "return-composer", "dialog", "side-sheet", "form-field"].map((p) => ({
    path: `/lab/patterns/${p}`,
    title: `Pattern: ${p}`,
    round: "R3",
    gate: "UX-P-03",
    built: true,
  })),
  ...["task-list", "step-by-step"].map((p) => ({ path: `/lab/patterns/${p}`, title: `Pattern: ${p}`, round: "R4", gate: "UX-P-04", built: true })),
  { path: "/lab/screens/PROCESS", title: "Screen: PROCESS (Thesis process)", round: "R4", gate: "UX-P-04", built: true },
  ...["merge-box", "gate-box", "commit-selector", "thread-feed", "pdf-viewer"].map((p) => ({ path: `/lab/patterns/${p}`, title: `Pattern: ${p}`, round: "R5", gate: "UX-P-05", built: true })),
  ...(["student", "adviser", "panel"] as const).map((r) => ({
    path: `/lab/patterns/workspace?role=${r}`,
    title: `Pattern: workspace (${r === "student" ? "S2 Student" : r === "adviser" ? "A2 Adviser" : "P2 Panel Member"})`,
    round: "R5",
    gate: "UX-P-05",
    built: true,
  })),
  ...["slot-list", "date-picker", "defense-form", "verdict", "consultation-log"].map((p) => ({ path: `/lab/patterns/${p}`, title: `Pattern: ${p}`, round: "R6", gate: "UX-P-06", built: true })),
  { path: "/lab/patterns/tabs", title: "Pattern: tabs (R7a-b A)", round: "R7a", gate: "UX-P-07a", built: true },
  ...[
    ["S1", "Dashboard"],
    ["PROCESS?at=none", "PROCESS, no record yet (R7a.2)"],
    ["S2", "Manuscript workspace"],
    ["S3", "Documents"],
    ["S4", "Schedule"],
    ["S5", "Defense results"],
    ["S6", "Clearance"],
  ].map(([id, name]) => ({ path: `/lab/screens/${id}`, title: `Screen: ${id!.split("?")[0]} (${name})`, round: "R7a", gate: "UX-P-07a", built: true })),
  ...[
    ["A1", "Advisees"],
    ["A2", "Review and gates"],
    ["A3", "Consultations"],
    ["A4", "Availability"],
    ["A5", "Defense Day"],
  ].map(([id, name]) => ({ path: `/lab/screens/${id}`, title: `Screen: ${id} (${name})`, round: "R7b", gate: "UX-P-07b", built: true })),
  ...[
    ["P1", "Assignments"],
    ["P2", "Manuscript reader and gates"],
    ["P3", "Availability"],
    ["P4", "Defense Day and verdict"],
  ].map(([id, name]) => ({ path: `/lab/screens/${id}`, title: `Screen: ${id} (${name})`, round: "R7c", gate: "UX-P-07c", built: true })),
  { path: "/lab/screens/DENIED", title: "Screen: Access Denied (issue #94, option A)", round: "Issue #94", gate: "Issue #94", built: true },
  { path: "/lab/screens/LOGIN", title: "Screen: LOGIN (Sign in and Set a password)", round: "R7d", gate: "UX-P-07d1", built: true },
  { path: "/lab/screens/C1", title: "Screen: C1 (Overview)", round: "R7d", gate: "UX-P-07d1", built: true },
  { path: "/lab/screens/C2", title: "Screen: C2 (Students)", round: "R7d", gate: "UX-P-07d1", built: true },
  { path: "/lab/screens/C9", title: "Screen: C9 (Users)", round: "R7d", gate: "UX-P-07d1", built: true },
  { path: "/lab/screens/C10", title: "Screen: C10 (Audit log)", round: "R7d", gate: "UX-P-07d1", built: true },
  { path: "/lab/patterns/button", title: "Pattern: button (R8-a A, no visual change)", round: "R8", gate: "UX-P-08", built: true },
  { path: "/lab/screens/DENIED#r86", title: "Screen: Access Denied with a record reason (R8.6, R8-c A, live)", round: "R8", gate: "UX-P-08", built: true },
  { path: "/lab/patterns/sidebar#r87", title: "Pattern: sidebar, locked reason popover (R8.7, issue #96, live)", round: "R8", gate: "UX-P-08", built: true },
];
