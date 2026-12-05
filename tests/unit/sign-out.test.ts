// The top-bar Sign out loads /login in full, so no state of the old session stays in the browser: before, a form
// message (for example a C9 Users error) came back after sign-out and sign-in, until a reload (NFR-01).
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const signOut = vi.fn(async () => ({}));
vi.mock("@/server/auth/neon-auth", () => ({ getAuth: () => ({ signOut }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/server/auth/admin", () => ({ neonSendSetLink: vi.fn() }));
vi.mock("@/server/auth/session", () => ({ afterSignInPath: vi.fn() }));
vi.mock("@/server/data/db", () => ({ getDb: vi.fn() }));
vi.mock("@/server/data/sign-in-limit", () => ({ clientIp: vi.fn(), withSignInLimit: vi.fn() }));
const { endSession } = await import("@/app/(auth)/login/actions");
const { redirect } = await import("next/navigation");

describe("sign out from the top bar", () => {
  it("ends the session and returns /login, with no client-side redirect", async () => {
    await expect(endSession()).resolves.toBe("/login");
    expect(signOut).toHaveBeenCalledOnce();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("the shell passes endSession, and the menu loads the returned page in full", () => {
    expect(readFileSync("src/app/_components/role-shell.tsx", "utf8")).toContain("signOut: endSession");
    expect(readFileSync("src/components/patterns/top-bar/index.tsx", "utf8")).toMatch(/const next = await actions\.signOut\(\);\s*if \(next\) window\.location\.replace\(next\);/);
  });
});
