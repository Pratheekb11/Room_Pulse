"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { topicColor } from "@/lib/colors";
import { cellKey } from "@/lib/stats";
import { groupByFocus } from "@/lib/focus";
import { getVoterId, readJSON, writeJSON } from "@/lib/storage";
import { endedKey, lockable, lockedStep, readLocked } from "@/lib/finish-lock";
import type { LiveQuiz, QuestionKind, SessionPayload, TopicItem } from "@/lib/types";
import { isPlayful } from "@/lib/themes";
import { ScorePill, StepIntro, StepNav, VoterHeader, VoterProgress } from "./VoterChrome";
import { canGo, followRange } from "@/lib/follow";
import { VoteQueue, type SaveStatus } from "@/lib/vote-queue";
import { Confetti } from "./Confetti";
import { ThankYou } from "./vote/ThankYou";
import { CenteredMessage, LoadingScreen } from "./StatusScreens";
import { TopicCard } from "./TopicCard";
import { PollCard } from "./PollCard";
import { WordsCard } from "./WordsCard";
import { MultiCard } from "./vote/MultiCard";
import { NumberCard } from "./vote/NumberCard";
import { RankCard } from "./vote/RankCard";
import { TextCard } from "./vote/TextCard";
import { QaCard } from "./vote/QaCard";
import { QuizCard } from "./vote/QuizCard";
import { clockOffset } from "@/lib/quiz";
import { useSession } from "./useSession";
import { useClientValue } from "./useClientValue";
import { useDocumentTheme } from "./useDocumentTheme";
import { RaisePoint } from "./vote/RaisePoint";
import { charactersFor } from "@/lib/decor";
import { leafKey, leafLimit, MAX_AUTHOR, MAX_LEAVES_LIMIT, parseLeafKey } from "@/lib/boards";
import { BoardCard } from "./vote/BoardCard";
import { NameGate } from "./vote/NameGate";
import { privacyLine } from "@/lib/names";

/** The save state to show for a board: the most worrying of its leaves'. */
function leafStatus(statuses: Record<string, SaveStatus>, focusId: string): SaveStatus | undefined {
  const all = Array.from({ length: MAX_LEAVES_LIMIT }, (_, i) => statuses[leafKey(focusId, i)]);
  return (["closed", "error", "retrying", "saving", "saved"] as const).find((s) => all.includes(s));
}

/** The stored name to sign board answers with, or null for none. */
const signedName = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, MAX_AUTHOR) : null);

export function VoteApp({ code, initial = null }: { code: string; initial?: SessionPayload | null }) {
  // Set when the status poll sees the presenter changed the questions; reloads them.
  const [revision, setRevision] = useState<number | undefined>(undefined);
  const state = useSession(code, revision, initial);
  // The ballot reads saved answers from this phone's storage, so it renders only in the browser.
  const inBrowser = useClientValue(() => true);
  useDocumentTheme(state.kind === "ready" ? state.data.session.theme : undefined);
  if (state.kind === "loading" || !inBrowser) return <LoadingScreen label="Loading questions" />;
  if (state.kind === "not_found")
    return <CenteredMessage title="We can't find that code" body={`There's no presentation with the code “${code}”. Check the code on the screen and try again.`} />;
  if (state.kind === "error")
    return <CenteredMessage title="No connection" body="Check your internet. We'll keep trying on our own." link={false} />;
  // A new revision remounts the ballot: answers live in storage, so they carry over to the new questions.
  return <Ballot key={state.data.session.revision} code={code} data={state.data} onRevision={setRevision} />;
}

/**
 * How often a phone checks the presentation's status (open, Follow me, shared results…). Every 2 s, so a
 * presenter turning Follow me on reaches every phone in 2–3 s (it was 10 s). The status answer is cached
 * for 1 s, so the database sees about one check a second per presentation however many phones there are.
 */
const STATUS_POLL_MS = 2_000;
/** With quiz questions, phones check more often so a started question reaches them within ~2 seconds. */
const QUIZ_POLL_MS = 1_500;

/**
 * poll: chosen option id · words: list of words · multi: picked option ids ·
 * rank: option ids, first place first · number: the number · text: the answer
 */
type Answer = string | string[] | number;

type Step =
  | { kind: "rating"; gi: number; item: TopicItem; index: number }
  | { kind: Exclude<QuestionKind, "rating">; gi: number };

function Ballot({ code, data, onRevision }: { code: string; data: SessionPayload; onRevision: (revision: number) => void }) {
  const { session, topics, criteria } = data;
  const ratingsKey = `liverate:ratings:${code}`;
  const pendingKey = `liverate:pending:${code}`;
  const answersKey = `liverate:answers:${code}`;
  const answersPendingKey = `liverate:answers-pending:${code}`;
  // Team activities: the name this person signs their leaves, notes and stars with (one for the presentation).
  const authorKey = `liverate:author:${code}`;

  const groups = useMemo(() => groupByFocus(data.focusTopics ?? [], topics), [data.focusTopics, topics]);

  // Only valid keys for this session, so stale storage can't inflate progress or send junk.
  const validKeys = useMemo(() => {
    const s = new Set<string>();
    for (const g of groups) if (g.kind === "rating") for (const t of g.topics) for (const c of criteria) s.add(cellKey(t.item.id, c.id));
    return s;
  }, [groups, criteria]);
  const byFocus = useMemo(() => new Map(groups.filter((g) => g.kind !== "rating").map((g) => [g.focus.id, g])), [groups]);
  const validAnswer = useMemo(() => {
    return (focusId: string, v: unknown): v is Answer => {
      const g = byFocus.get(focusId);
      if (!g) return false;
      const isOption = (id: unknown) => g.topics.some((t) => t.item.id === id);
      switch (g.kind) {
        case "poll":
          return typeof v === "string" && isOption(v);
        case "multi":
          return Array.isArray(v) && v.length <= (g.maxPicks ?? g.topics.length) && v.every(isOption);
        case "rank":
          return Array.isArray(v) && v.length === g.topics.length && new Set(v).size === v.length && v.every(isOption);
        case "number":
          return typeof v === "number" && v >= (g.min ?? 0) && v <= (g.max ?? 100);
        case "text":
          // board questions keep each person's leaves by slot ("" = empty)
          return g.board ? Array.isArray(v) && v.length <= MAX_LEAVES_LIMIT && v.every((t) => typeof t === "string") : typeof v === "string" && v.length > 0;
        case "qa":
          return false; // Q&A keeps its own state (QaCard)
        case "quiz":
          return typeof v === "string" && isOption(v);
        default:
          return Array.isArray(v) && v.length <= 3 && v.every((w) => typeof w === "string");
      }
    };
  }, [byFocus]);

  const [ratings, setRatings] = useState<Record<string, number>>(() => {
    const stored = readJSON<Record<string, number>>(ratingsKey, {});
    return Object.fromEntries(
      Object.entries(stored).filter(([k, v]) => validKeys.has(k) && Number.isInteger(v) && v >= 1 && v <= session.scaleMax),
    );
  });
  const [answers, setAnswers] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(Object.entries(readJSON<Record<string, unknown>>(answersKey, {})).filter(([k, v]) => validAnswer(k, v))) as Record<
      string,
      Answer
    >,
  );
  const [statuses, setStatuses] = useState<Record<string, SaveStatus>>({});
  const [author, setAuthor] = useState(() => {
    const v = readJSON<unknown>(authorKey, "");
    return signedName(v) ?? "";
  });
  // Word clouds count as done at 3 answers, or when the voter says "that's all".
  const finishedKey = `liverate:finished:${code}`;
  const [finished, setFinished] = useState<string[]>(() => readJSON<string[]>(finishedKey, []));
  // Still on the ballot although everything is done: following the live Q&A.
  const [reviewing, setReviewing] = useState(false);
  // names on: "Change" opens the name screen again
  const [askName, setAskName] = useState(false);
  const [isOpen, setIsOpen] = useState(session.isOpen);
  // The presenter lets people see live results on their phones.
  const [showResults, setShowResults] = useState(false);
  // The presenter lets people raise open points (things to follow up); learned from the status poll.
  const [canRaise, setCanRaise] = useState(false);
  const resultsHref = showResults ? `/s/${encodeURIComponent(code)}/results` : undefined;

  const onStatus = useCallback(
    (key: string, status: SaveStatus) => setStatuses((s) => (s[key] === status ? s : { ...s, [key]: status })),
    [],
  );

  const [voterId] = useState(() => getVoterId(code));
  const [queue] = useState(
    () =>
      // null = take the rating back ("Clear answer")
      new VoteQueue<number | null>({
        code,
        voterId,
        initialPending: Object.fromEntries(
          Object.entries(readJSON<Record<string, number | null>>(pendingKey, {})).filter(([k]) => validKeys.has(k)),
        ),
        onStatus,
        onClosed: () => setIsOpen(false),
        persistPending: (pending) => writeJSON(pendingKey, pending),
      }),
  );
  const [answerQueue] = useState(
    () =>
      new VoteQueue<Answer | null>({
        code,
        voterId,
        endpoint: "/api/answer",
        toBody: (key, v) => {
          // one leaf of a board: "<question>#<slot>", "" = take it back
          const leaf = parseLeafKey(key);
          if (leaf)
            return typeof v === "string" && v
              ? { kind: "text", focusId: leaf.focusId, slot: leaf.slot, text: v, author: signedName(readJSON<unknown>(authorKey, "")) }
              : { kind: "text", focusId: leaf.focusId, slot: leaf.slot, remove: true };
          const focusId = key;
          // "Clear answer": take this person's answer to the question back
          if (v === null) return { kind: "clear", focusId };
          const kind = byFocus.get(focusId)?.kind;
          // names on (team activities): every answer carries the person's name
          const named = session.named ? { author: signedName(readJSON<unknown>(authorKey, "")) } : {};
          if (kind === "poll") return { kind, focusId, topicId: v, ...named };
          if (kind === "multi" || kind === "rank") return { kind, focusId, topicIds: v, ...named };
          if (kind === "number") return { kind, focusId, value: v, ...named };
          if (kind === "text") return { kind, focusId, text: v, ...named };
          return { kind: "words", focusId, words: v, ...named };
        },
        initialPending: Object.fromEntries(
          Object.entries(readJSON<Record<string, unknown>>(answersPendingKey, {})).filter(([k, v]) => {
            const leaf = parseLeafKey(k);
            return leaf ? Boolean(byFocus.get(leaf.focusId)?.board) && typeof v === "string" : v === null ? byFocus.has(k) : validAnswer(k, v);
          }),
        ) as Record<string, Answer | null>,
        onStatus,
        onClosed: () => setIsOpen(false),
        persistPending: (pending) => writeJSON(answersPendingKey, pending),
      }),
  );

  useEffect(() => {
    for (const q of [queue, answerQueue] as const) {
      q.setOpen(session.isOpen);
      q.start();
    }
    return () => {
      queue.stop();
      answerQueue.stop();
    };
  }, [queue, answerQueue, session.isOpen]);

  useEffect(() => {
    queue.setOpen(isOpen);
    answerQueue.setOpen(isOpen);
  }, [queue, answerQueue, isOpen]);

  // Quiz: the question running now, and server minus phone time.
  const hasQuiz = groups.some((g) => g.kind === "quiz");
  // Points, combos and "Level complete!" only in a quiz or a playful design; a retro stays calm.
  const game = isPlayful(session.theme, groups.map((g) => g.kind));
  const [liveQuiz, setLiveQuiz] = useState<LiveQuiz | null>(null);
  const [quizOffset, setQuizOffset] = useState(0);
  // "Follow me": the question the presenter is on (null = off); phones poll quickly while it's on.
  const [follow, setFollow] = useState<string | null>(null);
  const following = follow !== null;
  const lastFollow = useRef<string | null>(null);
  const onFollow = useRef<(follow: string | null) => void>(() => {});

  // Poll open/closed state while the tab is visible (served from the CDN cache).
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const check = async () => {
      try {
        const res = await fetch(`/api/session/${encodeURIComponent(code)}/status`, { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as { isOpen: boolean; revision?: number; showResults?: boolean; openPoints?: boolean; quiz?: LiveQuiz | null; follow?: string | null };
        setIsOpen(body.isOpen);
        setShowResults(body.showResults === true);
        setCanRaise(body.openPoints === true);
        setFollow(body.follow ?? null);
        onFollow.current(body.follow ?? null);
        if (body.quiz !== undefined) {
          setLiveQuiz((prev) => (JSON.stringify(prev) === JSON.stringify(body.quiz) ? prev : (body.quiz ?? null)));
          if (body.quiz) setQuizOffset(clockOffset(body.quiz.now, Date.now()));
        }
        if (typeof body.revision === "number" && body.revision !== session.revision) onRevision(body.revision);
      } catch {
        /* offline: try again next tick */
      }
    };
    const startPolling = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(check, hasQuiz || following ? QUIZ_POLL_MS : STATUS_POLL_MS);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void check();
        startPolling();
      } else if (timer) {
        clearInterval(timer);
        timer = undefined;
      }
    };
    if (document.visibilityState === "visible") {
      void check();
      startPolling();
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [code, session.revision, onRevision, hasQuiz, following]);

  // ---- steps: one screen per rated topic, one per poll, one per word cloud
  const steps: Step[] = useMemo(
    () =>
      groups.flatMap((g, gi): Step[] =>
        g.kind === "rating" ? g.topics.map((t) => ({ kind: "rating", gi, item: t.item, index: t.index })) : [{ kind: g.kind, gi }],
      ),
    [groups],
  );

  const stepDone = useCallback(
    (step: Step, r: Record<string, number>, a: Record<string, Answer>) => {
      if (step.kind === "rating") return criteria.every((c) => r[cellKey(step.item.id, c.id)] !== undefined);
      const g = groups[step.gi];
      const v = a[g.focus.id];
      switch (step.kind) {
        case "poll":
          return typeof v === "string";
        case "text":
          // a board takes several leaves: done at the most allowed, or when the person says they're done
          return g.board
            ? Array.isArray(v) && (v.filter((t) => t).length >= leafLimit(g) || (v.some((t) => t) && finished.includes(g.focus.id)))
            : typeof v === "string";
        case "number":
          return typeof v === "number";
        case "rank":
          return Array.isArray(v) && v.length === g.topics.length;
        case "multi":
          // done once the limit is reached, or when the voter says they're done
          return Array.isArray(v) && v.length > 0 && (v.length >= (g.maxPicks ?? g.topics.length) || finished.includes(g.focus.id));
        case "qa":
          // done once they ask, upvote or skip
          return finished.includes(g.focus.id);
        case "quiz":
          // done once answered, or once its time is up
          return typeof v === "string" || finished.includes(g.focus.id);
        default:
          return Array.isArray(v) && (v.length >= 3 || (v.length > 0 && finished.includes(g.focus.id)));
      }
    },
    [criteria, groups, finished],
  );

  const unitsTotal = validKeys.size + steps.filter((s) => s.kind !== "rating").length;
  const unitsDone =
    Object.keys(ratings).length + steps.filter((s) => s.kind !== "rating" && stepDone(s, ratings, answers)).length;
  const complete = unitsTotal > 0 && unitsDone === unitsTotal;
  // Finishing is final (lib/finish-lock.ts): Finish locks what's answered; remembered on this phone.
  const [lockedIds, setLockedIds] = useState<string[]>(() => readLocked(readJSON<unknown>(endedKey(code), [])));
  const stepId = useCallback((s: Step) => (s.kind === "rating" ? s.item.id : groups[s.gi].focus.id), [groups]);
  const finishedAll = complete && steps.every((s) => !lockable(s.kind) || lockedIds.includes(stepId(s)));
  const points = unitsDone * 10;

  const [current, setCurrent] = useState(() => {
    const i = steps.findIndex((s) => !stepDone(s, ratings, answers));
    return i === -1 ? 0 : i;
  });
  const [direction, setDirection] = useState<1 | -1>(1);
  const [levelUp, setLevelUp] = useState<string | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelAdvance = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = null;
  };
  useEffect(() => cancelAdvance, []);

  /** Move to a step, wherever it is: the presenter's Follow me jump and a quiz start use this. */
  const moveTo = useCallback(
    (i: number) => {
      cancelAdvance();
      setCurrent((c) => {
        setDirection(i >= c ? 1 : -1);
        return Math.max(0, Math.min(steps.length - 1, i));
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [steps.length],
  );
  // "Follow me" locks the phone to the presenter's question (every item of a Score items question).
  const followGi = follow ? groups.findIndex((g) => g.focus.id === follow) : -1;
  const pin = useMemo(() => (followGi === -1 ? null : followRange(steps.map((st) => st.gi), followGi)), [steps, followGi]);
  const pinned = pin !== null;
  /** Everything the person does (Back / Next, the question list, moving on after an answer): only inside the presenter's question while following. */
  const goTo = useCallback(
    (i: number) => {
      if (canGo(i, pin)) moveTo(i);
    },
    [moveTo, pin],
  );

  /** After a step is finished: celebrate a finished focus topic, then move to the next open step. */
  const afterChange = useCallback(
    (stepIndex: number, r: Record<string, number>, a: Record<string, Answer>, wasDone: boolean, autoAdvance: boolean) => {
      const step = steps[stepIndex];
      if (wasDone || !stepDone(step, r, a)) return;
      const gi = step.gi;
      if (groups.length > 1 && steps.every((s) => s.gi !== gi || stepDone(s, r, a))) {
        setLevelUp(groups[gi].focus.name);
        setTimeout(() => setLevelUp(null), 1800);
      }
      if (!autoAdvance) return;
      const next = steps.findIndex((s, i) => i > stepIndex && !stepDone(s, r, a));
      const target = next !== -1 ? next : steps.findIndex((s) => !stepDone(s, r, a));
      if (target !== -1) {
        cancelAdvance();
        advanceTimer.current = setTimeout(() => goTo(target), 700);
      }
    },
    [steps, stepDone, groups, goTo],
  );

  // Reward loop: "+10" floats up on every answer; quick answers build a combo.
  const lastAnswerAt = useRef(0);
  const [combo, setCombo] = useState(0);
  const [plus, setPlus] = useState(0);
  const reward = useCallback(() => {
    const now = Date.now();
    setCombo((c) => (now - lastAnswerAt.current < 4000 ? c + 1 : 1));
    lastAnswerAt.current = now;
    setPlus((n) => n + 1);
  }, []);

  const onRate = useCallback(
    (topicId: string, criterionId: string, score: number) => {
      if (ratings[cellKey(topicId, criterionId)] === undefined) reward();
      const key = cellKey(topicId, criterionId);
      const next = { ...ratings, [key]: score };
      const i = steps.findIndex((s) => s.kind === "rating" && s.item.id === topicId);
      const wasDone = stepDone(steps[i], ratings, answers);
      setRatings(next);
      writeJSON(ratingsKey, next);
      queue.set(key, score);
      afterChange(i, next, answers, wasDone, true);
    },
    [ratings, answers, steps, stepDone, ratingsKey, queue, afterChange, reward],
  );

  const onAnswer = useCallback(
    (gi: number, value: Answer) => {
      const focusId = groups[gi].focus.id;
      if (answers[focusId] === undefined) reward();
      const next = { ...answers, [focusId]: value };
      const i = steps.findIndex((s) => s.kind !== "rating" && s.gi === gi);
      const wasDone = stepDone(steps[i], ratings, answers);
      setAnswers(next);
      writeJSON(answersKey, next);
      answerQueue.set(focusId, value);
      // Most questions move on once answered; word clouds wait so people can add more answers.
      afterChange(i, ratings, next, wasDone, steps[i].kind !== "words");
    },
    [answers, ratings, groups, steps, stepDone, answersKey, answerQueue, afterChange, reward],
  );

  /** A team activity's board: add, change ("text") or take back ("") one of this person's leaves. */
  const onLeaf = useCallback(
    (gi: number, slot: number, text: string) => {
      const focusId = groups[gi].focus.id;
      const had = Array.isArray(answers[focusId]) ? (answers[focusId] as string[]) : [];
      if (text && !had.some((t) => t)) reward();
      const leaves = Array.from({ length: Math.max(leafLimit(groups[gi]), had.length) }, (_, i) => (i === slot ? text : (had[i] ?? "")));
      const next = { ...answers, [focusId]: leaves };
      const i = steps.findIndex((s) => s.kind !== "rating" && s.gi === gi);
      const wasDone = stepDone(steps[i], ratings, answers);
      setAnswers(next);
      writeJSON(answersKey, next);
      answerQueue.set(leafKey(focusId, slot), text);
      // people add several leaves, so stay on the board (Next moves on)
      afterChange(i, ratings, next, wasDone, false);
    },
    [answers, ratings, groups, steps, stepDone, answersKey, answerQueue, afterChange, reward],
  );

  /** "That's all from me" on a word cloud, or "Done" on a pick-several question. */
  const onFinish = useCallback(
    (gi: number) => {
      const focusId = groups[gi].focus.id;
      const i = steps.findIndex((s) => s.kind !== "rating" && s.gi === gi);
      const wasDone = stepDone(steps[i], ratings, answers);
      const next = [...new Set([...finished, focusId])];
      setFinished(next);
      writeJSON(finishedKey, next);
      // stepDone reads `finished`, so evaluate the next step with the updated list.
      const v = answers[focusId];
      if (!wasDone && Array.isArray(v) && v.length > 0) {
        const target = steps.findIndex((s, j) => j !== i && !stepDone(s, ratings, answers) && !((s.kind === "words" || s.kind === "multi") && next.includes(groups[s.gi].focus.id)));
        if (target !== -1) {
          cancelAdvance();
          advanceTimer.current = setTimeout(() => goTo(target), 450);
        }
      }
    },
    [groups, steps, stepDone, ratings, answers, finished, finishedKey, goTo],
  );

  /**
   * Q&A: the voter asked, upvoted (stay = true: keep showing the live list even if that was the
   * last step) or skipped (stay = false: on to the thank-you screen if everything is done).
   */
  const onTookPart = useCallback(
    (gi: number, stay: boolean) => {
      const focusId = groups[gi].focus.id;
      if (stay) setReviewing(true);
      if (finished.includes(focusId)) return;
      reward();
      const next = [...finished, focusId];
      setFinished(next);
      writeJSON(finishedKey, next);
    },
    [groups, finished, finishedKey, reward],
  );

  /** Something to clear on this step (a score, a pick, words, leaves…). */
  const hasAnswer = (s: Step): boolean => {
    if (s.kind === "rating") return criteria.some((c) => ratings[cellKey(s.item.id, c.id)] !== undefined);
    const v = answers[groups[s.gi].focus.id];
    return v !== undefined && (!Array.isArray(v) || v.some((x) => x));
  };

  // "Clear answer": take this step's answer back, here and on the server. Bumped to start the card afresh.
  const [clears, setClears] = useState(0);
  const onClear = (i: number) => {
    const s = steps[i];
    cancelAdvance();
    if (s.kind === "rating") {
      const next = { ...ratings };
      for (const c of criteria) {
        const key = cellKey(s.item.id, c.id);
        if (next[key] === undefined) continue;
        delete next[key];
        queue.set(key, null);
      }
      setRatings(next);
      writeJSON(ratingsKey, next);
    } else {
      const g = groups[s.gi];
      const focusId = g.focus.id;
      const v = answers[focusId];
      // a board: take each leaf back (each leaf saves on its own); anything else: one clear for the question
      if (g.board && Array.isArray(v)) v.forEach((t, slot) => t && answerQueue.set(leafKey(focusId, slot), ""));
      else answerQueue.set(focusId, null);
      const next = { ...answers };
      delete next[focusId];
      setAnswers(next);
      writeJSON(answersKey, next);
      if (finished.includes(focusId)) {
        const f = finished.filter((x) => x !== focusId);
        setFinished(f);
        writeJSON(finishedKey, f);
      }
    }
    setClears((n) => n + 1);
  };

  /** Finish: lock every question answered so far (lib/finish-lock.ts), then the thank-you screen. */
  const finishAll = () => {
    const ids = [...new Set([...lockedIds, ...steps.filter((s) => lockable(s.kind) && stepDone(s, ratings, answers)).map(stepId)])];
    setLockedIds(ids);
    writeJSON(endedKey(code), ids);
    setReviewing(false);
  };

  const qaStep = steps.findIndex((s) => s.kind === "qa");

  /** Quiz: answer locked in on the server (no queue: a quiz answer is one-shot and timed). */
  const onQuizAnswer = useCallback(
    (gi: number, topicId: string) => {
      const focusId = groups[gi].focus.id;
      reward();
      const next = { ...answers, [focusId]: topicId };
      setAnswers(next);
      writeJSON(answersKey, next);
    },
    [groups, answers, answersKey, reward],
  );
  /** Quiz: time is up for this question. */
  const onQuizOver = useCallback(
    (focusId: string) => {
      setFinished((f) => {
        if (f.includes(focusId)) return f;
        const next = [...f, focusId];
        writeJSON(finishedKey, next);
        return next;
      });
    },
    [finishedKey],
  );

  // When the presenter starts a quiz question, every phone jumps to it (even from the thank-you screen).
  const liveStart = liveQuiz ? `${liveQuiz.focusId}@${liveQuiz.startedAt}` : null;
  const lastStart = useRef<string | null>(null);
  useEffect(() => {
    if (!liveQuiz || liveStart === lastStart.current) return;
    const first = lastStart.current === null;
    lastStart.current = liveStart;
    const i = steps.findIndex((s) => s.kind === "quiz" && groups[s.gi].focus.id === liveQuiz.focusId);
    // on page load, only jump if the question is still running
    if (i === -1 || (first && liveQuiz.correctTopicId !== null)) return;
    setReviewing(true);
    moveTo(i);
  }, [liveQuiz, liveStart, steps, groups, moveTo]);

  // "Follow me": jump to the presenter's question when it changes; in between, people move around freely.
  // Runs from the status poll (below), so the jump answers the presenter's move, not a render.
  useEffect(() => {
    onFollow.current = (follow) => {
      if (!follow) lastFollow.current = null;
      if (!follow || follow === lastFollow.current) return;
      const gi = groups.findIndex((g) => g.focus.id === follow);
      const i = steps.findIndex((s) => s.gi === gi);
      if (gi === -1 || i === -1) return; // a question this phone doesn't have yet: try again on the next poll
      lastFollow.current = follow;
      setReviewing(true);
      moveTo(i);
    };
  });

  // Confetti only when the voter finishes during this visit, not on reload.
  const wasComplete = useRef(finishedAll);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (finishedAll && !wasComplete.current) {
      setCelebrate(true);
      const t = setTimeout(() => setCelebrate(false), 2400);
      wasComplete.current = true;
      return () => clearTimeout(t);
    }
    wasComplete.current = finishedAll;
  }, [finishedAll]);

  const here = steps[current];
  const group = here ? groups[here.gi] : null;
  const chips = groups.map((g, gi) => {
    const own = steps.filter((s) => s.gi === gi);
    const doneHere = own.filter((s) => stepDone(s, ratings, answers)).length;
    return {
      key: g.focus.id || "loose",
      label: g.focus.name,
      active: here?.gi === gi,
      finished: doneHere === own.length,
      progress: own.length > 1 ? `${doneHere}/${own.length}` : undefined,
    };
  });
  const locked = here ? lockedStep(here.kind, stepId(here), lockedIds) : false;
  const canClear = !!here && isOpen && !locked && here.kind !== "qa" && here.kind !== "quiz" && hasAnswer(here);

  if (finishedAll && !reviewing)
    return (
      <ThankYou
        title={session.title}
        doodle={session.decor ? charactersFor(session.theme).screen : undefined}
        statuses={statuses}
        celebrate={celebrate}
        questions={groups.map((g) => g.focus.name).filter((n) => n)}
        resultsHref={resultsHref}
        raise={canRaise && isOpen ? <RaisePoint code={code} voterId={voterId} className="animate-rise mt-4 w-full max-w-sm [animation-delay:500ms]" /> : null}
        onSeeQuestions={
          qaStep === -1
            ? undefined
            : () => {
                setReviewing(true);
                goTo(qaStep);
              }
        }
      />
    );

  if (session.named && (!author || askName))
    return (
      <NameGate
        title={session.title}
        initial={author}
        onDone={(name) => {
          setAuthor(name);
          writeJSON(authorKey, name);
          setAskName(false);
        }}
      />
    );

  return (
    <div className="min-h-dvh overflow-x-clip pb-16">
      {(celebrate || (game && levelUp)) && <Confetti />}
      {game && levelUp && (
        // at the top: lower down it covered the answer options (a 320px phone) and Back / Next
        <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-40 flex justify-center px-4">
          <div className="slab animate-pop rounded-xl bg-sun px-5 py-3 text-center">
            <p className="font-display text-xl font-semibold">Level complete!</p>
            <p className="text-sm font-semibold">{levelUp} is done</p>
          </div>
        </div>
      )}

      <VoterHeader
        signable={groups.some((g) => g.board)}
        privacy={privacyLine({ named: Boolean(session.named), boards: groups.some((g) => g.board) })}
        title={session.title}
        theme={session.theme}
        decor={session.decor}
        score={
          <>
            {game && combo >= 3 && (
              <span key={`combo-${combo}`} className="animate-pop rounded-full bg-lavender px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">
                Combo ×{combo}
              </span>
            )}
            {game ? <ScorePill points={points} /> : null}
            {game && plus > 0 && (
              <span key={`plus-${plus}`} aria-hidden className="float-up font-mono absolute -top-1 right-1 text-sm font-medium text-primary">
                +10
              </span>
            )}
          </>
        }
      >
        {session.named && author && (
          <p className="mt-1 text-sm">
            Answering as <span className="font-bold">{author}</span>{" "}
            <button type="button" onClick={() => setAskName(true)} className="font-bold text-primary underline underline-offset-4">
              Change
            </button>
          </p>
        )}
        {resultsHref && (
          <a href={resultsHref} className="mt-2 inline-block text-[0.95rem] font-bold underline decoration-primary decoration-2 underline-offset-4">
            See live results
          </a>
        )}
      </VoterHeader>

      <VoterProgress
        done={unitsDone}
        total={unitsTotal}
        chips={pinned ? chips.filter((_, gi) => gi === followGi) : chips}
        onChip={(gi) => goTo(steps.findIndex((s) => s.gi === gi))}
      />

      <main className="mx-auto flex max-w-xl flex-col gap-5 px-4 pt-5">
        {!isOpen && (
          <div role="status" className="slab rounded-xl bg-sun px-5 py-4">
            <p className="font-display text-xl font-semibold">Voting is closed</p>
            <p className="text-sm font-medium">Your saved answers are kept. The presenter can reopen voting.</p>
          </div>
        )}

        {following && (
          <div role="status" className="text-sm text-ink-soft">
            <p className="flex items-center gap-2 font-semibold">
              <span className="h-2 w-2 animate-[live_1.8s_ease-out_infinite] rounded-full bg-success" aria-hidden />
              Following the presenter
            </p>
            {pinned && <p className="mt-0.5 pl-4">The presenter will move everyone to the next question.</p>}
          </div>
        )}

        {finishedAll && (
          <div role="status" className="slab rounded-xl bg-mint px-5 py-4 text-ink">
            <p className="font-display text-xl font-semibold">All done — thank you! 🏆</p>
            <p className="text-sm font-medium">Your answers are locked in.</p>
            {!pinned && (
              <button type="button" onClick={() => setReviewing(false)} className="key mt-3 rounded-lg bg-white px-4 py-2 text-sm font-bold">
                Back to the end
              </button>
            )}
          </div>
        )}

        {!here || !group ? (
          <p className="text-ink-soft">There are no questions yet. Wait for the presenter to add some.</p>
        ) : (
          <>
            {locked && !finishedAll && (
              <p role="status" className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
                <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden>
                  <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
                  <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                Locked in: you’ve finished, so this answer stays as it is.
              </p>
            )}
            <StepIntro
              name={here.kind === "rating" ? group.focus.name : undefined}
              description={group.focus.description}
              image={group.focus.imageId}
              question={group.focus.name}
            />
            <div
              key={`${stepId(here)}:${clears}`}
              className={direction === 1 ? "animate-[slide-in-right_260ms_ease-out]" : "animate-[slide-in-left_260ms_ease-out]"}
            >
              {here.kind === "rating" ? (
                <TopicCard
                  topic={here.item}
                  index={group.topics.findIndex((t) => t.item.id === here.item.id)}
                  total={group.topics.length}
                  color={topicColor(here.index)}
                  criteria={criteria}
                  session={session}
                  ratings={ratings}
                  statuses={statuses}
                  disabled={!isOpen || locked}
                  onRate={onRate}
                />
              ) : here.kind === "poll" ? (
                <PollCard
                  question={group.focus.name}
                  options={group.topics.map((t) => t.item)}
                  color={topicColor(here.gi)}
                  value={typeof answers[group.focus.id] === "string" ? (answers[group.focus.id] as string) : undefined}
                  status={statuses[group.focus.id]}
                  disabled={!isOpen || locked}
                  onPick={(id) => onAnswer(here.gi, id)}
                />
              ) : here.kind === "multi" ? (
                <MultiCard
                  question={group.focus.name}
                  options={group.topics.map((t) => t.item)}
                  color={topicColor(here.gi)}
                  maxPicks={group.maxPicks}
                  value={Array.isArray(answers[group.focus.id]) ? (answers[group.focus.id] as string[]) : undefined}
                  status={statuses[group.focus.id]}
                  disabled={!isOpen || locked}
                  finished={finished.includes(group.focus.id)}
                  onChange={(ids) => onAnswer(here.gi, ids)}
                  onFinish={() => onFinish(here.gi)}
                />
              ) : here.kind === "rank" ? (
                <RankCard
                  question={group.focus.name}
                  options={group.topics.map((t) => t.item)}
                  color={topicColor(here.gi)}
                  value={Array.isArray(answers[group.focus.id]) ? (answers[group.focus.id] as string[]) : undefined}
                  status={statuses[group.focus.id]}
                  disabled={!isOpen || locked}
                  onRank={(order) => onAnswer(here.gi, order)}
                />
              ) : here.kind === "number" ? (
                <NumberCard
                  question={group.focus.name}
                  color={topicColor(here.gi)}
                  min={group.min ?? 0}
                  max={group.max ?? 100}
                  unit={group.unit}
                  value={typeof answers[group.focus.id] === "number" ? (answers[group.focus.id] as number) : undefined}
                  status={statuses[group.focus.id]}
                  disabled={!isOpen || locked}
                  onSend={(n) => onAnswer(here.gi, n)}
                />
              ) : here.kind === "text" && group.board ? (
                <BoardCard
                  question={group.focus.name}
                  color={topicColor(here.gi)}
                  board={group.board}
                  maxLeaves={leafLimit(group)}
                  leaves={Array.isArray(answers[group.focus.id]) ? (answers[group.focus.id] as string[]) : []}
                  status={leafStatus(statuses, group.focus.id)}
                  disabled={!isOpen || locked}
                  author={author}
                  seeHref={resultsHref}
                  onSave={(slot, text, name) => {
                    setAuthor(name);
                    writeJSON(authorKey, name);
                    onLeaf(here.gi, slot, text);
                  }}
                  onRemove={(slot) => onLeaf(here.gi, slot, "")}
                  finished={finished.includes(group.focus.id)}
                  onFinish={() => onFinish(here.gi)}
                />
              ) : here.kind === "text" ? (
                <TextCard
                  question={group.focus.name}
                  color={topicColor(here.gi)}
                  value={typeof answers[group.focus.id] === "string" ? (answers[group.focus.id] as string) : undefined}
                  status={statuses[group.focus.id]}
                  disabled={!isOpen || locked}
                  named={Boolean(session.named)}
                  onSend={(text) => onAnswer(here.gi, text)}
                />
              ) : here.kind === "quiz" ? (
                <QuizCard
                  code={code}
                  voterId={voterId}
                  focusId={group.focus.id}
                  question={group.focus.name}
                  options={group.topics.map((t) => t.item)}
                  color={topicColor(here.gi)}
                  live={liveQuiz}
                  offset={quizOffset}
                  value={typeof answers[group.focus.id] === "string" ? (answers[group.focus.id] as string) : undefined}
                  disabled={!isOpen}
                  onAnswer={(id) => onQuizAnswer(here.gi, id)}
                  onOver={() => onQuizOver(group.focus.id)}
                />
              ) : here.kind === "qa" ? (
                <QaCard
                  code={code}
                  voterId={voterId}
                  focusId={group.focus.id}
                  question={group.focus.name}
                  color={topicColor(here.gi)}
                  disabled={!isOpen}
                  done={finished.includes(group.focus.id)}
                  onTookPart={() => onTookPart(here.gi, true)}
                  onSkip={() => onTookPart(here.gi, false)}
                />
              ) : (
                <WordsCard
                  question={group.focus.name}
                  color={topicColor(here.gi)}
                  value={Array.isArray(answers[group.focus.id]) ? (answers[group.focus.id] as string[]) : undefined}
                  status={statuses[group.focus.id]}
                  disabled={!isOpen || locked}
                  finished={finished.includes(group.focus.id)}
                  onSend={(words) => onAnswer(here.gi, words)}
                  onFinish={() => onFinish(here.gi)}
                />
              )}
            </div>

            {canClear && (
              <button type="button" onClick={() => onClear(current)} className="-mt-2 self-end rounded-lg px-3 py-2 text-sm font-semibold text-ink-soft underline underline-offset-4 hover:text-ink">
                Clear answer
              </button>
            )}
            {/* while following, Back / Next only step through the presenter's question (a Score items question's items) */}
            {pin ? (
              pin.last > pin.first && (
                <StepNav
                  current={current - pin.first}
                  steps={steps.slice(pin.first, pin.last + 1).map((st) => ({ label: st.kind === "rating" ? st.item.name : groups[st.gi].focus.name, done: stepDone(st, ratings, answers) }))}
                  onGo={(i) => goTo(i + pin.first)}
                />
              )
            ) : (
              <StepNav
                current={current}
                steps={steps.map((st) => ({ label: st.kind === "rating" ? st.item.name : groups[st.gi].focus.name, done: stepDone(st, ratings, answers) }))}
                onGo={goTo}
              />
            )}
            {/* below Back / Next, where the last answer was given: on a small phone the top is out of view by then */}
            {complete && !finishedAll && (
              <div role="status" className="slab animate-pop rounded-xl bg-mint px-5 py-4 text-ink">
                <p className="font-display text-xl font-semibold">That&rsquo;s every question</p>
                <p className="text-sm font-medium">Check your answers if you like, then tap Finish. After that, your answers are locked.</p>
                <button type="button" onClick={finishAll} disabled={!isOpen} className="key mt-3 w-full rounded-xl bg-primary py-3 font-bold text-white">
                  Finish
                </button>
              </div>
            )}
          </>
        )}
        {canRaise && isOpen && <RaisePoint code={code} voterId={voterId} className="w-full" />}
      </main>
    </div>
  );
}
