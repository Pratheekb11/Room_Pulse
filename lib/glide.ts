// Rows of a live list glide to their new place when the order changes (components/useReorderGlide.ts).
// This works out which rows move and how far; the hook measures and animates.

/** Something moving across the screen: speeds up, then slows down. The same curve as `--ease-move` in globals.css. */
export const EASE_MOVE = "cubic-bezier(0.77, 0, 0.175, 1)";
/** Something arriving: fast, then settling. The same curve as `--ease-out-soft`. */
export const EASE_OUT_SOFT = "cubic-bezier(0.22, 1, 0.36, 1)";
/** A row sliding to its new place, or a new row rising in. */
export const GLIDE_MS = 300;

export type Spot = { x: number; y: number };
export interface GlidePlan {
  /** Rows to slide from where they were: start at (dx, dy) from their new place, in their own pixels. */
  moves: { key: string; dx: number; dy: number }[];
  /** Rows that weren't there before. */
  enters: string[];
}

/**
 * `prev` and `next` hold each row's place, in the order the rows come in the list. Rows move only when the list
 * changed (a different order, or rows added or taken away): a resize or a longer name shifts rows without that,
 * and nothing should slide then. `scale` is drawn size / layout size (Fit to screen shrinks the page).
 */
export function planGlides(prev: Map<string, Spot>, next: Map<string, Spot>, scale = 1): GlidePlan {
  if (prev.size === 0) return { moves: [], enters: [] };
  const before = [...prev.keys()];
  const after = [...next.keys()];
  if (before.length === after.length && before.every((k, i) => k === after[i])) return { moves: [], enters: [] };
  const s = scale > 0 ? scale : 1;
  const moves: GlidePlan["moves"] = [];
  const enters: string[] = [];
  for (const [key, now] of next) {
    const was = prev.get(key);
    if (!was) {
      enters.push(key);
      continue;
    }
    const dx = (was.x - now.x) / s;
    const dy = (was.y - now.y) / s;
    if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) moves.push({ key, dx: Math.round(dx * 10) / 10, dy: Math.round(dy * 10) / 10 });
  }
  return { moves, enters };
}
