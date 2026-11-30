"use client";

// The home page's hook: the room, live. A big screen in a real slide design, two phones answering beside it,
// and each answer flying up to the screen. Every few seconds it moves on to another design and another kind of
// question. Colours and headline fonts come from the designs themselves (lib/themes.ts), so it shows what a
// presentation really looks like. Sized in container units: it scales like a picture and the page stays static.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { getTheme, themeStyle } from "@/lib/themes";
import { useReorderGlide } from "@/components/useReorderGlide";
import { ScreenLayer, peopleIn, steps, u, fs, type Ask, type Choice, type Cloud } from "./RoomScreen";

/** The hero cycles through the everyday question types; the tree lives with team meetings further down. */
export type Scene = Choice | Cloud | Ask;

// Pretend codes (never a real one: real codes have no 0, 1, i, l or o; components/home/RoomScreen.tsx)
export const SCENES: Scene[] = [
  {
    id: "retro",
    theme: "paper",
    kind: "poll",
    kindLabel: "Pick one",
    question: "What should we fix first?",
    code: "demo01",
    options: ["Flaky tests", "Long standups", "Onboarding docs", "Slow reviews"],
    seed: [5, 3, 2, 4],
    script: [0, 3, 0, 1, 0, 3, 2, 0],
  },
  {
    id: "speaker",
    theme: "harbour",
    kind: "qa",
    kindLabel: "Audience Q&A",
    question: "Questions for the speaker",
    code: "demo02",
    questions: ["Will the slides be shared?", "How did you start?", "What tools do you use?", "Any advice for beginners?"],
    seed: [4, 3, 2, 1],
    script: [3, 1, 3, 3, 1, 3, 1, 3],
  },
  {
    id: "words",
    theme: "pop",
    kind: "words",
    kindLabel: "Word cloud",
    question: "Today in one word?",
    code: "demo03",
    words: ["Inspiring", "Fun", "Useful", "Busy", "Fresh", "Calm", "Long", "Bold", "Clear", "Fast"],
    seed: [3, 2, 1, 2, 1, 0, 0, 0, 0, 1],
    script: [0, 5, 1, 0, 6, 3, 7, 0, 1, 8],
  },
  {
    id: "quiz",
    theme: "arcade",
    kind: "quiz",
    kindLabel: "Quiz",
    question: "Which planet spins the fastest?",
    code: "demo04",
    options: ["Earth", "Jupiter", "Mars", "Venus"],
    seed: [1, 2, 0, 1],
    script: [1, 0, 1, 1, 3, 1, 2, 1],
    correct: 1,
  },
];

/** Which phone sends answer `i`: they take turns. */
const phoneOf = (i: number) => i % 2;

const TICK = 850; // a new answer this often
const FLIGHT = 1000; // from the phone to the screen, so two can be in the air at once
const HOLD = 3; // ticks to look at the full result before moving on

/** `next`: the next scene's screen is being built underneath (during the hold), so the hand-over only reveals it. */
type State = { scene: number; tap: number; shown: number; from: number | null; next: boolean };

export function LiveRoom() {
  const [state, setState] = useState<State>({ scene: 0, tap: 0, shown: 0, from: null, next: false });
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // Q&A rows slide to their new place as votes re-sort them (reduced motion: they just move)
  const screen = useReorderGlide<HTMLDivElement>({ enter: false });
  const tilt = useRef<HTMLDivElement>(null);
  const hold = useRef(0);

  // runs only on screen, in a visible tab, and not for people who ask for less motion
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let onScreen = false;
    const update = () => setRunning(onScreen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      update();
    });
    if (box.current) io.observe(box.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // on a laptop the picture leans towards the pointer (set straight on the element: no re-render per move)
  useEffect(() => {
    const el = tilt.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.tilt = "";
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
        const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
        el.style.setProperty("--tilt-x", `${(x * 7).toFixed(2)}deg`);
        el.style.setProperty("--tilt-y", `${(-y * 5).toFixed(2)}deg`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      delete el.dataset.tilt;
    };
  }, []);

  // the loop reads the latest state from a ref, so the updates themselves stay pure
  const cur = useRef(state);
  useEffect(() => {
    cur.current = state;
  });
  useEffect(() => {
    if (!running) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const loop = setInterval(() => {
      const s = cur.current;
      if (s.tap < steps(SCENES[s.scene])) {
        const tap = s.tap + 1;
        setState({ ...s, tap });
        timers.push(
          setTimeout(() => setState((t) => (t.scene === s.scene && t.tap >= tap ? { ...t, shown: Math.max(t.shown, tap) } : t)), FLIGHT),
        );
      } else if (hold.current < HOLD) {
        hold.current += 1;
        if (!s.next) setState({ ...s, next: true });
      } else {
        hold.current = 0;
        setState({ scene: (s.scene + 1) % SCENES.length, tap: 0, shown: 0, from: s.scene, next: false });
      }
    }, TICK);
    return () => {
      clearInterval(loop);
      timers.forEach(clearTimeout);
    };
  }, [running]);

  const scene = SCENES[state.scene];
  const style = themeStyle(scene.theme) as CSSProperties;
  const people = peopleIn(scene, state.shown);
  const before = state.from === null ? null : SCENES[state.from];
  const nextScene = SCENES[(state.scene + 1) % SCENES.length];
  const layers = [
    ...(before ? [{ scene: before, shown: steps(before), people: peopleIn(before, steps(before)), z: 1, wipe: false }] : []),
    // z-index only while another screen is there: on its own it stays a plain layer (cheaper to draw every frame)
    { scene, shown: state.shown, people, z: before || state.next ? 2 : undefined, wipe: before !== null },
    ...(state.next && nextScene !== scene ? [{ scene: nextScene, shown: 0, people: peopleIn(nextScene, 0), z: 0, wipe: false }] : []),
  ].sort((a, b) => SCENES.indexOf(a.scene) - SCENES.indexOf(b.scene));
  const inAir = Array.from({ length: Math.max(0, state.tap - state.shown) }, (_, k) => state.shown + k);

  return (
    <div className="min-w-0">
      <div
        ref={box}
        role="img"
        aria-label={`A big screen showing a ${scene.kindLabel.toLowerCase()} question in the ${getTheme(scene.theme).label} design, with answers arriving from people's phones`}
        className="@container relative w-full"
        style={{ aspectRatio: "100 / 74" }}
      >
        {/* the screen's light on the dark page, in the design's colours */}
        <div aria-hidden className="pointer-events-none absolute" style={{ left: u(4), top: u(4), width: u(74), height: u(44) }}>
          <div className="room-glow absolute rounded-full" style={{ ...style, inset: `${u(-8)}`, "--glow": "var(--color-primary)" } as CSSProperties} />
          <div className="room-glow room-glow-2 absolute rounded-full" style={{ ...style, inset: `${u(2)} ${u(-14)} ${u(-16)} ${u(32)}`, "--glow": "var(--topic-2)" } as CSSProperties} />
        </div>

        <div ref={tilt} className="room-tilt absolute inset-0">
          {/* the big screen: the next design sweeps across the one before */}
          <div className="absolute top-0 left-0 rounded-[1.8cqw] bg-black p-[0.6cqw] shadow-2xl shadow-black/60 ring-1 ring-white/15" style={{ width: u(82), height: u(51.25) }}>
            <div ref={screen} className="relative h-full overflow-hidden rounded-[1.3cqw]">
              {/* Each screen keeps its key from being built underneath to being shown, so it's never built twice;
                  the order in the page stays fixed and the stacking comes from z-index. The one built underneath is
                  invisible (laid out, not painted), so it costs nothing per frame while the result is held. */}
              {layers.map((l) => (
                <ScreenLayer
                  key={l.scene.id}
                  className={l.wipe ? "room-wipe" : l.z === 0 ? "invisible" : ""}
                  z={l.z}
                  onAnimationEnd={
                    l.wipe
                      ? (e) => {
                          if (e.target === e.currentTarget) setState((t) => ({ ...t, from: null }));
                        }
                      : undefined
                  }
                  scene={l.scene}
                  shown={l.shown}
                  people={l.people}
                />
              ))}
            </div>
          </div>

          {/* phones */}
          <Phone scene={scene} slot={0} tap={state.tap} pos={{ left: u(77), top: u(17), width: u(21.5), height: u(43) }} />
          <Phone scene={scene} slot={1} tap={state.tap} pos={{ left: u(3.5), top: u(44), width: u(15), height: u(30) }} />

          {/* answers in flight, from the phone that sent each up to the screen, and the ping where the last one landed */}
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            {inAir.map((i) => (
              <Flight key={`${scene.id}-${i}`} scene={scene} index={i} />
            ))}
            {state.shown > 0 && <Ping key={`${scene.id}-ping-${state.shown}`} index={state.shown - 1} />}
          </div>
        </div>

      </div>

    </div>
  );
}

/** A phone: the voter's screen in the same design, showing the answer it sent last. */
function Phone({ scene, slot, tap, pos }: { scene: Scene; slot: number; tap: number; pos: CSSProperties }) {
  // the latest answer this phone has sent, and whether it's the one being sent right now
  let mine = -1;
  for (let i = tap - 1; i >= 0; i--) if (phoneOf(i) === slot) { mine = i; break; }
  const now = mine >= 0 && mine === tap - 1;
  return (
    <div className="room-depth absolute" style={pos}>
    <div className="room-float h-full rounded-[2.6cqw] bg-black p-[0.6cqw] shadow-xl shadow-black/50 ring-1 ring-white/15" style={{ animationDelay: `${slot * -2.2}s` }}>
      <div className="room-screen flex h-full flex-col overflow-hidden rounded-[2cqw] bg-canvas text-ink" style={{ ...(themeStyle(scene.theme) as CSSProperties), padding: u(1.3) }}>
        <div key={scene.id} className="animate-fade flex h-full flex-col">
          <span className="mx-auto mb-[1cqw] h-[0.5cqw] w-[4cqw] rounded-full bg-line-strong" />
          <p className="font-display leading-[1.1]" style={fs(slot ? 1.25 : 1.55)}>
            {scene.question}
          </p>
          <div className="mt-[1.1cqw] min-h-0 flex-1">
            <PhoneBody scene={scene} index={mine} now={now} small={slot === 1} />
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}

function PhoneBody({ scene, index, now, small }: { scene: Scene; index: number; now: boolean; small: boolean }) {
  const text = small ? 1.05 : 1.3;
  if (scene.kind === "poll" || scene.kind === "quiz") {
    const choice = index >= 0 ? scene.script[index] : -1;
    const quiz = scene.kind === "quiz";
    return (
      <ul className={quiz ? "grid grid-cols-2 gap-[0.7cqw]" : "flex flex-col gap-[0.7cqw]"}>
        {scene.options.map((o, i) => {
          const on = i === choice;
          return (
            <li
              key={o}
              className={`relative overflow-hidden rounded-[0.7cqw] border transition-all duration-300 ${quiz ? "flex aspect-square items-center justify-center text-center" : ""} ${
                on ? "border-ink" : "border-line"
              } ${on && now ? "scale-[1.04]" : ""}`}
              style={{
                ...fs(text),
                padding: quiz ? undefined : `${u(0.75)} ${u(0.9)}`,
                background: quiz ? `var(--topic-${i})` : on ? "var(--color-primary)" : "var(--color-white)",
                color: quiz ? "var(--color-canvas)" : on ? "var(--color-white)" : "var(--color-ink)",
                opacity: quiz && choice >= 0 && !on ? 0.4 : 1,
              }}
            >
              {on && now && <Tap key={index} />}
              <span className="relative">{o}</span>
            </li>
          );
        })}
      </ul>
    );
  }
  if (scene.kind === "words") {
    const word = index >= 0 ? scene.words[scene.script[index]] : "";
    return (
      <div className="flex flex-col gap-[0.8cqw]">
        <div className="rounded-[0.7cqw] border border-line-strong bg-white" style={{ ...fs(text + 0.2), padding: `${u(0.8)} ${u(0.9)}` }}>
          {word || <span className="text-muted-soft">A word</span>}
          {now && <span className="ml-px inline-block h-[1.3cqw] w-px animate-pulse bg-ink align-middle" />}
        </div>
        <span className={`relative overflow-hidden rounded-[0.7cqw] bg-primary text-center text-white transition-transform duration-300 ${now ? "scale-[1.04]" : ""}`} style={{ ...fs(text), padding: u(0.7) }}>
          {now && <Tap key={index} />}
          <span className="relative">Send</span>
        </span>
      </div>
    );
  }
  if (scene.kind !== "qa") return null;
  // Audience Q&A: the phone's list of questions, the one it just voted for lit up
  const voted = index >= 0 ? scene.script[index] : -1;
  return (
    <ul className="flex flex-col gap-[0.7cqw]">
      {scene.questions.slice(0, small ? 3 : 4).map((q, i) => {
        const on = i === voted;
        return (
          <li
            key={q}
            className={`relative flex items-center gap-[0.7cqw] overflow-hidden rounded-[0.7cqw] border transition-transform duration-300 ${on ? "border-primary" : "border-line"} ${on && now ? "scale-[1.04]" : ""}`}
            style={{ ...fs(text - 0.1), padding: `${u(0.6)} ${u(0.7)}`, background: "var(--color-white)" }}
          >
            {on && now && <Tap key={index} />}
            <span
              className={`relative flex shrink-0 items-center justify-center rounded-[0.4cqw] ${on ? "bg-primary text-white" : "bg-line-soft text-ink"}`}
              style={{ width: u(small ? 2 : 2.4), height: u(small ? 2 : 2.4) }}
            >
              <svg aria-hidden viewBox="0 0 16 16" className="h-[55%] w-[55%]" fill="currentColor">
                <path d="M8 3.5 14 11H2z" />
              </svg>
            </span>
            <span className="relative leading-[1.15]">{q}</span>
          </li>
        );
      })}
    </ul>
  );
}

// Where an answer leaves its phone, and how far it travels to the screen (cqw)
const FROM = [
  { x: 80, y: 27, dx: -24, dy: -6 },
  { x: 11, y: 48, dx: 18, dy: -18 },
];

function Flight({ scene, index }: { scene: Scene; index: number }) {
  const from = FROM[phoneOf(index)];
  const colour = themeStyle(scene.theme)[`--topic-${scene.script[index] % 8}`];
  return (
    <span
      className="room-fly absolute rounded-full ring-2 ring-white/80"
      style={
        {
          left: u(from.x),
          top: u(from.y),
          width: u(2),
          height: u(2),
          background: colour,
          color: colour,
          "--dx": u(from.dx),
          "--dy": u(from.dy),
          animationDuration: `${FLIGHT}ms`,
        } as CSSProperties
      }
    />
  );
}

/** A ring where an answer lands on the screen. */
function Ping({ index }: { index: number }) {
  const from = FROM[phoneOf(index)];
  return (
    <span
      className="room-ping absolute rounded-full border-2 border-white/80"
      style={{ left: u(from.x + from.dx - 1), top: u(from.y + from.dy - 1), width: u(4), height: u(4) }}
    />
  );
}

/** A ripple from where a phone was tapped. */
function Tap() {
  return <span aria-hidden className="room-tap absolute top-1/2 left-1/2 aspect-square w-[140%] rounded-full bg-white/45" />;
}
