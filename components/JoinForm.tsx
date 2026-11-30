"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { CODE_LENGTH, normalizeCode } from "@/lib/code";

/** The home page's pictures use pretend codes like demo01 (never a real one: real codes have no 0, 1, i, l or o). */
export function isSampleCode(input: string): boolean {
  return /^demo\d\d$/.test(normalizeCode(input));
}

/** What's wrong with a typed code, or null when it can be a real one (exactly 6 letters and numbers). */
export function joinError(input: string): string | null {
  const code = normalizeCode(input);
  if (isSampleCode(code)) return "That's the example code from the picture. Type the one on your presenter's screen.";
  if (code.length !== CODE_LENGTH) return "Type the code from your presenter's screen: 6 letters and numbers.";
  return null;
}

export function JoinForm() {
  const router = useRouter();
  const id = useId(); // the page can have two (the phone bar and the hero)
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  // the voter page can take a while on a cold start: the button says so until it opens
  const [pending, startTransition] = useTransition();

  // on a phone the message can land below the screen's edge (the keyboard takes half of it): bring it into view
  useEffect(() => {
    if (!error) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    alert.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [error]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    const problem = joinError(value);
    if (problem) {
      setError(problem);
      return;
    }
    startTransition(() => router.push(`/s/${normalizeCode(value)}`));
  }

  return (
    <form onSubmit={onSubmit} className="mt-2 max-w-md" noValidate>
      <div className="flex gap-2">
        <label htmlFor={`${id}-code`} className="sr-only">
          Presentation code
        </label>
        <input
          id={`${id}-code`}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          inputMode="text"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          maxLength={12}
          placeholder="Code on screen"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="font-mono h-12 min-w-0 flex-1 rounded-lg border border-line-strong bg-white px-4 text-xl tracking-[0.12em] placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:text-muted focus:border-ink focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending || undefined}
          className="key h-12 min-w-[5.5rem] rounded-lg border border-line-strong bg-white px-5 text-base font-semibold text-ink hover:bg-line-soft disabled:cursor-wait disabled:text-ink-soft"
        >
          {pending ? "Joining…" : "Join"}
        </button>
      </div>
      {error && (
        <p ref={alert} id={`${id}-error`} role="alert" className="mt-3 scroll-mb-6 text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </form>
  );
}
