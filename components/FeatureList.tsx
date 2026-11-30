import type { CSSProperties } from "react";
import { productFeatures, type Feature } from "@/lib/features";
import { KIND_INFO } from "@/lib/kinds";
import { KindIcon } from "./admin/builder/KindIcon";

/**
 * The features the home page lists: only what the pictures above don't already show. Left out: the kinds of question
 * and team activities (shown themselves), live results (the live room), no sign-up (the Free line says it twice).
 */
const ON_HOME = ["clipboard", "palette", "sparkle", "pin", "download"];
export const homeFeatures = (ai: boolean) => productFeatures({ ai }).filter((f) => ON_HOME.includes(f.icon));

function Row({ f, style }: { f: Feature; style: CSSProperties }) {
  return (
    <li style={style} className="rule group grid min-w-0 grid-cols-1 gap-x-6 gap-y-0.5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <span className="text-ink transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:translate-x-1.5">
        {f.title}
        {f.tag && <span className="ml-2 text-sm text-muted">{f.tag}</span>}
      </span>
      <span className="text-ink-soft transition-colors duration-500 group-hover:text-ink">{f.short}</span>
    </li>
  );
}

/**
 * "What you can do": the kinds of question with the builder's own icon (on a phone an icon and a name, two to a row;
 * from a tablet up with what each does, which screen readers always hear), then the few features the pictures don't
 * show, as rows on hairlines. Rows draw their hairline in after the one before (`.rule`, `--i`).
 */
export function FeatureList({ ai }: { ai: boolean }) {
  return (
    <div className="mt-10 sm:mt-12">
      <h3 className="font-display text-xl tracking-[-0.02em] text-ink sm:text-2xl">{KIND_INFO.length} kinds of question</h3>
      <ul aria-label="Question types" className="mt-3 grid grid-cols-2 gap-x-5 sm:mt-4 sm:gap-x-12 lg:grid-cols-3">
        {KIND_INFO.map((k, i) => (
          <li key={k.id} style={{ "--i": i } as CSSProperties} className="rule flex min-w-0 items-start gap-2.5 py-3 sm:gap-4 sm:py-4">
            <span className="mt-0.5 shrink-0 text-primary">
              <KindIcon kind={k.id} className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <span className="min-w-0">
              <span className="block leading-snug text-ink">{k.label}</span>
              <span className="sr-only mt-0.5 text-[15px] leading-snug text-pretty text-ink-soft sm:not-sr-only sm:block">{k.hint}</span>
            </span>
          </li>
        ))}
      </ul>

      <h3 className="font-display mt-12 text-xl tracking-[-0.02em] text-ink sm:mt-16 sm:text-2xl">Everything around the questions</h3>
      <ul className="mt-3 grid grid-cols-1 gap-x-12 sm:mt-4 md:grid-cols-2">
        {homeFeatures(ai).map((f, i) => (
          <Row key={f.title} f={f} style={{ "--i": i } as CSSProperties} />
        ))}
      </ul>
    </div>
  );
}
