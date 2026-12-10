// Issue #139 (FR-DOC-01, NFR-01): GET /forms/TDW-07 gives the newest upload, or the original .doc, after sign-in.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccessDeniedError } from "@/server/data/access";

let link: string | null;
let signedIn: boolean;
let asked: string[];
vi.mock("@/app/_lib/run", () => ({
  context: async () => {
    if (!signedIn) throw new AccessDeniedError("sign in first");
    return {};
  },
}));
vi.mock("@/server/files/storage", () => ({ createReadLink: async () => "unused" }));
vi.mock("@/server/data/blank-forms", () => ({ blankFormLink: async (_ctx: unknown, code: string) => (asked.push(code), link) }));
const { GET } = await import("@/app/forms/[code]/route");

const get = (code: string) => GET(new Request(`http://app.test/forms/${code}`), { params: Promise.resolve({ code }) });

beforeEach(() => {
  link = null;
  signedIn = true;
  asked = [];
});

describe("GET /forms/[code] (issue #139)", () => {
  it("gives 404 for a code with no blank form, and asks no data", async () => {
    for (const code of ["TDW-14", "OR", "x", "TDW 07", "TDW%2007", "TDW_07"]) expect((await get(code)).status).toBe(404);
    expect(asked).toEqual([]);
  });

  it("sends a signed-out user to the login page", async () => {
    signedIn = false;
    const res = await get("TDW-07");
    expect(res.headers.get("location")).toBe("http://app.test/login");
  });

  it("redirects to the original .doc when there is no upload", async () => {
    const res = await get("TDW-07");
    expect(asked).toEqual(["TDW_07"]);
    expect(res.headers.get("location")).toBe("http://app.test/forms/TDW-07.doc");
  });

  it("redirects to the read link of the newest upload", async () => {
    link = "https://store.test/form/k1.docx?sig=1";
    expect((await get("TDW-07")).headers.get("location")).toBe(link);
  });
});
