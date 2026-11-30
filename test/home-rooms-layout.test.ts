// Critique 2026-11-30 (second run): the rooms were uneven (only Team meetings had a link, and it repeated the fold's
// first row), the uses looked like buttons but did nothing, the activities fold sat above the tree on phones, and on
// a laptop opening it re-centred the tree 400px away from its heading. Each room now starts its own template.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOMS } from "@/components/home/RoomScreen";
import { TEMPLATES } from "@/lib/templates";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = read("app/page.tsx");
const rooms = page.slice(page.indexOf('id="rooms-h"'), page.indexOf('aria-labelledby="features-h"'));

describe("every room starts something", () => {
  it("each room links to a template that exists, with its own words", () => {
    const ids = TEMPLATES.map((t) => t.id);
    for (const r of ROOMS) {
      expect(ids, r.room).toContain(r.template);
      expect(r.start, r.room).toMatch(/^Start /);
    }
    expect(new Set(ROOMS.map((r) => r.template)).size).toBe(ROOMS.length);
    expect(rooms).toMatch(/<LinkRow href=\{`\/admin\?template=\$\{r\.template\}`\}>\{r\.start\}<\/LinkRow>/);
    expect(rooms).not.toContain("Start the motivation tree");
  });

  it("the builder opens started from the template in the link", () => {
    const admin = read("app/admin/page.tsx");
    expect(admin).toMatch(/template\?: string/);
    expect(admin).toMatch(/TEMPLATES\.find\(\(t\) => t\.id === template\)/);
    expect(admin).toMatch(/startTemplate=\{startTemplate\}/);
    const app = read("components/admin/AdminApp.tsx");
    expect(app).toMatch(/useState\(Boolean\(startActivity \|\| startTemplate\)\)/);
    const form = read("components/admin/PresentationForm.tsx");
    expect(form).toMatch(/TEMPLATES\.find\(\(x\) => x\.id === startTemplate\)[\s\S]{0,300}applyPlan\(t\.plan/);
  });
});

describe("rooms read cleanly", () => {
  it("what a room is for is plain text, not pills that look tappable", () => {
    expect(rooms).not.toMatch(/rounded-full border/);
    expect(rooms).toMatch(/r\.uses\.join\(" · "\)/);
  });

  it("the picture keeps its place: under the words on a phone, top of the row on a laptop, the activities under it", () => {
    const screen = rooms.indexOf("<RoomScreen");
    const acts = rooms.indexOf("<ActivityList");
    expect(screen).toBeGreaterThan(-1);
    expect(acts).toBeGreaterThan(screen); // on a phone the fold opens below the tree, not above it
    expect(rooms).toMatch(/md:row-span-2[^"]*md:self-start|md:self-start[^"]*md:row-span-2/);
  });

  it("internal links point right, not out of the site", () => {
    const row = read("components/home/LinkRow.tsx");
    expect(row).not.toContain("M4 12 12 4");
    expect(read("app/globals.css")).toMatch(/\.link-row:hover \.link-arrow,\s*\.link-row:focus-visible \.link-arrow \{\s*transform: translateX\(3px\);/);
  });
});
