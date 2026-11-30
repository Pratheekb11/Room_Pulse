// Critique 2026-11-30 (second run): the page taught that blue means "start" (the hero's button), then ended on a grey
// link under the dimmest headline on the page, and the free line left "install." alone on a 390px phone.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const end = page.slice(page.lastIndexOf("<section"), page.lastIndexOf("</section>"));

describe("the page ends on the main action, in colour", () => {
  it("the last Create is in the brand blue, the headline above it in a brighter grey", () => {
    expect(end).toMatch(/<Link href="\/admin" className="[^"]*text-primary[^"]*"/);
    expect(end).not.toMatch(/<Link href="\/admin" className="[^"]*text-ink[ "]/);
    expect(end).toMatch(/\$\{H2\}[^`]*text-ink-soft/);
    expect(end).not.toMatch(/\$\{H2\}[^`]*text-muted/);
  });

  it("the free line wraps evenly (no word left alone)", () => {
    expect(end).toMatch(/<p className="[^"]*text-balance[^"]*">\{FREE\}<\/p>/);
  });
});
