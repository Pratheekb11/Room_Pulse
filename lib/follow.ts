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

/** The steps (a Score items question has one per item) that belong to the presenter's question. */
export type FollowRange = { first: number; last: number };

/** `stepGis[i]` = the question step i belongs to. null when the presenter's question isn't on this phone. */
export function followRange(stepGis: number[], followGi: number): FollowRange | null {
  const first = stepGis.indexOf(followGi);
  if (first === -1) return null;
  return { first, last: stepGis.lastIndexOf(followGi) };
}

/** While Follow me is on, a phone may only move within the presenter's question. */
export function canGo(i: number, range: FollowRange | null): boolean {
  return range === null || (i >= range.first && i <= range.last);
}
