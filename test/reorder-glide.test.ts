// Motion for live results (2026-11-30): lists that re-sort as votes arrive (Ranking, the Summary table, Put in order,
// Audience Q&A on the big screen and on phones, the quiz leaderboard) made a row jump to its new place, so the room
// couldn't see what moved. Now rows slide there (transform only, so it stays smooth), a new row rises in, and
// nothing moves just because the screen was resized or Fit to screen changed the layout.
// Dialogs and sheets rose in only on the site's own (Quiet) pages; on phones and the results screens they popped up.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EASE_MOVE, EASE_OUT_SOFT, GLIDE_MS, planGlides } from "@/lib/glide";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const css = read("app/globals.css");
const at = (pairs: [string, number][]) => new Map(pairs.map(([k, y]) => [k, { x: 0, y }]));

describe("planGlides: which rows slide, and how far", () => {
  it("first drawing: nothing moves", () => {
    expect(planGlides(new Map(), at([["a", 0], ["b", 50]]))).toEqual({ moves: [], enters: [] });
  });

  it("same order: nothing moves, even if the layout shifted (resize, Fit to screen, a longer name)", () => {
    expect(planGlides(at([["a", 0], ["b", 50]]), at([["a", 10], ["b", 90]]))).toEqual({ moves: [], enters: [] });
  });

  it("two rows swap: each slides from where it was", () => {
    const plan = planGlides(at([["a", 0], ["b", 50], ["c", 100]]), at([["b", 0], ["a", 50], ["c", 100]]));
    expect(plan.moves).toEqual([
      { key: "b", dx: 0, dy: 50 },
      { key: "a", dx: 0, dy: -50 },
    ]);
    expect(plan.enters).toEqual([]);
  });

  it("a new row rises in; the rows it pushed down slide", () => {
    const plan = planGlides(at([["a", 0], ["b", 50]]), at([["new", 0], ["a", 50], ["b", 100]]));
    expect(plan.enters).toEqual(["new"]);
    expect(plan.moves).toEqual([
      { key: "a", dx: 0, dy: -50 },
      { key: "b", dx: 0, dy: -50 },
    ]);
  });

  it("a row taken away: the rest close the gap by sliding", () => {
    const plan = planGlides(at([["a", 0], ["b", 50], ["c", 100]]), at([["a", 0], ["c", 50]]));
    expect(plan.moves).toEqual([{ key: "c", dx: 0, dy: 50 }]);
  });

  it("under Fit to screen (scaled), distances are in the row's own pixels", () => {
    const plan = planGlides(at([["a", 0], ["b", 25]]), at([["b", 0], ["a", 25]]), 0.5);
    expect(plan.moves).toEqual([
      { key: "b", dx: 0, dy: 50 },
      { key: "a", dx: 0, dy: -50 },
    ]);
  });

  it("two columns (compact Ranking): a row that moves to the other column slides sideways too", () => {
    const prev = new Map([["a", { x: 0, y: 0 }], ["b", { x: 0, y: 40 }], ["c", { x: 300, y: 0 }]]);
    const next = new Map([["a", { x: 0, y: 0 }], ["c", { x: 0, y: 40 }], ["b", { x: 300, y: 0 }]]);
    expect(planGlides(prev, next).moves).toEqual([
      { key: "c", dx: 300, dy: -40 },
      { key: "b", dx: -300, dy: 40 },
    ]);
  });

  it("ignores sub-pixel wobble", () => {
    expect(planGlides(at([["a", 0], ["b", 50]]), at([["b", 0.4], ["a", 50.3]])).moves.filter((m) => Math.abs(m.dy) < 1 && Math.abs(m.dx) < 1)).toEqual([]);
  });
});

describe("the glide", () => {
  it("moves on screen with the strong ease-in-out the walkthrough uses, under 300ms", () => {
    expect(css).toContain(`--ease-move: ${EASE_MOVE};`);
    expect(css).toContain(`--ease-out-soft: ${EASE_OUT_SOFT};`);
    expect(GLIDE_MS).toBeLessThanOrEqual(300);
  });

  it("animates only transform and opacity, and never with reduced motion", () => {
    const hook = read("components/useReorderGlide.ts");
    expect(hook).toMatch(/prefers-reduced-motion: reduce/);
    const frames = [...hook.matchAll(/\{\s*(transform|opacity)[^}]*\}/g)].map((m) => m[0]);
    expect(frames.length).toBeGreaterThan(0);
    for (const f of hook.match(/\.animate\(\s*\[[\s\S]*?\]/g) ?? []) expect(f).not.toMatch(/\b(top|left|height|width|margin)\s*:/);
  });

  it.each([
    ["components/OverallBars.tsx", "Ranking"],
    ["components/ExecSummary.tsx", "Summary table"],
    ["components/results/RankResults.tsx", "Put in order"],
    ["components/results/QaResults.tsx", "Q&A on the big screen"],
    ["components/vote/QaCard.tsx", "Q&A on phones"],
    ["components/results/QuizResults.tsx", "quiz leaderboard"],
  ])("%s (%s): rows glide to their new place", (file) => {
    const src = read(file);
    expect(src).toMatch(/useReorderGlide/);
    expect(src).toMatch(/data-glide=\{/);
  });

  it("the leaderboard glides each player by their own id, not their place", () => {
    expect(read("components/results/QuizResults.tsx")).toMatch(/data-glide=\{p\.id \?\? /);
  });
});

describe("dialogs and sheets rise in on every screen, not only the site's own", () => {
  it("phones and results screens too", () => {
    expect(css).toMatch(/(^|\n)\[aria-modal="true"\],\s*\[role="alertdialog"\]\s*\{[^}]*animation: dialog-in/);
    expect(css).toMatch(/(^|\n)\.fixed\.inset-0\[class\*="bg-ink\/"\]:has\(> \[aria-modal="true"\]\)/);
  });
});

describe("no transition-all", () => {
  it("the phone's step dots name what they animate", () => {
    expect(read("components/VoterChrome.tsx")).not.toMatch(/\btransition-all\b/);
  });
});
