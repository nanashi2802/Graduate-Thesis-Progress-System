// Task R7a.6 (design/screens/S5.md, FR-DEF-11, FR-DEF-12, BR-11, BR-15, F4, F5, data addition D-1): the S5 view.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResultsView, S5_TEXT } from "@/app/student/defense/[defenseId]/view";
type Props = Parameters<typeof ResultsView>[0];

const notReady: Props = {
  identity: { title: "Edge scheduling", degreeLevel: "masters", milestone: "Proposal", defenseDate: "Tue 12 Jan 2027, 09:00 PHT" },
  attemptNo: 1,
  results: null,
  history: [{ id: "a1", attemptNo: 1, label: "Results not ready" }],
};
const verified: Props = {
  ...notReady,
  results: {
    verdict: "approved_with_revisions",
    members: [
      { name: "Dr. Maria Santos", designation: "Adviser", total: 87.5, actionTaken: "approved_with_revisions" },
      { name: "Dr. Jose Reyes", designation: "Lead Panel Member", total: 91, actionTaken: "approved" },
    ],
    minutes: "The panel asks for a larger sample.",
    nextSteps: [{ id: "r1", body: "Add 2 more test sites.", done: false }],
  },
};
const html = (p: Props) => renderToStaticMarkup(createElement(ResultsView, p));

describe("S5 defense results view (R7a.6)", () => {
  it("before the verification: the not-ready state and no result (BR-11)", () => {
    const out = html(notReady);
    expect(out).toContain(S5_TEXT.notReady.title);
    expect(S5_TEXT.notReady.title).toBe("The results are not ready.");
    expect(out).not.toContain("Member results");
  });

  it("names each member with the designation, and shows totals as plain ink numbers (D-1, BR-15, F4)", () => {
    const out = html(verified);
    expect(out).toContain("Dr. Maria Santos");
    expect(out).toContain("Lead Panel Member");
    const cells = [...out.matchAll(/<td[^>]*data-cell="total"[^>]*>([^<]*)</g)];
    expect(cells.map((c) => c[1])).toEqual(["87.5", "91"]);
    for (const c of out.match(/<td[^>]*data-cell="total"[^>]*>/g) ?? []) expect(c).not.toMatch(/tone-|text-(green|red|amber)/);
    expect(out).not.toMatch(/grade|passed|failed|excellent|\bof 100\b/i);
  });

  it("shows the verdict in words with its status pill (F5), the Minutes and the next steps", () => {
    const out = html(verified);
    expect(out).toMatch(/data-slot="status-pill"[^>]*>[^]*Approved with Revisions/);
    expect(out).toContain("The panel asks for a larger sample.");
    expect(out).toContain("Add 2 more test sites.");
  });

  it("keeps the attempt history in a closed group", () => {
    const out = html({ ...verified, history: [{ id: "a0", attemptNo: 1, label: "Disapproved" }, { id: "a1", attemptNo: 2, label: "Approved with Revisions" }] });
    expect(out).toContain("Attempt history");
    expect(out).toMatch(/aria-expanded="false"/);
  });
});
