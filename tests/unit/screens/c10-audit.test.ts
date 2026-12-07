// Task R7d.1 (design/screens/C10.md, FR-RPT-01, FR-RPT-02, FR-NTF-07, BR-19): the audit log screen.
// No results: "No records match these filters." Read only: no row has an action, and no button is maroon.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { C10_TEXT, AuditView, actionLabel } = await import("@/app/coordinator/audit/view");
const { auditCsv } = await import("@/app/coordinator/audit/csv");
const { auditFilters, filterHref } = await import("@/app/coordinator/audit/filters");
type Props = Parameters<typeof AuditView>[0];
type Row = Props["rows"][number];

const T1 = "11111111-1111-4111-8111-111111111111";
const NONE = { thesisId: null, actorId: null, group: null, from: null, to: null };
const row = (over: Partial<Row> = {}): Row => ({
  key: "a-1",
  source: "audit",
  at: "2027-01-06T01:00:00.000Z",
  actorName: "Dr. Rosa Villanueva (fake)",
  actorRole: "adviser",
  action: "gate_1b.endorse",
  studentName: "Ana Reyes (fake)",
  detail: "",
  ...over,
});
const html = (p: Partial<Props>) =>
  renderToStaticMarkup(
    createElement(AuditView, { rows: [], students: [], actors: [], filters: NONE, base: "/coordinator/audit", limit: 200, onExport: async () => ({ csv: "" }), ...p }),
  );

describe("C10 view (R7d.1)", () => {
  it("no results: the approved text", () => {
    expect(C10_TEXT.noMatch).toBe("No records match these filters.");
    expect(html({})).toContain(C10_TEXT.noMatch);
  });

  it("lists time (PHT, mono), actor, action, Student and detail; read only, so no row action and no maroon button (BR-19)", () => {
    const out = html({ rows: [row(), row({ key: "e-1", source: "email", actorName: "System", actorRole: null, action: "email.failed", detail: "Event A1 to Dr. Rosa Villanueva (fake), error: Fake bounce" })] });
    for (const h of ["Time", "Actor", "Action", "Student", "Detail"]) expect(out).toMatch(new RegExp(`<th scope="col"[^>]*>[\\s\\S]*?${h}`));
    expect(out).toContain(">Wed 6 Jan 2027, 09:00<");
    expect(out).toMatch(/<th scope="col"[^>]*>[\s\S]*?Time \(PHT\)/);
    expect(out).toContain(actionLabel("gate_1b.endorse"));
    expect(out).toContain("Email failed");
    expect(out).toContain("Fake bounce");
    expect(out).not.toMatch(/class="[^"]*\bbg-primary\b/);
    expect(out).toMatch(/<button[^>]*>[\s\S]*?Export CSV<\/button>/);
  });

  // R7d.11 live check: old records keep codes that have no label (BR-19). They show as words, never raw (UX-016).
  it("gives Time room for a 2-digit day and Action room for a long label (R7d.11 live check)", () => {
    const cols = html({ rows: [row()] }).match(/<col(?=[\s/>])[^>]*>/g) ?? [];
    expect(cols[0]).toContain("width:212px");
    expect(cols[2]).toContain("width:210px");
  });

  it("a password reset has its own label (BR-19: an old record keeps its code)", () => {
    expect(actionLabel("user.password_reset")).toBe("Password reset to the default");
  });

  it("an unknown action code shows as words, never blank and never raw", () => {
    expect(actionLabel("document.physical_received")).toBe("Document: physical received");
    expect(actionLabel("committee_member.link_nda")).toBe("NDA linked");
    expect(actionLabel("odd")).toBe("Odd");
    expect(actionLabel("milestone.return")).not.toBe("milestone.return");
  });

  it("the action chips keep the other filters, and the current chip is marked", () => {
    const filters = { ...NONE, thesisId: T1, group: "gate" as const };
    const out = html({ filters });
    expect(out).toMatch(/aria-current="page"[^>]*>Gates/);
    expect(out).toContain(`href="/coordinator/audit?s=${T1}&amp;g=email"`);
    expect(filterHref("/lab/screens/C10?state=working", filters, "g", null)).toBe(`/lab/screens/C10?state=working&s=${T1}`);
  });

  it("says when the list shows only the newest rows", () => {
    expect(html({ rows: [row(), row({ key: "a-2" })], limit: 2 })).toContain(C10_TEXT.capped(2));
    expect(html({ rows: [row()], limit: 2 })).not.toContain(C10_TEXT.capped(2));
  });
});

describe("C10 filters and CSV (R7d.1)", () => {
  it("reads only well-formed filters from the query", () => {
    expect(auditFilters({ s: T1, a: "x'; drop", g: "nope", from: "2027-01-01", to: "01/02/2027" })).toEqual({ ...NONE, thesisId: T1, from: "2027-01-01" });
  });

  it("quotes each cell and stops a formula from running (CSV injection)", () => {
    const csv = auditCsv([{ at: "2027-01-06T01:00:00.000Z", actorName: '=HYPERLINK("x")', actorRole: null, action: "email.failed", studentName: null, detail: 'a "b", c' }]);
    const [head, line] = csv.trimEnd().split("\r\n");
    expect(head).toBe('"Time (PHT)","Actor","Role","Action","Student","Detail"');
    expect(line).toBe('"Wed 6 Jan 2027, 09:00 PHT","\'=HYPERLINK(""x"")","system","email.failed","","a ""b"", c"');
  });
});
