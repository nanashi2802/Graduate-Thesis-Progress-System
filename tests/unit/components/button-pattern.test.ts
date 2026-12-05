// R8.2 (R8-a A, DESIGN.md §7.1): pages take the button from the pattern. The contract and the look stay those of ui/button.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as pattern from "@/components/patterns/button";
import * as ui from "@/components/ui/button";

describe("button pattern (R8.2)", () => {
  it("exports the same Button and buttonVariants as ui/button, so no class changes", () => {
    expect(pattern.Button).toBe(ui.Button);
    expect(pattern.buttonVariants).toBe(ui.buttonVariants);
  });

  it("names its source on the first line (DESIGN.md §7.2)", () => {
    const src = readFileSync("src/components/patterns/button/index.tsx", "utf8");
    expect(src.split("\n")[0]).toMatch(/^\/\/ Source: /);
  });
});
