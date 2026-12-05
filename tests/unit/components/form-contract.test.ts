// Task R3.10 (UX-010 to UX-013, R3-h A, DESIGN.md §8.4, §8.9, §10 Forms): the one form-feedback contract on the
// live forms, and the confirm dialog on the permanent actions. The server actions do not change.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const actionForm = read("src/app/_components/action-form.tsx");

describe("shared form classes (R3.10)", () => {
  // R8.5: the old names (Field, inputClass, areaClass) are gone. Callers use form-field directly (44 px on tablet).
  it("action-form keeps no old field part or class names; the revision forms use the form-field control classes", () => {
    expect(actionForm).not.toMatch(/export (function Field|const inputClass|const areaClass)/);
    const revision = read("src/app/_components/revision-panel.tsx");
    expect(revision).toMatch(/<select name="commitId" className=\{control\.input\}/);
    expect(revision).toMatch(/<textarea name="items" required className=\{control\.textarea\} \/>/);
  });
});

describe("shared ActionForm (R3.10)", () => {
  it("uses PendingButton and FormFeedback, and no ad-hoc error line", () => {
    expect(actionForm).toMatch(/<PendingButton pending=\{pending\}/);
    expect(actionForm).toMatch(/<FormFeedback state=\{state\} id=\{formId\} lines=\{feedbackLines\} \/>/);
    expect(actionForm).not.toContain("text-destructive");
  });

  it("keeps the toast for small actions only and refreshes after success", () => {
    expect(actionForm).toMatch(/if \(successToast\) toast\.show\(\{ label: successToast, tone: "done" \}\)/);
    expect(actionForm).toMatch(/router\.refresh\(\)/);
  });

  it("a confirm prop holds the FormData and sends it from the dialog", () => {
    expect(actionForm).toMatch(/if \(confirm\) \{\s*setHeld\(data\);\s*return;/);
    expect(actionForm).toMatch(/const res = await action\(held\);/);
  });
});

describe("no live form keeps an ad-hoc error line (UX-011)", () => {
  const views = ["documents", "schedule", "committees", "clearance", "templates", "defense/[defenseId]"];
  it.each(views)("%s", (page) => {
    const src = read(`src/app/coordinator/${page}/view.tsx`);
    expect(src).not.toContain("text-destructive");
    expect(src).toMatch(/<(FormFeedback|ConfirmDialog)\b/);
  });
});

describe("permanent actions ask once more (R3-h A, UX-010, BR-19)", () => {
  it("Endorse (Gate 1a, Gate 1b) and Gate 2 open a ConfirmDialog before the server action", () => {
    const src = read("src/app/_components/workspace-controls.tsx");
    const endorse = src.slice(src.indexOf("export function EndorseButton"), src.indexOf("export function ReturnForm"));
    expect(endorse).toMatch(/onClick=\{\(\) => blockedReason === undefined && setOpen\(true\)\}/);
    expect(endorse).toMatch(/<ConfirmDialog/);
    expect(endorse).toMatch(/await e\.act\(milestoneId\)/);
    expect(endorse).not.toMatch(/onClick=\{[^}]*run\(/);
    expect(src).toMatch(/gate1a: \{[^}]*copy: "endorse1a", act: endorseGate1a/);
    expect(src).toMatch(/gate1b: \{[^}]*copy: "endorse1b", act: endorseCommit/);
    expect(src).toMatch(/gate2: \{[^}]*copy: "gate2", act: approveFinalAction/);
  });

  it("Record verdict asks once more: A5 and P4 use the verdict pattern, which opens the ConfirmDialog with the verdict copy (R6.9)", () => {
    // R7c.6 (R7c-e A): P4 binds the action in its page and hands it to the VerdictPanel in its view.
    const page = read("src/app/panel/defense/[defenseId]/page.tsx");
    expect(page).toMatch(/onRecord=\{recordVerdictAction\.bind\(null, milestone\.id\)\}/);
    const view = read("src/app/panel/defense/[defenseId]/view.tsx");
    expect(view).toMatch(/<VerdictPanel[\s\S]{0,400}record=\{onRecord\}/);
    const verdict = read("src/components/patterns/verdict/index.tsx");
    expect(verdict).toMatch(/confirmCopy\(\{ kind: "verdict"/);
    expect(verdict).toMatch(/<ConfirmDialog[\s\S]{0,200}onConfirm=/);
    // The action runs only from the dialog: the Record verdict button only opens it.
    expect(verdict).toMatch(/setOpen\(true\)/);
    expect(verdict).not.toMatch(/onClick=\{[^}]*onRecord/);
  });

  it("Verify on C4 only opens the dialog; the dialog sends to=verified (R7d.21)", () => {
    const src = read("src/app/coordinator/documents/view.tsx");
    expect(src).toMatch(/onPrimary=\{\(\) => setVerifying\(shown\)\}/);
    expect(src).toMatch(/<ConfirmDialog[\s\S]*onConfirm=\{async \(\) => \{[\s\S]{0,120}reviewForm\(scan\.id, "verified"\)/);
    expect(src.match(/reviewForm\([^)]*"verified"\)/g)).toHaveLength(1);
  });

  it("a sheet match and a clearance item on C6 and C7 only open the dialog", () => {
    for (const page of ["defense/[defenseId]", "clearance"]) {
      const src = read(`src/app/coordinator/${page}/view.tsx`);
      expect(src).toMatch(/onPrimary=\{\(\) => setVerifying\(shown\)\}/);
      expect(src).toMatch(/<ConfirmDialog\s+open=\{verifying !== null\}/);
    }
  });

  it("Close stage and the Certification never open the dialog while blocked (BR-18)", () => {
    const src = read("src/app/coordinator/defense/[defenseId]/view.tsx");
    const permanent = src.slice(src.indexOf("function Permanent"), src.indexOf("function Permanent") + 1200);
    expect(permanent).toMatch(/\{blocked \? \(\s*<BlockedAction reason=\{blocked\}/);
    expect(permanent).toMatch(/onClick=\{\(\) => setOpen\(true\)\}/);
    expect(permanent).toMatch(/onConfirm=\{async \(\) => \{\s*const res = await run\(\);/);
    expect(src).toMatch(/<Permanent label="Close stage"/);
    expect(src).toMatch(/<Permanent label="Record the Certification"/);
  });
});

// Task R5.9 (UX-011, UX-D-16, UX-P-05): the PR workspace forms on the form-feedback contract. Each keeps its server
// action, its result shape and router.refresh(). Return is the ReturnComposer pattern (R5-c A).
describe("PR workspace forms (R5.9)", () => {
  const src = read("src/app/_components/workspace-controls.tsx");
  const part = (from: string, to?: string) => src.slice(src.indexOf(from), to ? src.indexOf(to) : undefined);

  it("has no old useRun error line and no ad-hoc error text", () => {
    expect(src).not.toMatch(/function useRun/);
    expect(src).not.toContain("text-destructive");
    expect(src).toMatch(/FormFeedback/);
  });

  it.each([
    ["ReadyButton", "export function ReadyButton", "const ENDORSE", /markReady\(milestoneId, commitId, moveToReady\)/],
    ["NewThreadForm", "export function NewThreadForm", "export function ReplyForm", /postThreadAction\(commitId, body\.trim\(\), pageNo\)/],
    ["ReplyForm", "export function ReplyForm", "export function ResolveButton", /replyAction\(threadId, body\.trim\(\)\)/],
    ["ResolveButton", "export function ResolveButton", undefined, /resolveAction\(threadId\)/],
  ] as const)("%s keeps its server action and uses PendingButton and FormFeedback", (_name, from, to, action) => {
    const body = part(from, to);
    expect(body).toMatch(action);
    expect(body).toMatch(/<PendingButton/);
    expect(body).toMatch(/<FormFeedback/);
  });

  it("every form refreshes the page after a saved action", () => {
    expect(part("function useAction", "export function ReadyButton")).toMatch(/router\.refresh\(\)/);
  });

  it("Return is the ReturnComposer pattern and still calls returnToStudent", () => {
    const body = part("export function ReturnForm", "export function NewThreadForm");
    expect(body).toMatch(/<ReturnComposer/);
    expect(body).toMatch(/returnToStudent\(milestoneId, reason\)/);
    expect(body).toMatch(/variant="return"/);
  });

  it("the gate dialog can name the Student (R3.10 gap, UX-P-05 identity data)", () => {
    expect(part("export function EndorseButton", "export function ReturnForm")).toMatch(/student/);
  });
});

describe("PDF pane: the next step after a failed retry (UX-P-05: yes)", () => {
  it("passes the role's next step and the retry flag to the viewer", () => {
    const pane = read("src/app/_components/pdf-pane.tsx");
    expect(pane).toMatch(/nextStep=\{pdfNextStep\(role\)\}/);
    expect(pane).toMatch(/retried=\{attempt > 0\}/);
  });
});
