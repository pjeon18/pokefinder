/**
 * The one store. Game rules live here, not in components:
 *   - a run starts with START_MS on the clock and the first hint showing;
 *   - a correct guess adds CORRECT_MS and moves on (the clock stops during
 *     the short reveal so the reveal costs nothing);
 *   - a wrong guess costs WRONG_MS and shows the next hint, up to four;
 *   - the run ends when the clock reaches zero, or in Daily after six.
 *
 * The clock is stored as `bankMs` (time left when it last stopped or was
 * committed) plus `runningSince` (a Date.now() stamp while it runs). Time left
 * is always bankMs - (now - runningSince). It is committed to storage every
 * half-second while running, so reloading the page cannot win time back.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { POOL_IDS } from "../lib/content";
import { puzzleNumberFor, seededPick } from "../lib/seed";

export const START_MS = 90_000;
export const CORRECT_MS = 10_000;
export const WRONG_MS = 5_000;
export const DAILY_COUNT = 6;
export const REVEAL_MS = 1_500;
const DAILY_SALT = 7;

export type Mode = "daily" | "arcade";
export interface Solved {
  id: number;
  hints: number; // 1–4: how many hints were showing when it was named
}
export type Status = "playing" | "reveal" | "over" | "done";

export interface Run {
  mode: Mode;
  puzzle: number | null;
  queue: number[]; // upcoming Pokémon; arcade tops it up as it goes
  index: number;
  hints: number; // 1–4 visible
  wrong: number[]; // wrong guesses for the current Pokémon
  bankMs: number;
  runningSince: number | null; // null = stopped
  paused: boolean;
  peakMs: number;
  solved: Solved[];
  status: Status;
  endMs: number | null;
  /** Bumped on every clock change so the clock can float "+10" or "−2". */
  delta: { v: number; n: number } | null;
}

export interface ArcadeRecord {
  at: string;
  count: number;
  order: Solved[];
  peakMs: number;
  missed: number | null;
}
export interface DailyRecord {
  puzzle: number;
  solved: Solved[];
  endMs: number | null; // time left after the sixth; null if the clock ran out
  missed: number | null;
}

interface State {
  run: Run | null;
  arcadeBest: ArcadeRecord[]; // top five
  arcadeTotals: { runs: number; named: number };
  daily: Record<number, DailyRecord>;
  debug: { dayOffset: number };
  /** False until the first-visit How to play popup has been closed. */
  seenHowTo: boolean;
  // actions
  closeHowTo: () => void;
  /** Today by default; an earlier day from the past Dailies list. */
  startDaily: (puzzle?: number) => void;
  startArcade: () => void;
  guess: (id: number) => "correct" | "wrong" | "ignored";
  tick: () => void;
  advance: () => void;
  pause: () => void;
  resume: () => void;
  quit: () => void;
  // debug
  setDayOffset: (n: number) => void;
  setClock: (ms: number) => void;
  resetAll: () => void;
}

export const timeLeft = (r: Run, now = Date.now()) =>
  Math.max(0, r.runningSince == null ? r.bankMs : r.bankMs - (now - r.runningSince));

export function todayPuzzle(dayOffset: number) {
  return puzzleNumberFor(new Date(), dayOffset);
}

export function dailyQueue(puzzle: number): number[] {
  return seededPick(puzzle, DAILY_SALT, POOL_IDS, DAILY_COUNT);
}

/** Arcade order is not shared, so ordinary randomness is fine here. */
function arcadeBatch(exclude: Set<number>, n = 20): number[] {
  const pool = POOL_IDS.filter((id) => !exclude.has(id));
  const out: number[] = [];
  while (out.length < n && pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

function freshRun(mode: Mode, puzzle: number | null, queue: number[]): Run {
  return {
    mode,
    puzzle,
    queue,
    index: 0,
    hints: 1,
    wrong: [],
    bankMs: START_MS,
    runningSince: Date.now(),
    paused: false,
    peakMs: START_MS,
    solved: [],
    status: "playing",
    endMs: null,
    delta: null,
  };
}

/** Freeze the clock at its current value. */
function frozen(r: Run, now = Date.now()): Run {
  return { ...r, bankMs: timeLeft(r, now), runningSince: null };
}

export const useGame = create<State>()(
  persist(
    (set, get) => {
      function finish(r: Run, ranOut: boolean, noMiss = false) {
        const missed = ranOut && !noMiss ? r.queue[r.index] ?? null : null;
        const done: Run = { ...frozen(r), status: ranOut ? "over" : "done", endMs: ranOut ? 0 : timeLeft(r) };
        if (ranOut) done.bankMs = 0;
        if (r.mode === "arcade") {
          const rec: ArcadeRecord = {
            at: new Date().toISOString(),
            count: r.solved.length,
            order: r.solved,
            peakMs: r.peakMs,
            missed,
          };
          const best = [...get().arcadeBest, rec]
            .sort((a, b) => b.count - a.count || b.peakMs - a.peakMs)
            .slice(0, 5);
          const t = get().arcadeTotals;
          set({ run: done, arcadeBest: best, arcadeTotals: { runs: t.runs + 1, named: t.named + r.solved.length } });
        } else if (r.puzzle != null) {
          const rec: DailyRecord = {
            puzzle: r.puzzle,
            solved: r.solved,
            endMs: ranOut ? null : done.endMs,
            missed,
          };
          set({ run: done, daily: { ...get().daily, [r.puzzle]: rec } });
        }
      }

      return {
        run: null,
        arcadeBest: [],
        arcadeTotals: { runs: 0, named: 0 },
        daily: {},
        debug: { dayOffset: 0 },
        seenHowTo: false,

        closeHowTo() {
          set({ seenHowTo: true });
        },

        startDaily(which) {
          const today = todayPuzzle(get().debug.dayOffset);
          const puzzle = which ?? today;
          // Any day from launch up to today; never a future one.
          if (!Number.isInteger(puzzle) || puzzle < 1 || puzzle > today) return;
          const cur = get().run;
          // One attempt per day: an unfinished daily resumes; a finished one stays finished.
          if (get().daily[puzzle]) return;
          if (cur && cur.mode === "daily" && cur.puzzle === puzzle) return;
          set({ run: freshRun("daily", puzzle, dailyQueue(puzzle)) });
        },

        startArcade() {
          set({ run: freshRun("arcade", null, arcadeBatch(new Set())) });
        },

        guess(id) {
          const r = get().run;
          if (!r || r.status !== "playing" || r.paused) return "ignored";
          const now = Date.now();
          if (timeLeft(r, now) <= 0) {
            get().tick();
            return "ignored";
          }
          const answer = r.queue[r.index];
          if (id === answer) {
            const left = timeLeft(r, now) + CORRECT_MS;
            set({
              run: {
                ...r,
                bankMs: left,
                runningSince: null, // the clock stops for the reveal
                peakMs: Math.max(r.peakMs, left),
                solved: [...r.solved, { id, hints: r.hints }],
                status: "reveal",
                delta: { v: CORRECT_MS, n: (r.delta?.n ?? 0) + 1 },
              },
            });
            return "correct";
          }
          if (r.wrong.includes(id)) return "ignored";
          const left = timeLeft(r, now) - WRONG_MS;
          const next: Run = {
            ...r,
            bankMs: Math.max(0, left),
            runningSince: now,
            hints: Math.min(4, r.hints + 1),
            wrong: [...r.wrong, id],
            delta: { v: -WRONG_MS, n: (r.delta?.n ?? 0) + 1 },
          };
          set({ run: next });
          if (left <= 0) finish(next, true);
          return "wrong";
        },

        /** Called by the clock loop. Ends the run at zero and commits time. */
        tick() {
          const r = get().run;
          if (!r || r.status !== "playing" || r.runningSince == null) return;
          const now = Date.now();
          const left = timeLeft(r, now);
          if (left <= 0) return finish(r, true);
          if (now - r.runningSince >= 500) set({ run: { ...r, bankMs: left, runningSince: now } });
        },

        /** After the reveal: daily may be finished; otherwise the next Pokémon. */
        advance() {
          const r = get().run;
          if (!r || r.status !== "reveal") return;
          if (r.mode === "daily" && r.solved.length >= DAILY_COUNT) return finish(r, false);
          let queue = r.queue;
          if (r.mode === "arcade" && r.index + 1 >= queue.length - 2) {
            queue = [...queue, ...arcadeBatch(new Set(queue))];
          }
          set({
            run: {
              ...r,
              queue,
              index: r.index + 1,
              hints: 1,
              wrong: [],
              status: "playing",
              runningSince: r.paused ? null : Date.now(),
            },
          });
        },

        pause() {
          const r = get().run;
          if (!r || r.paused || (r.status !== "playing" && r.status !== "reveal")) return;
          set({ run: { ...frozen(r), paused: true } });
        },

        resume() {
          const r = get().run;
          if (!r || !r.paused) return;
          set({ run: { ...r, paused: false, runningSince: r.status === "playing" ? Date.now() : null } });
        },

        /** Leave the run. A daily that is still going counts as ended where it stands. */
        quit() {
          const r = get().run;
          if (r && (r.status === "playing" || r.status === "reveal")) {
            // Quitting during a reveal misses nothing: the Pokémon on screen was named.
            finish(r, true, r.status === "reveal");
            return; // the result screen shows next
          }
          set({ run: null });
        },

        setDayOffset(n) {
          set({ debug: { ...get().debug, dayOffset: n } });
        },
        setClock(ms) {
          const r = get().run;
          if (!r) return;
          set({ run: { ...r, bankMs: ms, runningSince: r.runningSince == null ? null : Date.now() } });
        },
        resetAll() {
          localStorage.removeItem("speed-quiz");
          location.reload();
        },
      };
    },
    {
      name: "speed-quiz",
      version: 1,
      partialize: (s) => ({
        run: s.run,
        arcadeBest: s.arcadeBest,
        arcadeTotals: s.arcadeTotals,
        daily: s.daily,
        debug: s.debug,
        seenHowTo: s.seenHowTo,
      }),
      // A run restored from storage comes back paused, with the clock where it was last committed.
      merge: (persisted, current) => {
        const p = persisted as Partial<State>;
        let run = p.run ?? null;
        if (run && (run.status === "playing" || run.status === "reveal")) {
          run = { ...run, paused: true, runningSince: null };
        }
        return { ...current, ...p, run };
      },
    }
  )
);
