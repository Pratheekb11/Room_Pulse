import { topicColor, topicInk } from "@/lib/colors";
import { useScaleColor } from "./HeatScale";
import { summarizeFocus, type FocusGroup } from "@/lib/focus";
import { avg, cellKey, fmt1, sumAggs, type Agg } from "@/lib/stats";
import { formatNumber, numberStats, pollTally, qaOrder, rankTally, wordWeights } from "@/lib/answers";
import { kindLabel } from "@/lib/kinds";
import type { NamedItem, ResultsPayload } from "@/lib/types";
import { arrivalOrder, countPieces } from "@/lib/boards";
import { BoardThumb } from "./BoardThumb";

interface Props {
  groups: FocusGroup[];
  criteria: NamedItem[];
  cells: Map<string, Agg>;
  scaleMax: number;
  results: ResultsPayload;
  onOpen: (index: number) => void;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** More rows than this go in two columns where the card is wide enough. */
const ONE_COLUMN_ROWS = 5;

/** A bar for every item or option of a question, in the order given. Names wrap; nothing is cut off. */
function Bars({ rows, labelWidth = "w-[4ch]" }: { rows: { id: string; name: string; index: number; pct: number; label: string }[]; labelWidth?: string }) {
  return (
    <ol className={`mt-4 ${rows.length > ONE_COLUMN_ROWS ? "@2xl:columns-2 @2xl:gap-x-[clamp(1.25rem,2.4vw,2.5rem)]" : ""}`}>
      {/* under 17rem of card (4 per row beside the QR code) the name takes a line of its own, so words stay whole */}
      {rows.map((r) => (
        <li key={r.id} className="mb-2 flex flex-wrap break-inside-avoid items-center gap-x-2 gap-y-0.5 last:mb-0">
          <span className="w-full @[17rem]:w-[42%] shrink-0 text-[clamp(0.95rem,1.2vw,1.4rem)] leading-snug font-semibold break-words">{r.name}</span>
          <span className="h-3.5 min-w-0 flex-1 overflow-hidden rounded-full bg-line-soft">
            <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${r.pct}%`, backgroundColor: topicColor(r.index) }} />
          </span>
          <span className={`font-display ${labelWidth} shrink-0 text-right font-semibold whitespace-nowrap tabular-nums`}>{r.label}</span>
        </li>
      ))}
    </ol>
  );
}

/** One card per question; click to see its details. */
export function FocusOverview({ groups, criteria, cells, scaleMax, results, onOpen }: Props) {
  const scaleColor = useScaleColor();
  const { polls, words } = results;
  const cols = groups.length <= 2 ? groups.length : groups.length <= 4 ? 2 : groups.length <= 6 ? 3 : 4;
  return (
    // One card per row on phones, at most 2 on tablets, the full count on wide screens.
    <div
      className="grid grid-cols-1 gap-[clamp(0.75rem,1.4vw,1.5rem)] sm:[grid-template-columns:var(--cols-sm)] lg:[grid-template-columns:var(--cols)]"
      style={{
        ["--cols-sm" as string]: `repeat(${Math.min(cols, 2)}, minmax(0, 1fr))`,
        ["--cols" as string]: `repeat(${cols}, minmax(0, 1fr))`,
      }}
    >
      {groups.map((g, i) => {
        if (g.kind !== "rating") {
          const options = g.topics.map((t) => t.item);
          const people = results.respondents.find((x) => x.focusId === g.focus.id)?.n ?? 0;
          const tally = g.kind === "poll" || g.kind === "multi" ? pollTally(options, polls, g.focus.id, g.kind === "multi" ? people : undefined) : null;
          const ranked = g.kind === "rank" ? rankTally(options, results.ranks, g.focus.id) : null;
          const stats = g.kind === "number" ? numberStats(results.numbers, g.focus.id, g.min ?? 0, g.max ?? 100) : null;
          const texts = g.kind === "text" ? results.texts.filter((t) => t.focusId === g.focus.id && !t.hidden) : [];
          const cloud = g.kind === "words" ? wordWeights(words, g.focus.id) : [];
          const asked = g.kind === "qa" ? qaOrder(results.questions, g.focus.id, "top") : [];
          const quizAnswers = g.kind === "quiz" ? results.quizCounts.filter((c) => c.focusId === g.focus.id).reduce((n, c) => n + c.n, 0) : 0;
          const quizLive = g.kind === "quiz" && results.quiz?.focusId === g.focus.id && results.quiz.correctTopicId === null;
          const count =
            g.kind === "poll" && tally ? plural(tally.total, "vote", "votes")
            : g.kind === "words" ? plural(cloud.reduce((s, w) => s + w.n, 0), "answer", "answers")
            : g.kind === "text" && g.board ? countPieces(g.board, texts.length)
            : g.kind === "text" ? plural(texts.length, "answer", "answers")
            : g.kind === "qa" ? plural(asked.length, "question", "questions")
            : g.kind === "quiz" ? plural(quizAnswers, "answer", "answers")
            : plural(people, "person", "people");
          return (
            <button
              key={g.focus.id}
              type="button"
              onClick={() => onOpen(i)}
              className="slab group @container flex flex-col rounded-xl bg-white p-[clamp(1rem,1.4vw,1.6rem)] text-left transition-transform hover:-translate-y-1"
            >
              <p className="text-[clamp(0.8rem,0.9vw,1rem)] font-semibold text-ink-soft">{kindLabel(g.kind)}</p>
              <h2 className="font-display text-[clamp(1.3rem,1.9vw,2.2rem)] font-semibold leading-tight break-words">{g.focus.name}</h2>
              {tally && <Bars rows={[...tally.rows].sort((a, b) => b.n - a.n).map((r) => ({ ...r, label: `${r.pct}%` }))} />}
              {ranked && (
                <Bars
                  rows={ranked.rows.map((r, pos) => ({ ...r, pct: r.average === null ? 0 : r.score * 100, label: r.average === null ? "–" : `#${pos + 1}` }))}
                />
              )}
              {stats && (
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-[clamp(2rem,3.2vw,3.6rem)] leading-none font-semibold tabular-nums">{formatNumber(stats.mean)}</span>
                  <span className="font-semibold text-ink-soft">{stats.mean === null ? "no answers yet" : `${g.unit ? `${g.unit} ` : ""}average`}</span>
                </p>
              )}
              {g.kind === "text" && g.board && (
                <BoardThumb
                  board={g.board}
                  pieces={arrivalOrder(texts).map((t) => ({ id: t.id, text: t.text, author: t.nameHidden ? null : t.author }))}
                  notes={6}
                  className="mt-4"
                />
              )}
              {g.kind === "text" && !g.board && (
                <ul className="mt-4 flex flex-col gap-1.5">
                  {texts.slice(0, 3).map((t) => (
                    <li key={`${t.at}:${t.text}`} className="truncate rounded-lg bg-canvas px-2.5 py-1.5 text-[clamp(0.95rem,1.2vw,1.4rem)] font-semibold" title={t.text}>
                      {t.text}
                    </li>
                  ))}
                  {texts.length === 0 && <li className="text-ink-soft">No answers yet</li>}
                </ul>
              )}
              {g.kind === "quiz" && (
                <p className="mt-4 text-[clamp(0.95rem,1.1vw,1.25rem)] font-semibold">
                  {quizLive ? (
                    <span className="inline-flex items-center gap-2 text-primary">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-primary" aria-hidden /> Running now
                    </span>
                  ) : quizAnswers > 0 ? (
                    "Played"
                  ) : (
                    <span className="text-ink-soft">Not started yet. Open it to start.</span>
                  )}
                </p>
              )}
              {g.kind === "qa" && (
                <ul className="mt-4 flex flex-col gap-1.5">
                  {asked.slice(0, 3).map((q) => (
                    <li key={q.id} className="flex items-center gap-2 rounded-lg bg-canvas px-2.5 py-1.5 text-[clamp(0.95rem,1.2vw,1.4rem)] font-semibold">
                      <span className="shrink-0 tabular-nums text-primary">▲ {q.votes}</span>
                      <span className="truncate" title={q.text}>
                        {q.text}
                      </span>
                    </li>
                  ))}
                  {asked.length === 0 && <li className="text-ink-soft">No questions yet</li>}
                </ul>
              )}
              {g.kind === "words" && (
                <ul className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  {cloud.slice(0, 8).map((w, j) => (
                    <li key={w.word} className="font-display font-semibold" style={{ fontSize: `${0.95 + w.weight * 0.9}rem`, color: `var(--topic-ink-${j % 8}, ${topicInk(j)})` }}>
                      {w.word}
                    </li>
                  ))}
                  {cloud.length === 0 && <li className="text-ink-soft">No answers yet</li>}
                </ul>
              )}
              <span className="mt-auto flex items-center justify-between pt-4 text-[clamp(0.8rem,0.95vw,1.05rem)] font-bold">
                <span className="text-ink-soft">{count}</span>
                <span className="rounded-full bg-ink px-3 py-1 text-white group-hover:bg-primary">See results</span>
              </span>
            </button>
          );
        }
        const s = summarizeFocus(g, criteria, cells);
        const badge = s.average === null ? null : scaleColor(s.average, scaleMax);
        const ranked = g.topics
          .map(({ item, index }) => ({
            item,
            index,
            value: avg(sumAggs(criteria.map((c) => cells.get(cellKey(item.id, c.id))))),
          }))
          .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
        return (
          <button
            key={g.focus.id || "loose"}
            type="button"
            onClick={() => onOpen(i)}
            className="slab group @container flex flex-col rounded-xl bg-white p-[clamp(1rem,1.4vw,1.6rem)] text-left transition-transform hover:-translate-y-1"
            aria-label={`Open ${g.focus.name}: overall ${fmt1(s.average)}`}
          >
            {/* type and score on one row, the title under them at the card's full width */}
            <div className="flex items-center justify-between gap-3">
              <p className="text-[clamp(0.8rem,0.9vw,1rem)] font-semibold text-ink-soft">
                Score items: {g.topics.length} {g.topics.length === 1 ? "item" : "items"}
              </p>
              {/* no badge before the first score: an empty ring with a dash looked like a collapse button */}
              {badge && (
                <span
                  className="font-display flex aspect-square w-[clamp(2.8rem,3.8vw,4.2rem)] shrink-0 items-center justify-center rounded-full border border-line-strong text-[clamp(1.05rem,1.6vw,1.8rem)] font-semibold"
                  style={{ backgroundColor: badge.bg, color: badge.fg }}
                >
                  {fmt1(s.average)}
                </span>
              )}
            </div>
            <h2 className="font-display mt-1 text-[clamp(1.3rem,1.9vw,2.2rem)] font-semibold leading-tight break-words">{g.focus.name}</h2>

            <Bars
              rows={ranked.map((r) => ({
                id: r.item.id,
                name: r.item.name,
                index: r.index,
                pct: r.value === null ? 0 : (r.value / scaleMax) * 100,
                label: fmt1(r.value),
              }))}
            />

            <span className="mt-auto flex items-center justify-between pt-4 text-[clamp(0.8rem,0.95vw,1.05rem)] font-bold">
              <span className="text-ink-soft">{s.n} {s.n === 1 ? "score" : "scores"}</span>
              <span className="rounded-full bg-ink px-3 py-1 text-white group-hover:bg-primary">See results</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
