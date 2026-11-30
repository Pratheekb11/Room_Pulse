// Critique 2026-11-30 (second run): tapping Join gave no sign of life. On a cold start (outside the keep-warm hours)
// the voter page takes 10-20 s, so a phone voter saw a dead button, tapped again or left. And the message said
// "6 letters and numbers" while 4 were let through.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { joinError } from "@/components/JoinForm";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("the join box checks a code the way codes are made", () => {
  it("takes exactly 6 letters and numbers, however they're typed", () => {
    expect(joinError("abc234")).toBeNull();
    expect(joinError(" ABC-234 ")).toBeNull();
  });

  it("says what's wrong with anything else", () => {
    for (const bad of ["", "ab", "abcd", "abc23", "abc2345"]) expect(joinError(bad), bad).toMatch(/6 letters and numbers/);
    expect(joinError("demo01")).toMatch(/example code from the picture/);
  });
});

describe("tapping Join shows it's working", () => {
  const join = read("components/JoinForm.tsx");

  it("the button says Joining… and can't be tapped twice while the page opens", () => {
    expect(join).toContain("useTransition");
    expect(join).toMatch(/startTransition\(\(\) => router\.push/);
    expect(join).toContain("Joining…");
    expect(join).toMatch(/disabled=\{pending\}/);
    expect(join).toMatch(/aria-busy=\{pending/);
  });

  it("the voter page shows a loading screen that explains a slow first load", () => {
    const at = "app/s/[code]/loading.tsx";
    expect(existsSync(new URL(`../${at}`, import.meta.url))).toBe(true);
    expect(read(at)).toContain("<LoadingScreen");
  });
});
