// Polish pass on the phone answering path (2026-11-30), every question type swept at 320, 390 and 768px.
// What it found: the "Level complete!" toast sat over Back / Next (and over the answer options on a 320px phone);
// a number out of range said so under the Send button, far from the box; "Tap your number 2" in Put in order;
// "12 average h" on phones' results; an empty Score items badge ("–" in a ring) that looked like a collapse button,
// and "See details" where every other card says "See results"; the open point's Send button was grey (ink at half
// strength) where every other Send is the main colour; one sheet's Close was a pill, the other an ordinary button.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NumberCard } from "@/components/vote/NumberCard";
import { ordinal } from "@/lib/answers";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("phone answering path", () => {
  it("'Level complete!' shows at the top, clear of the answer options and Back / Next", () => {
    const app = read("components/VoteApp.tsx");
    const toast = app.slice(app.indexOf("{game && levelUp && ("), app.indexOf("Level complete!</p>"));
    expect(toast).toMatch(/pointer-events-none fixed inset-x-0 top-/);
    expect(toast).not.toMatch(/bottom-6/);
  });

  it("a number out of range says so right under the box, and the box points to the message", () => {
    const out = renderToStaticMarkup(
      createElement(NumberCard, { question: "Hours?", color: "#ccc", min: 0, max: 40, unit: "h", value: 99, status: undefined, disabled: false, onSend: () => {} }),
    );
    expect(out).toMatch(/aria-describedby="number-error"/);
    expect(out).toMatch(/id="number-error"[^>]*>Pick a number from 0 to 40 h\./);
    // under the box: before the slider and the Send button
    expect(out.indexOf('id="number-error"')).toBeLessThan(out.indexOf('type="range"'));
    expect(out.match(/Pick a number from/g)).toHaveLength(1);
  });

  it("one ordinal for the whole app (Put in order, its results, the quiz rank)", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "101st", "111th"]);
    for (const f of ["components/vote/QuizCard.tsx", "components/results/RankResults.tsx", "components/vote/RankCard.tsx"]) expect(read(f), f).not.toMatch(/(function|const) ordinal/);
  });

  it("Put in order asks for the 2nd choice, not 'number 2'", () => {
    const card = read("components/vote/RankCard.tsx");
    expect(card).not.toMatch(/Tap your number/);
    expect(card).toMatch(/`Tap your \$\{ordinal\(placed\.length \+ 1\)\} choice`/);
  });
});

describe("results on phones (All questions cards)", () => {
  const overview = read("components/FocusOverview.tsx");

  it("a number reads '12 h average', not '12 average h'", () => {
    expect(overview).toMatch(/`\$\{g\.unit \? `\$\{g\.unit\} ` : ""\}average`/);
  });

  it("Score items shows its average badge only once there's a score, and says 'See results' like the rest", () => {
    expect(overview).toMatch(/\{badge && \(\s*<span/);
    expect(overview).not.toMatch(/See details/);
  });
});

describe("sheets on the phone", () => {
  it("sending an open point uses the main colour, like every other Send", () => {
    const sheet = read("components/vote/RaisePoint.tsx");
    const send = sheet.slice(sheet.lastIndexOf("<button", sheet.indexOf("Send to the presenter")), sheet.indexOf("Send to the presenter"));
    expect(send).toMatch(/bg-primary/);
    expect(send).not.toMatch(/bg-ink|disabled:opacity-50/);
  });

  it("Close is an ordinary 8px button in both sheets", () => {
    for (const f of ["components/ListSheet.tsx", "components/vote/RaisePoint.tsx"]) {
      const close = read(f).match(/<button[^>]*className="([^"]*)"[^>]*>\s*Close\s*<\/button>/)?.[1] ?? "";
      expect(close, f).toMatch(/rounded-lg/);
      expect(close, f).not.toMatch(/rounded-full/);
    }
  });
});
