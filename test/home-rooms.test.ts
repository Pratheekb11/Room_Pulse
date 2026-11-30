// Home page after the 2026-11-30 critique (PRODUCT.md: an all-round tool for every kind of room, simpler and free to
// start; team activities are a bonus; events of 100+ are a main use). What it fixed:
// - truth: "Up to 10" questions (the limit is 30); the picture's code k7m2qp was also the join box's example and
//   typing it failed; the join error showed below the fold on a phone; three names for one button;
// - phone voters: the join box sat below the first screen;
// - positioning: team activities owned the page below the fold, events weren't mentioned, the question types hid in a fold;
// - colour: the main button was grey next to the colourful room.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CODE_ALPHABET } from "@/lib/code";
import { KIND_INFO } from "@/lib/kinds";
import { FeatureList } from "@/components/FeatureList";
import { ROOMS, RoomScreen } from "@/components/home/RoomScreen";
import { SCENES } from "@/components/home/LiveRoom";
import { isSampleCode } from "@/components/JoinForm";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = read("app/page.tsx");
const join = read("components/JoinForm.tsx");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/'/g, "&#x27;");

describe("the page tells the truth", () => {
  it("no question limit that isn't the real one", () => {
    expect(page).not.toMatch(/Up to 10/);
  });

  it("the picture's codes can never be real, and typing one says where to find the real code", () => {
    const real = new RegExp(`^[${CODE_ALPHABET}]{6}$`);
    for (const s of [...SCENES, ...ROOMS]) {
      expect(s.code, s.id).toMatch(/^demo\d\d$/);
      expect(s.code).not.toMatch(real);
      expect(isSampleCode(s.code)).toBe(true);
    }
    expect(isSampleCode("k7m2qp")).toBe(false);
    expect(join).toMatch(/presenter&rsquo;s screen|presenter's screen/);
  });

  it("the join box's example isn't a code, its placeholder is readable, and the error scrolls into view", () => {
    expect(join).not.toContain("k7m2qp");
    expect(join).toMatch(/placeholder="Code on screen"/);
    expect(join).toMatch(/placeholder:text-muted\b/);
    expect(join).toContain("scrollIntoView");
    // two join boxes on one page (the phone bar and the hero) need their own ids
    expect(join).toContain("useId()");
    expect(join).not.toMatch(/id="code"/);
  });

  it("one name for the main action, and one line saying it's free", () => {
    expect(page).not.toMatch(/Get started/);
    expect(page).toMatch(/const FREE = "Free\. Start as a guest: no sign-up, nothing to install\."/);
    expect(page.match(/\{FREE\}/g)!.length).toBeGreaterThanOrEqual(2);
    expect(page.match(/Free\. Start as a guest/g)).toHaveLength(1);
  });
});

describe("phones: joining comes first", () => {
  it("a join bar above the headline on phones and tablets, the hero's join box from a laptop up", () => {
    const bar = page.slice(page.indexOf('aria-label="Join a presentation"'), page.indexOf("<h1"));
    expect(bar).toContain("lg:hidden");
    expect(bar).toContain("<JoinForm");
    expect(page.slice(page.indexOf("<h1"))).toMatch(/hidden[^"]*lg:block[^"]*"[\s\S]{0,400}<JoinForm/);
  });
});

describe("for every kind of room", () => {
  it("three rooms: teams, meetups and workshops, events and talks", () => {
    expect(ROOMS.map((r) => r.room)).toEqual(["Team meetings", "Meetups and workshops", "Events and talks"]);
    expect(page).toContain('aria-labelledby="rooms-h"');
    expect(page).toContain("For every kind of room");
    expect(page).toContain("ROOMS.map");
  });

  it("each room is drawn as a real screen in its own design, with its answers in", () => {
    for (const r of ROOMS) {
      const html = renderToStaticMarkup(createElement(RoomScreen, { scene: r }));
      expect(html, r.id).toContain(esc(r.question));
      expect(html, r.id).toMatch(/--color-canvas:/);
    }
    expect(new Set(ROOMS.map((r) => r.theme)).size).toBe(ROOMS.length);
    expect(ROOMS.map((r) => r.kind)).toEqual(expect.arrayContaining(["tree", "qa"]));
  });

  it("events say what they get: questions from the audience, feedback and a report", () => {
    const events = ROOMS.find((r) => r.room === "Events and talks")!;
    expect(events.uses.join(" ")).toMatch(/Q&A/);
    expect(events.uses.join(" ")).toMatch(/[Ff]eedback/);
    expect(events.uses.join(" ")).toMatch(/report/i);
  });

  it("team activities are part of team meetings, folded, every one still a link", () => {
    expect(page).not.toContain('aria-labelledby="activities-h"');
    expect(page).toContain("<ActivityList");
    expect(page).toMatch(/featured=\{0\}/);
  });

  it("the room's screen is the same drawing as the hero's, not a copy", () => {
    expect(read("components/home/LiveRoom.tsx")).toContain('from "./RoomScreen"');
    expect(read("components/home/RoomScreen.tsx")).not.toContain('"use client"');
  });
});

describe("the hero shows the all-round tool", () => {
  it("a speaker's audience Q&A is one of the scenes; the tree moved down to team meetings", () => {
    expect(SCENES.map((s) => s.kind)).toContain("qa");
    expect(SCENES.find((s) => s.kind === "qa")!.kindLabel).toBe("Audience Q&A");
    expect(SCENES.map((s) => s.kind)).not.toContain("tree");
  });

  it("Q&A rows glide to their new order as votes arrive", () => {
    const room = read("components/home/LiveRoom.tsx");
    expect(room).toContain("useReorderGlide");
    expect(read("components/home/RoomScreen.tsx")).toContain("data-glide=");
  });

  it("the main button is in colour, not grey", () => {
    const hero = page.slice(page.indexOf("<h1"), page.indexOf("</section>"));
    const button = hero.slice(hero.lastIndexOf("<Link", hero.indexOf("Create a presentation")), hero.indexOf("Create a presentation"));
    expect(button).toContain("bg-primary");
    expect(button).not.toContain("bg-ink");
  });
});

describe("what you can do: the question types show, with what each does", () => {
  // on phones the line is for screen readers (sm:not-sr-only shows it from a tablet up): test/home-distill.test.ts
  it("every type has its icon and its line, not folded and not a hover-only tooltip", () => {
    const html = renderToStaticMarkup(createElement(FeatureList, { ai: false }));
    expect(html).not.toContain('id="more-features"');
    for (const k of KIND_INFO) {
      const at = html.indexOf(`>${esc(k.label)}<`);
      expect(at, k.label).toBeGreaterThan(-1);
      expect(html, k.label).toContain(esc(k.hint));
    }
    expect(html).not.toMatch(/title="/);
    expect(read("components/FeatureList.tsx")).toContain("<KindIcon");
  });
});

describe("motion", () => {
  it("the rooms' screens float with scrolling only from a laptop up, a little (stacked, they'd cross the next line)", () => {
    const css = read("app/globals.css");
    expect(css).toMatch(/@media \(min-width: 64rem\) \{\s*\.float-scroll \{/);
    expect(css).toMatch(/@keyframes float-scroll \{\s*from \{ transform: translateY\(24px\); \}/);
  });
});

describe("reading", () => {
  it("lead lines wrap evenly (no word alone on the last line)", () => {
    expect(page.match(/text-pretty/g)!.length).toBeGreaterThanOrEqual(2);
  });
});
