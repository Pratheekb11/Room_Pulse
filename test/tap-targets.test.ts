// Critique 2026-11-30 (second run): on a 390px phone "See how it works" was 28px tall, "Log in" 27px, the fold buttons
// 41px and the footer links 21px. Text links keep their look and get an invisible 44x44 tap area (`.tap`); buttons
// are 44px tall.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const css = read("app/globals.css");
const page = read("app/page.tsx");

describe("everything tappable on the home page is at least 44px", () => {
  it(".tap gives a text link an invisible tap area of at least 44 by 44, centred on it", () => {
    expect(css).toMatch(/\.tap\s*\{[^}]*position: relative/);
    const before = css.slice(css.indexOf(".tap::before"), css.indexOf("}", css.indexOf(".tap::before")));
    expect(before).toMatch(/width: max\(100%, 44px\)/);
    expect(before).toMatch(/height: max\(100%, 44px\)/);
    expect(before).toMatch(/translate\(-50%, -50%\)/);
  });

  it("the header, hero and footer links use it", () => {
    const header = page.slice(page.indexOf("<header"), page.indexOf("</header>"));
    for (const m of header.matchAll(/<Link [^>]*className="([^"]*)"/g)) expect(m[1]).toMatch(/\btap\b/);
    expect(page).toMatch(/<HowToButton label="See how it works" className="[^"]*\btap\b/);
    const footer = page.slice(page.indexOf("<footer"), page.indexOf("</footer>"));
    for (const m of footer.matchAll(/<Link [^>]*className="([^"]*)"/g)) expect(m[1]).toMatch(/\btap\b/);
    // stacked links far enough apart that their tap areas don't overlap (21px lines + 24px gap)
    expect(footer).toMatch(/<ul className="flex flex-col gap-6">/);
    expect(read("components/Credit.tsx")).toMatch(/className=\{`tap /);
    // the logo (header and footer, every page) and the big Create at the end
    expect(read("components/Logo.tsx")).toMatch(/className=\{`tap /);
    expect(page).toMatch(/className="tap font-display sweep sweep-lg/);
  });

  it("the fold buttons are 44px tall", () => {
    expect(read("components/home/Fold.tsx")).toMatch(/className="[^"]*min-h-11[^"]*"/);
  });
});
