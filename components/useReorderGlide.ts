"use client";

import { useLayoutEffect, useRef } from "react";
import { EASE_MOVE, EASE_OUT_SOFT, GLIDE_MS, planGlides, type Spot } from "@/lib/glide";

/**
 * Put the returned ref on a list and `data-glide={id}` on each row: when the order changes (a new vote re-sorts the
 * list, a question arrives), rows slide from where they were to where they are now, and new rows rise in, so the
 * room can see what moved. Only transform and opacity animate (the browser hands those to the GPU). With reduced
 * motion the rows simply take their new places. `enter: false` for rows that already have their own entrance.
 */
export function useReorderGlide<T extends HTMLElement>({ enter = true }: { enter?: boolean } = {}) {
  const ref = useRef<T>(null);
  const last = useRef(new Map<string, Spot>());

  // After every render: cheap (a list of at most a few dozen rows), and only a changed order animates.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const rows = [...root.querySelectorAll<HTMLElement>("[data-glide]")];
    // A row still sliding would be measured mid-slide: let it land first.
    for (const el of rows) for (const a of el.getAnimations()) if (a.id === "glide") a.finish();
    const box = root.getBoundingClientRect();
    const scale = root.offsetWidth ? box.width / root.offsetWidth : 1;
    const next = new Map<string, Spot>();
    for (const el of rows) {
      const r = el.getBoundingClientRect();
      next.set(el.dataset.glide!, { x: r.left - box.left, y: r.top - box.top });
    }
    const plan = planGlides(last.current, next, scale);
    last.current = next;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const byKey = new Map(rows.map((el) => [el.dataset.glide!, el]));
    for (const m of plan.moves) {
      byKey.get(m.key)?.animate([{ transform: `translate(${m.dx}px, ${m.dy}px)` }, { transform: "none" }], { duration: GLIDE_MS, easing: EASE_MOVE, id: "glide" });
    }
    for (const key of enter ? plan.enters : []) {
      byKey.get(key)?.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: GLIDE_MS, easing: EASE_OUT_SOFT, id: "glide" });
    }
  });

  return ref;
}
