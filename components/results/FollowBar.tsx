"use client";

/**
 * "Follow me" while it's on: says what it does, which question every phone is on, and lets the
 * presenter walk the room with Previous / Next question, or Stop. The arrow keys do the same.
 */
export function FollowBar({
  index,
  total,
  name,
  compact,
  onPrev,
  onNext,
  onStop,
}: {
  /** The question phones are on (0-based). */
  index: number;
  total: number;
  name: string;
  /** Fit to screen: one line, no explanation. */
  compact?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onStop: () => void;
}) {
  const btn = "rounded-full border border-line-strong px-4 py-1.5 font-semibold whitespace-nowrap disabled:opacity-40";
  return (
    <section
      role="region"
      aria-label="Follow me"
      className={`slab mb-[clamp(0.75rem,1.4vw,1.25rem)] grid grid-cols-1 items-center gap-3 rounded-xl bg-white ${compact ? "px-4 py-2" : "px-5 py-4"} @container sm:grid-cols-[minmax(0,1fr)_auto]`}
    >
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-display text-lg">
          <span className="h-2.5 w-2.5 shrink-0 animate-[live_1.8s_ease-out_infinite] rounded-full bg-success" aria-hidden />
          Phones follow you
        </p>
        {!compact && (
          <p className="mt-0.5 text-sm text-ink-soft text-pretty">
            Every phone shows the question on this screen. People can still look around on their own; they come back when you move on.
          </p>
        )}
        <p aria-live="polite" className="mt-1 text-sm">
          On phones now: <strong className="tabular-nums">{index + 1} of {total}</strong> · <span className="font-semibold">{name}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onPrev} disabled={index <= 0} title="Shortcut: ←" className={`${btn} bg-white hover:bg-canvas`}>
          ← Previous
        </button>
        <button type="button" onClick={onNext} disabled={index >= total - 1} title="Shortcut: →" className={`${btn} border-primary bg-primary text-surface hover:bg-primary-active`}>
          Next question →
        </button>
        <button type="button" onClick={onStop} title="Let people move through the questions at their own pace" className={`${btn} bg-white hover:bg-canvas`}>
          Stop
        </button>
      </div>
    </section>
  );
}
