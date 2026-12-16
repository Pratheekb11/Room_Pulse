// Follow me, made clear (2026-12-15): the presenter didn't know what it did or how to drive it.
// While it's on, a bar says what it does, which question phones are on, and gives Previous / Next / Stop.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { followStart, followStep } from "@/lib/follow";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("moving the room", () => {
  it("steps from the question phones are on, and stops at the ends", () => {
    expect(followStep(0, 4, 1)).toBe(1);
    expect(followStep(3, 4, 1)).toBe(3);
    expect(followStep(0, 4, -1)).toBe(0);
    expect(followStep(2, 4, -1)).toBe(1);
    // nothing led yet: the first question
    expect(followStep(null, 4, 1)).toBe(0);
  });

  it("turning it on from All questions opens question 1; on a question it stays there", () => {
    expect(followStart(null)).toBe(0);
    expect(followStart(2)).toBe(2);
  });
});

describe("the presenter's Follow me bar", () => {
  const bar = read("components/results/FollowBar.tsx");
  const dash = read("components/DashboardApp.tsx");

  it("says what it does and which question every phone is on", () => {
    expect(bar).toContain("Phones follow you");
    expect(bar).toMatch(/Every phone shows the question on this screen/);
    expect(bar).toMatch(/On phones now/);
    expect(bar).toMatch(/role="region"/);
  });

  it("has Previous, Next question and Stop, with the ends switched off", () => {
    expect(bar).toContain("Previous");
    expect(bar).toContain("Next question");
    expect(bar).toContain("Stop");
    expect(bar).toMatch(/disabled=\{index <= 0\}/);
    expect(bar).toMatch(/disabled=\{index >= total - 1\}/);
  });

  it("the results screen shows it while leading and starts on a question", () => {
    expect(dash).toMatch(/<FollowBar/);
    expect(dash).toMatch(/followStart\(focusIndex\)/);
  });

});
