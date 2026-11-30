import type { CSSProperties } from "react";
import { productFeatures, type Feature } from "@/lib/features";
import { KIND_INFO } from "@/lib/kinds";
import { KindIcon } from "./admin/builder/KindIcon";
import { Fold } from "./home/Fold";

const FEATURED = 4;

/**
 * The features the home page lists. "N kinds of question" is left out because the types themselves are shown, and
 * "N team activities" because they're listed under team meetings ("For every kind of room").
 */
export const homeFeatures = (ai: boolean) => productFeatures({ ai }).filter((f) => f.icon !== "cards" && f.icon !== "tree");

function Row({ f, style, className }: { f: Feature; style: CSSProperties; className: string }) {
  return (
    <li style={style} className={`group grid min-w-0 grid-cols-1 gap-x-6 gap-y-0.5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] ${className}`}>
      <span className="text-ink transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:translate-x-1.5">
        {f.title}
        {f.tag && <span className="ml-2 text-sm text-muted">{f.tag}</span>}
      </span>
      <span className="text-ink-soft transition-colors duration-500 group-hover:text-ink">{f.short}</span>
    </li>
  );
}

/**
 * "What you can do": first the kinds of question, each with the builder's own icon and what it does (all of them, no
 * fold: they are what LiveRate is), then the features as rows on hairlines, a name and a few words each; the first
 * few show and the rest unfold from a button. Shown rows draw their hairline in after the one before (`.rule`,
 * `--i`); unfolded ones slide in (`--j`).
 */
export function FeatureList({ ai }: { ai: boolean }) {
  const all = homeFeatures(ai);
  const rest = all.slice(FEATURED);
  return (
    <div className="mt-12">
      <h3 className="text-lg text-ink">{KIND_INFO.length} kinds of question</h3>
      <ul aria-label="Question types" className="mt-4 grid grid-cols-2 gap-x-5 sm:gap-x-12 lg:grid-cols-3">
        {KIND_INFO.map((k, i) => (
          <li key={k.id} style={{ "--i": i } as CSSProperties} className="rule flex min-w-0 flex-col gap-2 py-4 sm:flex-row sm:gap-4">
            <span className="mt-0.5 text-primary">
              <KindIcon kind={k.id} className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block text-ink">{k.label}</span>
              <span className="mt-0.5 block text-sm leading-snug text-pretty text-ink-soft sm:text-[15px]">{k.hint}</span>
            </span>
          </li>
        ))}
      </ul>

      <h3 className="mt-16 text-lg text-ink">Everything around the questions</h3>
      <ul className="mt-4 grid grid-cols-1 gap-x-12 md:grid-cols-2">
        {all.slice(0, FEATURED).map((f, i) => (
          <Row key={f.title} f={f} style={{ "--i": i } as CSSProperties} className="rule" />
        ))}
      </ul>
      <Fold id="more-features" more={`See all ${all.length} features`}>
        <ul className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
          {rest.map((f, j) => (
            <Row key={f.title} f={f} style={{ "--j": j } as CSSProperties} className="unfold-item border-t border-line" />
          ))}
        </ul>
      </Fold>
    </div>
  );
}
