// The demo cast, its text and its file kit (AGENTS.md §11, NFR-10, BR-01). Fake data only.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { uploadProblem } from "@/server/files/rules";
import { cast, content, milestonesOf } from "../../support/demo-cast";

const ROOT = "demo/files";
const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
const filesIn = (dir: string) => (readdirSync(dir, { recursive: true }) as string[]).map((f) => f.replaceAll("\\", "/")).filter((f) => statSync(join(dir, f)).isFile());
const people = [cast.coordinator, ...cast.advisers, ...cast.panelMembers, ...cast.students];

// Files of each Student at the start of the demo, and the files for live uploads.
const COUNTS: Record<string, [seeded: number, live: number]> = {
  "juan-dela-cruz": [8, 3],
  "gabriel-evangelista": [17, 1],
  "liza-navarro": [47, 1],
};

describe("demo cast and kit", () => {
  it("uses only reserved email addresses, once each", () => {
    for (const p of people) expect(p.email).toMatch(/^[a-z.]+@demo\.thesisko\.test$/);
    expect(new Set(people.map((p) => p.email)).size).toBe(people.length);
  });

  it("fills every seat with a different person", () => {
    for (const x of cast.students) {
      const doctoral = x.degreeLevel === "doctoral";
      const seats = [x.committee.lead, ...x.committee.members];
      expect(new Set(seats).size).toBe(doctoral ? 3 : 2);
      expect(seats).toHaveLength(doctoral ? 3 : 2);
      if (!x.story.startsWith("m3_")) continue;
      const panel = [x.finalPanel!.chair, x.finalPanel!.lead, ...x.finalPanel!.members];
      expect(new Set(panel).size).toBe(doctoral ? 5 : 4);
      expect(panel).toHaveLength(doctoral ? 5 : 4);
    }
  });

  it("has text for each milestone a Student reaches, on pages that exist", () => {
    for (const x of cast.students) {
      for (const code of milestonesOf(x.story)) {
        const m = content[x.slug]![code]!;
        expect(m.adviserThreads.length, `${x.slug} ${code}`).toBeGreaterThanOrEqual(2);
        for (const t of [...m.adviserThreads, ...(m.panelThreads ?? []), ...(m.revisionItems ?? [])]) {
          expect(t.page).toBeGreaterThanOrEqual(2);
          expect(t.page).toBeLessThanOrEqual(6);
          expect(t.body.length).toBeLessThanOrEqual(300);
        }
      }
    }
  });

  it("has the planned files for each Student", () => {
    for (const x of cast.students) {
      const all = filesIn(join(ROOT, x.slug));
      const live = all.filter((f) => f.startsWith("live/"));
      expect([all.length - live.length, live.length], x.slug).toEqual(COUNTS[x.slug]);
      expect(live.sort()).toEqual(x.liveFiles.map((f) => `live/${f}`).sort());
    }
  });

  it("has small files of an allowed type, and no two are the same", () => {
    const hashes = new Set<string>();
    let total = 0;
    const all = filesIn(ROOT);
    for (const f of all) {
      const bytes = readFileSync(join(ROOT, f));
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const kind = f.startsWith("blank-forms/") ? "form" : f.includes("manuscript-") ? "manuscript" : "scan";
      expect(uploadProblem({ kind, sha256, size: bytes.length, contentType: TYPES[f.split(".").pop()!]! }), f).toBeNull();
      expect(bytes.length, f).toBeLessThanOrEqual(300 * 1024);
      total += bytes.length;
      hashes.add(sha256);
    }
    expect(hashes.size).toBe(all.length);
    expect(total).toBeLessThanOrEqual(20 * 1024 * 1024);
  });
});
