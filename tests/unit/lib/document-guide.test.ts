// The info popover text on S3 (FR-DOC-01): every form of the default templates and every advising copy has a guide.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { documentGuide } from "@/lib/document-guide";

const seeded = [...readFileSync("db/migrations/0003_default_templates.sql", "utf8").matchAll(/\('(?:proposal|pre_final|final)', '([A-Z_0-9]+)'/g)].map((m) => m[1]!);

describe("document guide", () => {
  it("covers every form code of the default templates and the advising copies", () => {
    expect(seeded.length).toBeGreaterThan(10);
    for (const code of new Set([...seeded, "TDW_01", "TDW_02", "TDW_04"])) {
      const g = documentGuide(code);
      expect(g, code).not.toBeNull();
      expect(g!.what.length, code).toBeGreaterThan(10);
      expect(g!.steps.length, code).toBeGreaterThan(0);
    }
  });

  it("matches the uploader of the template (Unified Thesis Process form table)", () => {
    expect(documentGuide("TDW_03")!.uploads).toBe("Your Adviser");
    for (const c of ["TDW_05", "TDW_06", "TDW_08", "TDW_10", "TDW_11", "TDW_13"]) expect(documentGuide(c)!.uploads, c).toBe("The Coordinator");
    for (const c of ["TDW_07", "TDW_09", "TDW_12", "OR"]) expect(documentGuide(c)!.uploads, c).toBe("You");
  });

  it("tells the Student that an endorsement scan locks and goes with the Official Receipt (FR-DOC-03, BR-19)", () => {
    const g = documentGuide("TDW_07")!;
    expect(g.steps.join(" ")).toContain("Official Receipt");
    expect(g.note).toContain("you need a Return from the Coordinator");
  });

  it("accepts the spaced code and gives null for a code with no guide", () => {
    expect(documentGuide("TDW 07")).toBe(documentGuide("TDW_07"));
    expect(documentGuide("CONFERENCE_CERT")).toBeNull();
  });
});
