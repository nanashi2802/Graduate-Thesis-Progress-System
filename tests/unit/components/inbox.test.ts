// Task R3.3 (design/screens/C4.md, C5.md, UX-034, BR-19): the inbox (list, viewer, record).
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Inbox, InboxActions, InboxList, InboxRecord, StateBar, type InboxItem } from "@/components/patterns/inbox";

const ITEMS: InboxItem[] = [
  { id: "b", href: "?scan=b", student: "Bea Santos", ageDays: 3, late: false, form: "TDW_07", state: "scan_uploaded", milestone: "Proposal" },
  { id: "d", href: "?scan=d", student: "Dino Aquino", ageDays: 6, late: true, form: "TDW_12", state: "scan_uploaded", milestone: "Final" },
];

describe("inbox (R3.3)", () => {
  it("lays out 300 px / flexible / 300 px at laptop, and puts the record under the viewer below 1024 px", () => {
    const html = renderToStaticMarkup(createElement(Inbox, { label: "Scans to check", list: "L", viewer: "V", record: "R" }));
    expect(html).toContain("lg:grid-cols-[300px_minmax(0,1fr)_300px]");
    expect(html).toMatch(/data-region="list"[\s\S]*data-region="viewer"[\s\S]*data-region="record"/);
    const src = readFileSync("src/components/patterns/inbox/index.tsx", "utf8");
    expect(src).toMatch(/sm:\[grid-template-areas:'list_viewer'_'list_record'\]/);
    expect(src).toMatch(/^"use client";\r?\n\/\/ Source: |^\/\/ Source: /);
  });

  it("lists one link for each scan, oldest first, with the stamp, the Student, the age and the milestone", () => {
    const html = renderToStaticMarkup(createElement(InboxList, { label: "Scans to check", items: ITEMS, selectedId: "d", empty: "No scans" }));
    expect(html.indexOf("Dino Aquino")).toBeLessThan(html.indexOf("Bea Santos"));
    expect(html.match(/<a /g)?.length).toBe(2);
    expect(html).toMatch(/<a[^>]*aria-current="true"[^>]*href="\?scan=d"|<a[^>]*href="\?scan=d"[^>]*aria-current="true"/);
    expect(html).toContain("TDW 12");
    expect(html).toContain("6d");
    expect(html).toContain("Final");
  });

  it("shows a long row title in full: it wraps, never cut (R7d.20: clearance items at 768 px)", () => {
    const long = "Journal publication copy or acceptance letter";
    const html = renderToStaticMarkup(createElement(InboxList, { label: "Evidence", items: [{ ...ITEMS[0]!, student: long }], empty: "none" }));
    const title = html.match(new RegExp('<span class="([^"]*)">' + long + "</span>"))?.[1] ?? "";
    expect(title).toContain("break-words");
    expect(title).not.toContain("truncate");
  });

  it("shows the first-day text when no scan waits", () => {
    const html = renderToStaticMarkup(
      createElement(InboxList, { label: "Scans to check", items: [], empty: "No scans are waiting. New scans appear here when a Student uploads one." }),
    );
    expect(html).toContain("No scans are waiting. New scans appear here when a Student uploads one.");
    expect(html).not.toContain("<a ");
  });

  it("shows a 2-step state bar with a text label for each step", () => {
    const html = renderToStaticMarkup(
      createElement(StateBar, { steps: [{ label: "Scan uploaded", state: "done" }, { label: "Verified", state: "todo" }] }),
    );
    expect(html).toMatch(/<ol/);
    expect(html.match(/<li/g)?.length).toBe(2);
    expect(html).toContain("Scan uploaded");
    expect(html).toMatch(/sr-only[^>]*>[^<]*(done|Done)/);
  });

  it("always shows the file details in the record", () => {
    const html = renderToStaticMarkup(
      createElement(InboxRecord, {
        form: "TDW_12",
        state: "scan_uploaded",
        name: "Final Defense Endorsement",
        student: "Dino Aquino",
        milestone: "Final",
        steps: [{ label: "Scan uploaded", state: "done" }, { label: "Verified", state: "todo" }],
        actions: "ACTIONS",
        details: { uploadedAt: new Date("2027-01-12T01:00:00Z"), by: "Dino Aquino", sha256: "ab".repeat(32) },
      }),
    );
    expect(html).toContain("ACTIONS");
    expect(html).toContain("SHA-256");
    expect(html).toContain("ab".repeat(32));
  });
});

// R7d.12 (design/screens/C4.md, C5.md, BR-18): the record has exactly 2 full-width actions.
describe("inbox actions (R7d.12)", () => {
  const html = (p: Partial<Parameters<typeof InboxActions>[0]> = {}) =>
    renderToStaticMarkup(createElement(InboxActions, { primaryLabel: "Verify", onPrimary: () => {}, onReturn: () => {}, ...p }));
  const buttons = (out: string) => out.match(/<button[^>]*>/g) ?? [];

  it("gives exactly 2 full-width actions: the maroon one first, then Return", () => {
    const out = html();
    expect(buttons(out)).toHaveLength(2);
    for (const b of buttons(out)) expect(b).toMatch(/class="[^"]*\bw-full\b/);
    expect(buttons(out)[0]).toMatch(/\bbg-primary\b/);
    expect(buttons(out)[1]).not.toMatch(/\bbg-primary\b/);
    expect(out.indexOf("Verify")).toBeLessThan(out.indexOf("Return"));
  });

  it("a blocked first action keeps its place and shows its reason (BR-18)", () => {
    const out = html({ primaryLabel: "Confirm date", blocked: "The printed copies are not received." });
    expect(buttons(out)).toHaveLength(2);
    expect(buttons(out)[0]).toContain('aria-disabled="true"');
    expect(out).toContain("The printed copies are not received.");
  });
});

// R7d.13 (C4 screenshots): "Official receipt · Locked as submitted" is wider than the list. It must wrap, never spill.
describe("inbox stamps wrap (R7d.13)", () => {
  const stamp = (html: string) => html.match(/<span data-slot="document-stamp"[^>]*class="([^"]*)"/)![1]!.split(" ");
  const item = { ...ITEMS[0]!, form: "Signed final manuscript", state: "locked_as_submitted" as const };
  const record = { form: item.form, state: item.state, name: "n", student: "s", milestone: "Final", steps: [], details: { uploadedAt: new Date(0), by: "b", sha256: "a" } };

  it.each([
    ["the list", () => renderToStaticMarkup(createElement(InboxList, { label: "Scans", items: [item], empty: "none" }))],
    ["the record", () => renderToStaticMarkup(createElement(InboxRecord, record))],
  ])("in %s", (_name, render) => {
    const classes = stamp(render());
    expect(classes).toEqual(expect.arrayContaining(["max-w-full", "flex-wrap", "whitespace-normal"]));
    expect(classes).not.toContain("whitespace-nowrap");
  });
});
