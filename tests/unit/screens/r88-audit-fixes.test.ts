// R8.8 audit fixes (UI_UX_AUDIT.md §5.1, owner 5 Dec 2026): layout rules that only a browser width shows.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = (p: string) => readFileSync(p, "utf8");

describe("R8.8 layout fixes", () => {
  it("UX-043: an A1 advisee row goes side by side only from 1280 px, so the full stepper never overlaps the facts", () => {
    const row = /function AdviseeRow[\s\S]*?<li className="([^"]*)"/.exec(src("src/app/adviser/dashboard/view.tsx"))![1]!;
    expect(row).toContain("xl:flex-row");
    expect(row).not.toMatch(/\blg:flex-row/);
  });

  it("UX-047: the C10 filter row uses 5 columns only from 1280 px, so the Student and Actor filters keep their text", () => {
    const form = /<form method="get"[^>]*className="([^"]*)"/.exec(src("src/app/coordinator/audit/view.tsx"))![1]!;
    expect(form).toContain("xl:grid-cols-[1fr_1fr_11rem_11rem_auto]");
    expect(form).not.toContain("lg:grid-cols-");
  });

  it("UX-048: the PDF frame keeps its fixed height only while the file has not failed", () => {
    expect(src("src/components/patterns/pdf-viewer/index.tsx")).toMatch(/failed \? "h-auto" : "h-\[min\(80vh,1000px\)\]"/);
  });
});
