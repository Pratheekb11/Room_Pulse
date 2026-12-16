// Follow me, made clear (2026-12-15): the presenter didn't know what it did or how to drive it.
// While it's on, a bar says what it does, which question phones are on, and gives Previous / Next / Stop.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canGo, followRange, followStart, followStep } from "@/lib/follow";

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

// Locked (2026-12-16, owner: "users are able to go to next question; they should be locked to the same
// question as the presenter wishes"). While Follow me is on, a phone stays on the presenter's question.
describe("phones locked to the presenter's question", () => {
  // steps' questions: Score items with 3 items (question 0), then a Pick one (1), then a Word cloud (2)
  const gis = [0, 0, 0, 1, 2];

  it("the presenter's question owns a run of steps (every item of a Score items question)", () => {
    expect(followRange(gis, 0)).toEqual({ first: 0, last: 2 });
    expect(followRange(gis, 1)).toEqual({ first: 3, last: 3 });
    expect(followRange(gis, 9)).toBeNull();
  });

  it("a phone can move only inside that run; anything else stays put", () => {
    const r = followRange(gis, 0);
    expect(canGo(1, r)).toBe(true);
    expect(canGo(3, r)).toBe(false);
    expect(canGo(3, null)).toBe(true); // not following: free to move
  });

  const vote = read("components/VoteApp.tsx");
  it("the phone hides the question list and Back / Next to other questions, and says why", () => {
    expect(vote).toMatch(/followRange\(/);
    expect(vote).toMatch(/canGo\(/);
    expect(vote).toContain("The presenter will move everyone to the next question.");
    // only the presenter's question in the picker (one chip = no picker)
    expect(vote).toMatch(/pinned \? chips\.filter/);
    expect(vote).toMatch(/!pinned && \(\s*<button[^>]*onClick=\{\(\) => setReviewing\(false\)\}/);
  });

  it("the presenter's jump and a quiz start still move a locked phone", () => {
    expect(vote).toMatch(/moveTo\(i\);\s*\};\s*\}\);/); // Follow me's jump
    expect(vote).toMatch(/setReviewing\(true\);\s*moveTo\(i\);\s*\}, \[liveQuiz/);
  });

  it("the big screen says phones stay on the question", () => {
    expect(read("components/results/FollowBar.tsx")).toMatch(/Phones stay on this question until you move on/);
  });
});
