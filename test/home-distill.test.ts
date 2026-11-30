// Critique 2026-11-30 (second run): "What you can do" was 1,431px of grey text on a 390px phone (28% of the page), the
// low point after the room screens. Distilled: the question types as a compact icon grid on phones (their line from
// a tablet up, always for screen readers), and the four features that the pictures don't already show, no fold.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FeatureList, homeFeatures } from "@/components/FeatureList";
import { KIND_INFO } from "@/lib/kinds";

const src = readFileSync(new URL("../components/FeatureList.tsx", import.meta.url), "utf8");

describe("what you can do, distilled", () => {
  it("four features (five with AI), none of them repeating the hero or the pictures, and no fold", () => {
    expect(homeFeatures(false).map((f) => f.icon)).toEqual(["clipboard", "palette", "pin", "download"]);
    expect(homeFeatures(true)).toHaveLength(5);
    const titles = homeFeatures(true).map((f) => f.title).join(" ");
    expect(titles).not.toMatch(/No sign-up needed|Live results|kinds of question|team activities/);
    const html = renderToStaticMarkup(createElement(FeatureList, { ai: true }));
    expect(html).not.toContain("more-features");
    expect(html).not.toMatch(/<button/);
  });

  it("open points say what they are", () => {
    const pin = homeFeatures(false).find((f) => f.icon === "pin")!;
    expect(pin.short).toMatch(/follow-up/i);
    expect(pin.short).toMatch(/owner|who/i);
  });

  it("question types: icon and name on phones, their line from a tablet up and always for screen readers", () => {
    const html = renderToStaticMarkup(createElement(FeatureList, { ai: false }));
    for (const k of KIND_INFO) expect(html).toContain(k.label.replace(/&/g, "&amp;"));
    expect(src).toMatch(/sr-only[^"]*sm:not-sr-only/);
    // two columns on a phone, the icon beside the name (one line each), three from a laptop
    expect(src).toMatch(/aria-label="Question types" className="[^"]*grid-cols-2[^"]*lg:grid-cols-3/);
  });

  it("the two lists have headings that read as headings", () => {
    expect(src.match(/<h3 className="font-display/g)).toHaveLength(2);
  });
});
