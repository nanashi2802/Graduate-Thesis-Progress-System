// R8.1 (DESIGN.md §7.1): a page or a view composes patterns only. This guards the lint rule itself.
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint();
const refused = async (filePath: string, code: string) => {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).filter((m) => m.message.includes("Pages use patterns only")).length;
};

const LIBS = ['@/components/ui/button', "lucide-react", "motion/react", "@base-ui/react/popover"];

describe("layer rule (R8.1)", () => {
  it.each(LIBS)("refuses %s in a page and in a view", async (lib) => {
    const code = `import * as x from "${lib}";\nexport const y = x;\n`;
    expect(await refused("src/app/student/dashboard/page.tsx", code)).toBe(1);
    expect(await refused("src/app/student/dashboard/view.tsx", code)).toBe(1);
    expect(await refused("src/app/page.tsx", code)).toBe(1);
  });

  it("refuses a type-only import too", async () => {
    expect(await refused("src/app/page.tsx", 'import type { LucideIcon } from "lucide-react";\nexport type T = LucideIcon;\n')).toBe(1);
  });

  it("allows patterns, and leaves /lab and other files alone", async () => {
    expect(await refused("src/app/page.tsx", 'import { Button } from "@/components/patterns/button";\nexport const y = Button;\n')).toBe(0);
    const lib = 'import { Button } from "@/components/ui/button";\nexport const y = Button;\n';
    expect(await refused("src/app/lab/patterns/button/page.tsx", lib)).toBe(0);
    expect(await refused("src/app/_components/landing/mockups.tsx", lib)).toBe(0);
  });
}, 60_000);
