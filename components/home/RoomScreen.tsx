// A big screen in a real slide design: the header with its code and count, the question, and its results.
// Shared by the hero's live room (components/home/LiveRoom.tsx, which animates it) and the "For every kind of room"
// section (RoomScreen below, drawn once with every answer in). Not a client component: the rooms are drawn on the
// server and the page stays static. Sized in container units of the picture, so it scales like an image.
import type { AnimationEvent, CSSProperties } from "react";
import { tree } from "@/lib/tree";
import { themeStyle, type ThemeId } from "@/lib/themes";
import { LEAVES, LeafShape, leafStyle, TreeArt } from "@/components/TreeArt";

type Base = { id: string; theme: ThemeId; kindLabel: string; question: string; code: string };
export type Choice = Base & { kind: "poll" | "quiz"; options: string[]; seed: number[]; script: number[]; correct?: number };
export type Cloud = Base & { kind: "words"; words: string[]; seed: number[]; script: number[] };
/** Audience Q&A: `seed` and `script` count upvotes per question; the list re-sorts as they arrive. */
export type Ask = Base & { kind: "qa"; questions: string[]; seed: number[]; script: number[] };
export type Grove = Base & { kind: "tree"; leaves: { text: string; name: string }[]; seed: number };
export type Scene = Choice | Cloud | Ask | Grove;

/** A kind of room on the home page: who it's for, a line, what they use, and one of its questions on screen. */
/** `template` is what the room's link starts (lib/templates.ts, `/admin?template=<id>`); `start` is the link's words. */
export type Room = Scene & { room: string; line: string; uses: string[]; template: string; start: string };

// Pretend codes: real codes never contain 0, 1, i, l or o (lib/code.ts), so these can never be someone's
// presentation, and the join box says so if someone types one (components/JoinForm.tsx).
export const ROOMS: Room[] = [
  {
    id: "room-team",
    room: "Team meetings",
    line: "Retros, standups and check-ins, with people on the call joining in like everyone else.",
    uses: ["Sprint retro", "Standup check-in", "Team activities like the motivation tree"],
    template: "retro",
    start: "Start a sprint retro",
    theme: "forest",
    kind: "tree",
    kindLabel: "Team activity",
    question: "What keeps you going at work?",
    code: "demo05",
    leaves: [
      { text: "Learning", name: "Ana" },
      { text: "My team", name: "Ravi" },
      { text: "Customers", name: "Mei" },
      { text: "Coffee", name: "Tom" },
      { text: "Shipping", name: "Priya" },
      { text: "Trust", name: "Sam" },
      { text: "Growth", name: "Ines" },
      { text: "Kind people", name: "Kofi" },
      { text: "Demos", name: "Lena" },
      { text: "Autonomy", name: "Arjun" },
    ],
    seed: 10,
  },
  {
    id: "room-meetup",
    room: "Meetups and workshops",
    line: "Break the ice, run a quiz, and find out what people want next time.",
    uses: ["Icebreakers", "Quizzes with a leaderboard", "Word clouds"],
    template: "icebreaker",
    start: "Start a meetup icebreaker",
    theme: "neon",
    kind: "quiz",
    kindLabel: "Quiz",
    question: "Which of these came out first?",
    code: "demo06",
    options: ["Java", "Python", "Ruby", "JavaScript"],
    seed: [3, 9, 2, 4],
    script: [],
    correct: 1,
  },
  {
    id: "room-event",
    room: "Events and talks",
    line: "Take questions from the audience, collect feedback, and leave with a report.",
    uses: ["Audience Q&A with upvotes", "Event feedback", "PDF report afterwards"],
    template: "feedback",
    start: "Start event feedback",
    theme: "midnight",
    kind: "qa",
    kindLabel: "Audience Q&A",
    question: "Questions for the panel",
    code: "demo07",
    questions: ["How do you hire for culture?", "What would you do differently?", "Remote or office?", "Best book this year?"],
    seed: [14, 9, 6, 3],
    script: [],
  },
];

export const steps = (s: Scene) => (s.kind === "tree" ? s.leaves.length - s.seed : s.script.length);

/** Counts once the first `n` answers of the script have arrived. */
export function counts(seed: number[], script: number[], n: number) {
  const c = [...seed];
  for (const i of script.slice(0, n)) c[i] += 1;
  return c;
}
export const peopleIn = (s: Scene, shown: number) => (s.kind === "tree" ? s.seed : s.seed.reduce((a, b) => a + b, 0)) + shown;

// Container units of the whole picture
export const u = (n: number) => `${n}cqw`;
export const fs = (n: number): CSSProperties => ({ fontSize: u(n) });

/** One design's screen: header, question and results. */
export function ScreenLayer({
  scene,
  shown,
  people,
  className = "",
  z,
  onAnimationEnd,
}: {
  scene: Scene;
  shown: number;
  people: number;
  className?: string;
  /** Stacking: the screen being shown on top, the one it replaces under it, the next one built underneath. */
  z?: number;
  onAnimationEnd?: (e: AnimationEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      className={`room-screen absolute inset-0 flex flex-col bg-canvas text-ink ${className}`}
      style={{ ...(themeStyle(scene.theme) as CSSProperties), padding: `${u(2.6)} ${u(7)} ${u(1.8)} ${u(3)}`, zIndex: z }}
      onAnimationEnd={onAnimationEnd}
    >
      <div className="flex items-center justify-between gap-[1cqw] text-muted" style={fs(1.35)}>
        <span>
          Join with code <span className="font-mono text-ink">{scene.code}</span>
        </span>
        <span className="tabular-nums">
          <span className="mr-[0.6cqw] inline-block h-[0.8cqw] w-[0.8cqw] animate-pulse rounded-full bg-primary align-middle" />
          <span key={people} className="animate-pop inline-block">
            {people}
          </span>{" "}
          {scene.kind === "qa" ? "votes" : "answers"}
        </span>
      </div>
      <p className="font-display mt-[1.6cqw] leading-[1.05]" style={fs(3.4)}>
        {scene.question}
      </p>
      <div className="mt-[2cqw] min-h-0 flex-1">
        <ScreenBody scene={scene} shown={shown} />
      </div>
    </div>
  );
}

function ScreenBody({ scene, shown }: { scene: Scene; shown: number }) {
  if (scene.kind === "poll" || scene.kind === "quiz") {
    const c = counts(scene.seed, scene.script, shown);
    const max = Math.max(...c, 1);
    const total = c.reduce((a, b) => a + b, 0);
    const done = shown >= scene.script.length;
    if (scene.kind === "quiz") {
      const reveal = done;
      return (
        <div className="flex h-full flex-col">
          {/* time running out */}
          <div className="h-[0.7cqw] overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-primary transition-[width] duration-[1400ms] ease-linear" style={{ width: `${scene.script.length ? (1 - shown / scene.script.length) * 100 : 0}%` }} />
          </div>
          <ul className="mt-[1.8cqw] grid flex-1 grid-cols-2 gap-[1.2cqw]">
            {scene.options.map((o, i) => {
              const right = i === scene.correct;
              return (
                <li
                  key={o}
                  className={`relative flex items-center justify-between rounded-[0.8cqw] px-[1.6cqw] transition-[opacity,transform] duration-500 ease-[var(--ease-spring)] ${reveal && !right ? "scale-95 opacity-35" : ""} ${reveal && right ? "z-10 scale-[1.04]" : ""}`}
                  style={{ background: `var(--topic-${i})`, color: "var(--color-canvas)" }}
                >
                  <span className="font-display" style={fs(2.4)}>
                    {o}
                  </span>
                  <span className="flex items-center gap-[0.6cqw] tabular-nums" style={fs(2)}>
                    {reveal && right && scene.script.length > 0 && <Burst />}
                    {reveal && right && (
                      <svg viewBox="0 0 16 16" className="h-[2.2cqw] w-[2.2cqw]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 8.5l3.2 3L13 4.5" />
                      </svg>
                    )}
                    {c[i]}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      );
    }
    const lead = c.indexOf(max);
    return (
      <ul className="flex h-full flex-col justify-around pb-[2.5cqw]">
        {scene.options.map((o, i) => (
          <li key={o}>
            <div className="flex justify-between gap-[1cqw]" style={fs(1.7)}>
              <span className={i === lead ? "text-ink" : "text-ink-soft"}>{o}</span>
              <span className="text-muted tabular-nums">{Math.round((c[i] / total) * 100)}%</span>
            </div>
            <div className="mt-[0.6cqw] h-[1.9cqw] overflow-hidden rounded-[0.5cqw] bg-line-soft">
              <div
                className="h-full rounded-[0.5cqw] transition-[width] duration-700 ease-[var(--ease-out-soft)]"
                style={{ width: `${(c[i] / max) * 100}%`, background: `var(--topic-${i})` }}
              />
            </div>
          </li>
        ))}
      </ul>
    );
  }
  if (scene.kind === "qa") {
    const c = counts(scene.seed, scene.script, shown);
    // most votes first; ties keep the order they were asked in
    const order = scene.questions.map((q, i) => ({ q, i, n: c[i] })).sort((a, b) => b.n - a.n || a.i - b.i);
    return (
      <ol className="flex flex-col gap-[1cqw]">
        {order.map((r, pos) => (
          <li
            key={r.q}
            data-glide={`${scene.id}-${r.i}`}
            className={`flex items-center gap-[1.4cqw] rounded-[0.8cqw] border bg-white ${pos === 0 ? "border-primary" : "border-line"}`}
            style={{ padding: `${u(0.9)} ${u(1.4)}` }}
          >
            <span
              className={`flex shrink-0 flex-col items-center justify-center rounded-[0.6cqw] leading-none tabular-nums ${pos === 0 ? "bg-primary text-white" : "bg-line-soft text-ink"}`}
              style={{ ...fs(1.6), width: u(4.2), height: u(4.2) }}
            >
              <svg aria-hidden viewBox="0 0 16 16" className="h-[1.3cqw] w-[1.3cqw]" fill="currentColor">
                <path d="M8 3.5 14 11H2z" />
              </svg>
              <span key={r.n} className="animate-pop mt-[0.2cqw] inline-block">
                {r.n}
              </span>
            </span>
            <span className={pos === 0 ? "text-ink" : "text-ink-soft"} style={fs(1.85)}>
              {r.q}
            </span>
          </li>
        ))}
      </ol>
    );
  }
  if (scene.kind === "words") {
    const c = counts(scene.seed, scene.script, shown);
    const max = Math.max(...c, 1);
    return (
      <ul className="flex h-full flex-wrap content-center items-baseline justify-center gap-x-[2.6cqw] gap-y-[0.8cqw] pb-[3cqw]">
        {scene.words.map((w, i) =>
          c[i] === 0 ? null : (
            <li
              key={w}
              className="font-display animate-grow leading-none transition-[font-size] duration-500 ease-[var(--ease-spring)]"
              style={{ fontSize: u(2.2 + (c[i] / max) * 6.2), color: `var(--topic-ink-${i % 8})` }}
            >
              {w}
            </li>
          ),
        )}
      </ul>
    );
  }
  if (scene.kind !== "tree") return null;
  const art = tree("wide");
  const size = art.leafSize(scene.leaves.length);
  const W = 64; // the tree's width in cqw
  const len = (share: number) => u(Math.round(share * W * 100) / 100);
  return (
    <div className="relative mx-auto -mt-[1cqw]" style={{ width: u(W), height: u(W * art.aspect) }}>
      <div className="absolute inset-0 overflow-hidden rounded-[0.8cqw]">
        <TreeArt art={art} w={400} h={400 * art.aspect} />
      </div>
      {scene.leaves.slice(0, scene.seed + shown).map((l, i) => {
        const leaf = art.leaf(i);
        return (
          <span
            key={l.text}
            className="animate-grow absolute flex items-center justify-center text-center font-bold [overflow-wrap:normal]"
            style={{ ...leafStyle(leaf, size, len), animationDelay: shown === 0 && scene.seed > 3 ? `${i * 90}ms` : undefined }}
          >
            <LeafShape color={LEAVES[i % LEAVES.length]} flip={leaf.side === -1} />
            <span className="relative">{l.text}</span>
          </span>
        );
      })}
    </div>
  );
}

/** A burst of the design's own colours from the right answer of a quiz. */
const BITS = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2 + (i % 2) * 0.2;
  const d = 12 + (i % 3) * 6;
  return { x: Math.round(Math.cos(a) * d * 10) / 10, y: Math.round(Math.sin(a) * d * 0.7 * 10) / 10, c: i % 8, r: (i * 47) % 360 };
});
function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
      {BITS.map((b, i) => (
        <span
          key={i}
          className="room-burst absolute h-[1.7cqw] w-[0.9cqw] rounded-[0.25cqw] ring-1 ring-black/20"
          style={{ background: b.c % 3 === 0 ? "var(--color-white)" : `var(--topic-${b.c})`, "--bx": u(b.x), "--by": u(b.y), "--br": `${b.r}deg`, animationDelay: `${(i % 4) * 30}ms` } as CSSProperties}
        />
      ))}
    </span>
  );
}

// The hero's screen is 82 of the picture's 100 units wide. A room's screen fills its own box, so its picture is
// 100/82 of the box: the units then come out the same, and the rest of the picture (no phones here) is clipped.
const SCREEN_W = 82;
const SCREEN_H = 51.25;

/** A room's screen, every answer in, in its own design: one picture, named for screen readers. */
export function RoomScreen({ scene }: { scene: Scene }) {
  return (
    <div
      role="img"
      aria-label={`A big screen showing "${scene.question}" in the ${scene.kindLabel === "Team activity" ? "tree" : scene.kindLabel.toLowerCase()} view`}
      className="relative w-full overflow-clip rounded-[1.4%/2.2%] bg-black p-[0.7%] shadow-2xl shadow-black/60 ring-1 ring-white/15"
      style={{ aspectRatio: `${SCREEN_W} / ${SCREEN_H}` }}
    >
      <div className="relative h-full overflow-clip rounded-[1%/1.6%]">
        <div className="@container absolute top-0 left-0" style={{ width: `${(100 / SCREEN_W) * 100}%` }}>
          <div className="relative" style={{ width: u(SCREEN_W), height: u(SCREEN_H) }}>
            <ScreenLayer scene={scene} shown={steps(scene)} people={peopleIn(scene, steps(scene))} />
          </div>
        </div>
      </div>
    </div>
  );
}
