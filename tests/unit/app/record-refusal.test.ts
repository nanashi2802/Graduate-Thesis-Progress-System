// R8.6 (R8-c A, UX-P-08, BR-18, NFR-01): the 7 record pages refuse a record of another thesis with the Access Denied
// page and its reason. The refusal comes from the access-checked read, and the page returns it before any other read.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SITES = [
  { file: "src/app/student/pr/[prId]/page.tsx", read: "loadWorkspace(", reasons: ["manuscript"], home: "PORTAL.student" },
  { file: "src/app/adviser/pr/[prId]/page.tsx", read: "loadWorkspace(", reasons: ["manuscript"], home: "PORTAL.adviser" },
  { file: "src/app/panel/pr/[prId]/page.tsx", read: "loadWorkspace(", reasons: ["panelManuscript"], home: "PORTAL.panel_member" },
  { file: "src/app/student/defense/[defenseId]/page.tsx", read: "defensePage(", reasons: ["defense"], home: "PORTAL.student" },
  { file: "src/app/adviser/defense/[defenseId]/page.tsx", read: "defensePage(", reasons: ["defense"], home: "PORTAL.adviser" },
  { file: "src/app/panel/defense/[defenseId]/page.tsx", read: "defensePage(", reasons: ["defense"], home: "PORTAL.panel_member" },
  { file: "src/app/_components/submission-view.tsx", read: "submissionView(", reasons: ["panelRecord", "record"], home: "PORTAL[role]" },
] as const;

describe.each(SITES)("$file (R8.6)", ({ file, read, reasons, home }) => {
  const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n");

  it("uses the Access Denied page, not the old banner", () => {
    expect(src).not.toContain("_components/access-denied");
    expect(src).toContain('import { AccessDeniedPage, RECORD_REASON } from "@/components/patterns/access-denied";');
  });

  it("gives the reason, the user's own dashboard and the sign-out action (BR-18)", () => {
    const tag = src.match(/<AccessDeniedPage[^>]*\/>/)?.[0] ?? "";
    for (const r of reasons) expect(tag).toContain(`RECORD_REASON.${r}`);
    expect(tag).toContain(`homeHref={${home}}`);
    expect(tag).toContain("signOutAction={signOut}");
  });

  it("returns the refusal straight after the access-checked read, with no other read before it (NFR-01)", () => {
    const at = src.indexOf(read);
    const refusal = src.indexOf("<AccessDeniedPage");
    expect(at).toBeGreaterThan(-1);
    expect(refusal).toBeGreaterThan(at);
    expect(src.slice(at + read.length, refusal)).not.toContain("await ");
  });
});
