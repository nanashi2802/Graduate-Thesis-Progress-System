// Task R7d.9 (design/screens/C9.md, FR-ACC-05, FR-ACC-06, BR-03, BR-18, UX-033): the user accounts screen.
// First day: the approved text, and "Add faculty" is the one maroon action. Rule: the role field says one role per
// account, in the side sheet only (BR-03).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
const { C9_TEXT, UsersView, RoleField, editLimits, resetReason } = await import("@/app/coordinator/users/view");
type Props = Parameters<typeof UsersView>[0];
type User = Props["users"][number];

const ok = async () => ({});
const user = (over: Partial<User> = {}): User => ({ id: "u1", fullName: "Dr. Rosa Villanueva (fake)", email: "rosa@example.test", role: "adviser", isActive: true, hasSignIn: true, ...over });
const ME = user({ id: "me", fullName: "Coordinator (fake)", email: "coord@example.test", role: "coordinator" });
const html = (p: Partial<Props>) =>
  renderToStaticMarkup(createElement(UsersView, { users: [ME], selfId: "me", filter: "all", base: "/coordinator/users", onAdd: ok, onUpdate: ok, onSetActive: ok, onResetPassword: ok, ...p }));
const maroon = (out: string) => out.match(/<(a|button)[^>]*class="[^"]*\bbg-primary\b[^"]*"[^>]*>[\s\S]*?<\/(a|button)>/g) ?? [];

describe("C9 view (R7d.9)", () => {
  it("first day: the approved empty text, and Add faculty is the one maroon action", () => {
    const out = html({});
    expect(`${C9_TEXT.none.title} ${C9_TEXT.none.body}`).toBe("No faculty yet. Add Advisers and Panel Members before you create Student accounts.");
    expect(out).toContain(C9_TEXT.none.title);
    const m = maroon(out);
    expect(m).toHaveLength(1);
    expect(m[0]).toContain("Add faculty");
  });

  it("the one-role rule shows in the side sheet's role field only, not on the page (BR-03)", () => {
    expect(html({ users: [ME, user()] })).not.toContain(C9_TEXT.oneRole);
    const field = renderToStaticMarkup(createElement(RoleField, { id: "r", roles: ["adviser", "panel_member"], defaultValue: "adviser" }));
    expect(field).toContain(C9_TEXT.oneRole);
    expect(field).toMatch(/<select[^>]*aria-describedby="r-hint"/);
    expect(field).toContain(">Adviser<");
    expect(field).toContain(">Panel Member<");
    expect(field).not.toContain(">Student<");
  });

  it("lists name, role, email and status with Edit, and Add faculty stays the one maroon action", () => {
    const out = html({ users: [ME, user(), user({ id: "u2", fullName: "Engr. Paolo Cruz (fake)", role: "panel_member", isActive: false })] });
    for (const h of ["Name", "Role", "Email address", "Status"]) expect(out).toMatch(new RegExp(`<th scope="col"[^>]*>[\\s\\S]*?${h}`));
    expect(out).toContain("Panel Member");
    expect(out).toContain("Deactivated");
    expect(out.match(/<button[^>]*>Edit<\/button>/g)?.length).toBe(3);
    const m = maroon(out);
    expect(m).toHaveLength(1);
    expect(m[0]).toContain("Add faculty");
  });

  // FR-PRV-04, BR-18: C9 marks a blocked or deleted account, and Edit names why it is closed. Only C11 changes it.
  it("a blocked or deleted account shows its privacy state, not Active, and Edit shows the reason", () => {
    const out = html({ users: [ME, user({ privacy: "blocked" }), user({ id: "u2", fullName: "Engr. Paolo Cruz (fake)", privacy: "deleted", isActive: false })] });
    expect(out).toContain(">Blocked<");
    expect(out).toContain(">Deleted<");
    expect(out).not.toContain(">Deactivated<");
    expect(out.match(/>Active</g)?.length).toBe(1); // only the Coordinator's own row
    expect(out).toContain(C9_TEXT.privacy.blocked);
    expect(out).toContain(C9_TEXT.privacy.deleted);
  });

  it("the role chips filter the list", () => {
    const users = [ME, user(), user({ id: "u2", fullName: "Engr. Paolo Cruz (fake)", role: "panel_member" })];
    const out = html({ users, filter: "panel_member" });
    expect(out).toContain("Engr. Paolo Cruz (fake)");
    expect(out).not.toContain("Dr. Rosa Villanueva (fake)");
    expect(out).toMatch(/aria-current="page"[^>]*>Panel Members/);
  });

  // BR-18: the data layer refuses these (users.ts); the sheet shows the same reason before the click.
  it("your own account: the role and Deactivate are blocked with the reason; a Student keeps the Student role", () => {
    expect(editLimits(ME, "me")).toEqual({ roles: ["coordinator"], roleReason: C9_TEXT.ownRole, activeReason: C9_TEXT.ownDeactivate });
    expect(editLimits(user(), "me")).toEqual({ roles: ["adviser", "panel_member", "coordinator"], roleReason: null, activeReason: null });
    expect(editLimits(user({ role: "student" }), "me")).toMatchObject({ roles: ["student"], roleReason: C9_TEXT.studentRole });
  });
});

describe("C9 reset password (D-32, BR-18)", () => {
  it("blocks the reset with its reason for your own account and for an account with no sign-in", () => {
    expect(resetReason(ME, "me")).toMatch(/Account settings/);
    expect(resetReason(user({ hasSignIn: false }), "me")).toMatch(/no sign-in/);
    expect(resetReason(user(), "me", "Only the first Coordinator can do this.")).toBe("Only the first Coordinator can do this.");
    expect(resetReason(user(), "me")).toBeNull();
  });
});
