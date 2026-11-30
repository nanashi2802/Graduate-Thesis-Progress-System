// UX-P-07a feedback (owner, 28 Nov 2026): the loading blocks must be easy to see and to understand.
// One block color token (`--skeleton`) for light and dark (the old `--muted` was darker than the page in dark),
// a stronger pulse, and a visible caption with a spinner on each page preset.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LoadingBlocks, PageLoadingBlocks } from "@/components/patterns/loading";

const tokens = readFileSync("src/styles/tokens.css", "utf8");
const hex = (block: string, name: string) => block.match(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`))?.[1];
const lum = (h: string) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

describe("visible loading blocks (UX-P-07a feedback)", () => {
  it("defines --skeleton in light and dark, and it stands out from the page and the card in both", () => {
    const dark = tokens.slice(tokens.indexOf(".dark {"));
    const light = tokens.slice(0, tokens.indexOf(".dark {"));
    const ref = light.match(/--skeleton:\s*var\((--color-neutral-\d+)\)/)?.[1];
    const lightSk = ref ? hex(tokens, ref) : hex(light, "--skeleton");
    const darkSk = hex(dark, "--skeleton");
    expect(lightSk).toBeTruthy();
    expect(darkSk).toBeTruthy();
    expect(ratio(lightSk!, "#FFFFFF")).toBeGreaterThan(1.2);
    expect(ratio(darkSk!, hex(dark, "--background")!)).toBeGreaterThan(1.4);
    expect(ratio(darkSk!, hex(dark, "--card")!)).toBeGreaterThan(1.2);
  });

  it("blocks use the skeleton color, not muted", () => {
    const html = renderToStaticMarkup(createElement(LoadingBlocks, { shape: "rows", rows: 2 }));
    expect(html).toMatch(/data-block[^>]*class="[^"]*bg-skeleton/);
    expect(html).not.toMatch(/data-block[^>]*class="[^"]*bg-muted/);
  });

  it("a page preset shows its caption with a spinner, as text people can see", () => {
    const html = renderToStaticMarkup(createElement(PageLoadingBlocks, { kind: "documents", label: "Loading the documents" }));
    expect(html).toMatch(/data-slot="loading-caption"[^>]*>[^]*<svg[^]*Loading the documents/);
    expect(html).not.toMatch(/class="sr-only">Loading the documents/);
  });
});
