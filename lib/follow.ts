// "Follow me": the presenter walks every phone through the questions.

/** The question to lead to next from the one phones are on (null = none yet), staying inside 0…total-1. */
export function followStep(from: number | null, total: number, dir: 1 | -1): number {
  if (from === null) return 0;
  return Math.max(0, Math.min(total - 1, from + dir));
}

/** Turning Follow me on: from "All questions" (null) open question 1, so phones always get a question. */
export function followStart(focusIndex: number | null): number {
  return focusIndex ?? 0;
}
