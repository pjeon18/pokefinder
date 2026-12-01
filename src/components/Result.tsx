import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { byId, spriteAnimated, spriteStatic } from "../lib/content";
import { fmtClock, HANG_IN, press, RISE, STAGGER } from "../lib/motion";
import { dayLong, msToNextPuzzle } from "../lib/seed";
import { dailyShare, HINT_SQUARE_LEGEND } from "../lib/share";
import { DAILY_COUNT, dailyQueue, todayPuzzle, useGame, type DailyRecord, type Run } from "../store/useGame";
import { Field, HintBall } from "./Hints";
import { Grass } from "./Scene";

export const rise = (i: number) => ({
  initial: { opacity: 0, y: RISE },
  animate: { opacity: 1, y: 0, transition: { ...HANG_IN, delay: i * STAGGER } },
});

export function useCountdown() {
  const [ms, setMs] = useState(() => msToNextPuzzle(new Date()));
  useEffect(() => {
    const t = setInterval(() => setMs(msToNextPuzzle(new Date())), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * The six Daily Pokémon on grass, each with the ball of the last hint it
 * needed. Pokémon you never reached stay as faint silhouettes.
 */
export function DailyTiles({ rec, names = true }: { rec: DailyRecord; names?: boolean }) {
  const queue = dailyQueue(rec.puzzle);
  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-3">
      {queue.map((id, i) => {
        const s = rec.solved[i];
        const shown = !!s || id === rec.missed;
        return (
          <div key={i} className="flex flex-col items-center">
            <div className="relative w-full aspect-square rounded-[var(--sq-radius-sm)] overflow-hidden border-2 border-[var(--sq-ink)] bg-[var(--sq-well)]">
              {s && <Grass className="absolute inset-0" />}
              <img
                src={spriteStatic(id)}
                alt={shown ? byId.get(id)!.name : "Not reached"}
                className="pixel relative w-full h-full"
                style={shown ? undefined : { filter: "brightness(0)", opacity: 0.15 }}
              />
              {s && (
                <span className="absolute right-1 bottom-1">
                  <HintBall n={s.hints} on size={20} />
                </span>
              )}
            </div>
            {names && (
              <span className="text-[13px] sm:text-[16px] font-bold mt-2 text-center leading-tight">
                {shown ? byId.get(id)!.name : "Not reached"}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ShareButton({ rec }: { rec: DailyRecord }) {
  const [copied, setCopied] = useState(false);
  return (
    <motion.button
      {...press}
      className="btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(dailyShare(rec));
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked; nothing to do */
        }
      }}
    >
      {copied ? "Copied" : "Share your result"}
    </motion.button>
  );
}

export const dailyHeadline = (rec: DailyRecord) =>
  rec.endMs != null ? `${fmtClock(rec.endMs)} left` : `${rec.solved.length} of ${DAILY_COUNT}`;

export default function Result({ run }: { run: Run }) {
  const s = useGame();
  const countdown = useCountdown();
  const missed = run.status === "over" ? byId.get(run.queue[run.index]) : null;
  const wasQuitDuringReveal = run.status === "over" && run.solved.at(-1)?.id === run.queue[run.index];
  const rec = run.mode === "daily" && run.puzzle != null ? s.daily[run.puzzle] : null;
  const isToday = rec != null && rec.puzzle === todayPuzzle(s.debug.dayOffset);
  const dayName = rec == null ? "" : isToday ? "today's Daily" : `the Daily for ${dayLong(rec.puzzle)}`;
  const isBest =
    run.mode === "arcade" &&
    s.arcadeBest[0] &&
    s.arcadeBest[0].count === run.solved.length &&
    s.arcadeBest[0].peakMs === run.peakMs;

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-8 pt-10 sm:pt-16 pb-16">
      {rec ? (
        <>
          <motion.h1 {...rise(0)} className="num text-[64px] sm:text-[112px] font-black leading-[0.95]">
            {dailyHeadline(rec)}
          </motion.h1>
          <motion.p {...rise(1)} className="text-[20px] sm:text-[24px] text-[var(--sq-text-2)] mt-4">
            {rec.endMs != null
              ? `You finished ${dayName} with ${fmtClock(rec.endMs)} on the clock.`
              : `The clock ran out on ${dayName} after ${rec.solved.length} of ${DAILY_COUNT} Pokémon.`}
            {isToday && (
              <>
                {" "}The next Daily starts in <span className="num font-bold text-[var(--sq-text)]">{countdown}</span>.
              </>
            )}
          </motion.p>
          <motion.div {...rise(2)} className="mt-10">
            <DailyTiles rec={rec} />
          </motion.div>
          <motion.div {...rise(3)} className="mt-8">
            <ShareButton rec={rec} />
            <p className="text-[16px] text-[var(--sq-text-3)] mt-4 max-w-[720px]">
              The share text does not name any Pokémon. Each square shows the last hint you needed:{" "}
              {HINT_SQUARE_LEGEND.map(([sq, l]) => `${sq} ${l}`).join(", ")}.
            </p>
          </motion.div>
        </>
      ) : (
        <>
          <motion.h1 {...rise(0)} className="text-[64px] sm:text-[112px] font-black leading-[0.95]">
            You named {run.solved.length}.
          </motion.h1>
          <motion.p {...rise(1)} className="text-[20px] sm:text-[24px] text-[var(--sq-text-2)] mt-4">
            The clock peaked at <span className="num font-bold text-[var(--sq-text)]">{fmtClock(run.peakMs)}</span>.
            {isBest && run.solved.length > 0 ? " This is your best Arcade run so far." : ""}
          </motion.p>
          {run.solved.length > 0 && (
            <motion.ol {...rise(2)} className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3 mt-10">
              {run.solved.map((o, i) => (
                <li key={i} className="flex flex-col items-center">
                  <div className="relative w-full aspect-square rounded-[var(--sq-radius-sm)] overflow-hidden border-2 border-[var(--sq-ink)]">
                    <Grass className="absolute inset-0" />
                    <span className="absolute top-1 left-2 text-[15px] font-black text-white [text-shadow:0_1.5px_0_var(--sq-ink)]">
                      {i + 1}
                    </span>
                    <img src={spriteStatic(o.id)} alt="" className="pixel relative w-full h-full" />
                    <span className="absolute right-1 bottom-1">
                      <HintBall n={o.hints} on size={20} />
                    </span>
                  </div>
                  <span className="text-[15px] font-bold mt-2 text-center leading-tight">{byId.get(o.id)!.name}</span>
                </li>
              ))}
            </motion.ol>
          )}
        </>
      )}

      {missed && !wasQuitDuringReveal && (
        <motion.div {...rise(4)} className="card p-5 sm:p-6 mt-12 flex items-center gap-5 sm:gap-8">
          <Field className="w-[140px] h-[120px] sm:w-[180px] sm:h-[150px] shrink-0">
            <img
              src={spriteAnimated(missed.id)}
              onError={(e) => (e.currentTarget.src = spriteStatic(missed.id))}
              alt=""
              className="pixel w-[110px] h-[110px] sm:w-[140px] sm:h-[140px] object-contain"
            />
          </Field>
          <p className="text-[22px] sm:text-[30px] font-black leading-tight">The clock ran out on {missed.name}.</p>
        </motion.div>
      )}

      <motion.div {...rise(5)} className="flex flex-wrap gap-3 mt-12">
        <motion.button {...press} className="btn btn-primary" onClick={s.startArcade}>
          {run.mode === "arcade" ? "Play again" : "Play Arcade"}
        </motion.button>
        <motion.button {...press} className="btn" onClick={() => useGame.setState({ run: null })}>
          Back to the start
        </motion.button>
      </motion.div>
    </div>
  );
}
