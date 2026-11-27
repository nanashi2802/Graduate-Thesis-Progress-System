// Task R7a.8 (GitHub issue #85, UX-D-15, NFR-01): the shell shows at once and streams its data parts.
// `RoleGate` has a shell-shaped fallback, not null. The access checks do not change.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ usePathname: () => "/student/dashboard", useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
const { RoleShellFallback, ShellTopBarFallback } = await import("@/app/_components/shell-fallback");

const src = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

describe("shell streaming (R7a.8, issue #85)", () => {
  it("the fallback is the real shell: skip link, brand, role label, sidebar items and a busy content region", () => {
    const out = renderToStaticMarkup(createElement(RoleShellFallback, { role: "student" }));
    expect(out).toContain("Skip to content");
    expect(out).toContain("Student");
    expect(out).toContain("Dashboard");
    expect(out).toContain("Thesis process");
    expect(out).toMatch(/aria-busy="true"/);
    // No lock state before the facts arrive, so no item flips from locked to open (found in the e2e run).
    expect(out).not.toMatch(/aria-disabled="true"|data-locked/);
  });

  it("the top-bar fallback keeps the size of the controls and gives no unread count", () => {
    const out = renderToStaticMarkup(createElement(ShellTopBarFallback));
    expect(out).toMatch(/aria-busy="true"/);
    expect(out).not.toMatch(/unread|\b\d+ new\b/i);
  });

  it("RoleGate has a non-null fallback, and RoleShell puts the top bar and the sidebar facts in their own Suspense", () => {
    const gate = src("src/app/_components/role-gate.tsx");
    expect(gate).not.toContain("fallback={null}");
    expect(gate).toMatch(/fallback=\{<RoleShellFallback role=\{role\} \/>\}/);
    const shell = src("src/app/_components/role-shell.tsx");
    expect(shell.match(/<Suspense fallback=/g)?.length).toBeGreaterThanOrEqual(2);
    // The shell itself awaits nothing but the session before it renders (the session read is cached per request).
    const body = shell.slice(shell.indexOf("export async function RoleShell"));
    expect(body.match(/await /g)).toHaveLength(1);
  });
});
