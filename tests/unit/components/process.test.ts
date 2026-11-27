// Task R4.3 (design/screens/PROCESS.md, DESIGN.md §8.2, §8.12, G2, G3, FR-TRK-01, FR-DOC-01): the content and the
// view of the Thesis process screen. 4 steps, no Stage 0, the counts of the Student's degree level only.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { processPosition, processSteps } from "@/app/student/process/steps";
import { ProcessView } from "@/app/student/process/view";

const text = (degree: "masters" | "doctoral") =>
  processSteps(degree)
    .flatMap((s) => s.activities.map((a) => `${a.who} ${a.text}`))
    .join("\n");

describe("PROCESS content (R4.3)", () => {
  it("has 4 steps: Proposal, Pre-Final, Final, Clearance. Stage 0 is not a step", () => {
    expect(processSteps("masters").map((s) => s.title)).toEqual(["Proposal", "Pre-Final", "Final", "Clearance"]);
    const codes = processSteps("doctoral").flatMap((s) => s.forms.map((f) => f.code));
    for (const advising of ["TDW_01", "TDW_02", "TDW_04"]) expect(codes).not.toContain(advising);
  });

  it("names the counts of the degree level only (G2): 2 or 3 Panel Members, Final Panel 3 or 4, 5 or 6 copies", () => {
    const m = text("masters");
    const d = text("doctoral");
    expect(m).toContain("2 Panel Members");
    expect(m).not.toContain("3 Panel Members");
    expect(d).toContain("3 Panel Members");
    expect(d).not.toContain("2 Panel Members");
    expect(m).toMatch(/Final Panel of 3 members/);
    expect(d).toMatch(/Final Panel of 4 members/);
    expect(m).toContain("5 printed copies");
    expect(d).toContain("6 printed copies");
  });

  it("D-6: names the counts of the thesis template when the page passes them, not the v1 defaults", () => {
    const counts = { proposal: { panelSize: 4, printedCopies: 7 }, pre_final: { panelSize: 4, printedCopies: 8 }, final: { panelSize: 5, printedCopies: 9 } };
    const t = processSteps("masters", counts).flatMap((s) => s.activities.map((a) => a.text)).join(" | ");
    expect(t).toContain("your Adviser and 4 Panel Members");
    expect(t).toMatch(/Final Panel of 5 members/);
    expect(t).toContain("You hand in 7 printed copies");
    expect(t).toContain("You hand in 8 printed copies");
    expect(t).toContain("You hand in 9 printed copies");
    expect(t).not.toContain("2 Panel Members");
  });

  it("lists the forms of each step from the default templates (migration 0003)", () => {
    const forms = Object.fromEntries(processSteps("masters").map((s) => [s.title, s.forms.map((f) => f.code)]));
    expect(forms["Proposal"]).toEqual(["TDW_03", "TDW_05", "TDW_06", "TDW_07", "TDW_08"]);
    expect(forms["Pre-Final"]).toEqual(["TDW_03", "TDW_09", "TDW_10"]);
    expect(forms["Final"]).toEqual(["TDW_03", "TDW_05", "TDW_11", "TDW_12", "TDW_13"]);
    expect(forms["Clearance"]).toEqual([]);
  });

  it("names each gate and each defense in its step, in order", () => {
    const kinds = (title: string) => processSteps("masters").find((s) => s.title === title)!.activities.filter((a) => a.kind).map((a) => a.text.split(".")[0]);
    expect(kinds("Proposal")).toEqual(["Gate 1a", "Gate 1b", "Proposal Defense"]);
    expect(kinds("Final")).toEqual(["Gate 1a", "Gate 1b", "Final Defense"]);
    expect(kinds("Clearance")).toContain("Gate 2");
    // UI words: no "signed" for an in-system action (BR-01, G9), no "Evaluator" or "Admin" (AGENTS.md §8).
    const all = text("masters") + text("doctoral");
    expect(all).not.toMatch(/Evaluator|Admin|e-sign/i);
    expect(all).not.toMatch(/\b(endorsement|approval) (is )?signed\b/i);
  });

  it("maps the milestone to the step, with the same rule as the S1 stepper", () => {
    expect(processPosition("proposal", "DRAFT")).toEqual({ current: 1, completed: [] });
    expect(processPosition("pre_final", "READY")).toEqual({ current: 2, completed: [1] });
    expect(processPosition("final", "DEFENSE_SCHEDULED")).toEqual({ current: 3, completed: [1, 2] });
    expect(processPosition("final", "FINAL_APPROVED")).toEqual({ current: 4, completed: [1, 2, 3] });
    expect(processPosition("final", "CLEARED")).toEqual({ current: null, completed: [1, 2, 3, 4] });
  });
});

describe("PROCESS view (R4.3)", () => {
  const render = (extra: Partial<Parameters<typeof ProcessView>[0]> = {}) =>
    renderToStaticMarkup(
      createElement(ProcessView, { degreeLevel: "masters", position: processPosition("pre_final", "READY"), formHref: (c: string) => `/forms/${c}.doc`, ...extra }),
    );

  it("shows the title with the degree level, the stepper and the 4 steps", () => {
    const html = render();
    expect(html).toMatch(/<h1[^>]*>Thesis process<\/h1>/);
    expect(html).toContain("Master&#x27;s");
    expect(html).toMatch(/data-slot="stepper"/);
    expect(html.match(/data-slot="step"/g)).toHaveLength(4);
    expect(html).toMatch(/aria-current="step"[^]*Pre-Final/);
  });

  it("gives each form its mono number, its name and a 'Download form' link with a unique name", () => {
    const html = render();
    expect(html).toMatch(/font-mono[^>]*>TDW 09</);
    expect(html).toContain("Pre-Final Defense Endorsement Form");
    expect(html).toMatch(/<a[^>]*href="\/forms\/TDW_09.doc"[^>]*download[^>]*>Download form<span class="sr-only">, TDW 09/);
  });

  it("has no action other than form downloads: no button except the step toggles", () => {
    const html = render();
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    for (const b of buttons) expect(b).toMatch(/aria-expanded|data-slot="step-toggle-all"/);
    expect(html).not.toMatch(/<form/);
  });

  it("without formHref (R4-b C), a form shows its number and name and no download", () => {
    const html = render({ formHref: undefined });
    expect(html).toContain("TDW 09");
    expect(html).not.toContain("Download form");
  });
});

// Task R7a.2 (UX-P-07a): the first-day state moves from page.tsx into the view, so /lab shows the real text.
describe("PROCESS view, no record yet (R7a.2)", () => {
  it("shows the first-day empty state and no step", async () => {
    const { ProcessEmptyView, PROCESS_NO_RECORD } = await import("@/app/student/process/view");
    const html = renderToStaticMarkup(createElement(ProcessEmptyView));
    expect(html).toMatch(/<h1[^>]*>Thesis process<\/h1>/);
    expect(html).toContain(PROCESS_NO_RECORD.title);
    expect(PROCESS_NO_RECORD.title).toBe("Your thesis record is not open yet.");
    expect(html).not.toMatch(/data-slot="step"/);
  });
});

// UX-P-07a feedback (owner, 28 Nov 2026): the steps are numbered, each sentence names its actor, and the list is a
// checklist that ticks itself from the milestone status (no new data).
describe("PROCESS checklist (UX-P-07a feedback)", () => {
  it("names the actor in each sentence", async () => {
    for (const degree of ["masters", "doctoral"] as const) {
      for (const step of processSteps(degree)) {
        for (const a of step.activities) {
          const who = a.who === "You" ? /\bYou\b|\byour\b/ : new RegExp(a.who, "i");
          expect(a.text, `${step.title}: ${a.text}`).toMatch(who);
        }
      }
    }
  });

  it("ticks the activities that the milestone status has passed, and none in a later step", async () => {
    const { activityTicks } = await import("@/app/student/process/steps");
    const steps = processSteps("masters");
    // Proposal at DATE_PROPOSED: up to "You choose a date" (activity 6) is done.
    const p = activityTicks(steps, "proposal", "DATE_PROPOSED");
    expect(p[0]).toEqual([true, true, true, true, true, true, false, false, false, false]);
    expect(p[1]!.every((x) => !x)).toBe(true);
    // Final at CLOSED: Proposal and Pre-Final done, Final done, Clearance not yet.
    const f = activityTicks(steps, "final", "CLOSED");
    expect(f[0]!.every(Boolean) && f[1]!.every(Boolean) && f[2]!.every(Boolean)).toBe(true);
    expect(f[3]!.every((x) => !x)).toBe(true);
    // Cleared: every activity is done.
    expect(activityTicks(steps, "final", "CLEARED").flat().every(Boolean)).toBe(true);
    // A Return goes back to the start of the step.
    expect(activityTicks(steps, "pre_final", "RETURNED")[1]!.every((x) => !x)).toBe(true);
  });

  it("shows a numbered checklist with a done or open mark and the state in words for screen readers", async () => {
    const html = renderToStaticMarkup(
      createElement(ProcessView, { degreeLevel: "masters", position: processPosition("proposal", "DATE_PROPOSED"), status: "DATE_PROPOSED", formHref: (c: string) => `/forms/${c}.doc` }),
    );
    expect(html).toMatch(/data-slot="activity-no"[^>]*>1</);
    expect(html.match(/data-done="true"/g)?.length).toBe(6);
    expect(html).toContain("Done:");
    expect(html).toContain("Not done yet:");
    expect(html).not.toMatch(/type="checkbox"/);
  });
});

// UX-P-07a (owner, 28 Nov 2026: "no manual tick for anyone"): the items that the milestone status cannot show tick
// from the records the Coordinator already makes: the printed-copy receipt, the outside statuses, the clearance items.
describe("PROCESS ticks from existing records (UX-P-07a)", () => {
  it("a record decides its item in the current milestone; without a record the status rule stays", async () => {
    const { activityTicks } = await import("@/app/student/process/steps");
    const steps = processSteps("masters");
    const copies = steps[0]!.activities.findIndex((a) => a.record === "printedCopies");
    expect(copies).toBeGreaterThan(-1);
    // Scheduled, copies received: the copies item ticks before the defense.
    expect(activityTicks(steps, "proposal", "DEFENSE_SCHEDULED", { printedCopies: true })[0]![copies]).toBe(true);
    expect(activityTicks(steps, "proposal", "DEFENSE_SCHEDULED", {})[0]![copies]).toBe(false);
    // Pre-Final IPMO: the record wins over the Gate 1a estimate, both ways.
    const ipmo = steps[1]!.activities.findIndex((a) => a.record === "ipmo");
    expect(activityTicks(steps, "pre_final", "READY", { ipmo: true })[1]![ipmo]).toBe(true);
    expect(activityTicks(steps, "pre_final", "ADVISER_ENDORSED", { ipmo: false })[1]![ipmo]).toBe(false);
  });

  it("clearance items tick one by one from the verified clearance records", async () => {
    const { activityTicks } = await import("@/app/student/process/steps");
    const steps = processSteps("masters");
    const keys = steps[3]!.activities.map((a) => a.record);
    for (const k of ["rpo", "copyright", "finalCopy", "conference", "journal"]) expect(keys).toContain(k);
    const t = activityTicks(steps, "final", "FINAL_APPROVED", { copyright: true, finalCopy: true, conference: false, journal: false })[3]!;
    expect(t[keys.indexOf("copyright")]).toBe(true);
    expect(t[keys.indexOf("finalCopy")]).toBe(true);
    expect(t[keys.indexOf("conference")]).toBe(false);
    // Records of the current milestone never tick a step of a later milestone.
    expect(activityTicks(steps, "proposal", "DRAFT", { ipmo: true, copyright: true })[3]!.every((x) => !x)).toBe(true);
  });
});
