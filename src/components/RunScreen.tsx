import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { asset } from "../lib/assets";
import { byId, spriteAnimated, spriteStatic, type Pokemon } from "../lib/content";
import { hang, press } from "../lib/motion";
import { DAILY_COUNT, REVEAL_MS, todayPuzzle, useGame, type Run } from "../store/useGame";
import { dayShort } from "../lib/seed";
import Clock from "./Clock";
import { ForestBackdrop } from "./Scene";
import GuessInput from "./GuessInput";
import { Evolution, Field, HintBall, HintCard, Learnset, Silhouette, Stats } from "./Hints";

export default function RunScreen({ run }: { run: Run }) {
  const { advance, pause, resume } = useGame();
  const [confirmQuit, setConfirmQuit] = useState(false);
  const p = byId.get(run.queue[run.index])!;
  const revealing = run.status === "reveal";

  // The reveal holds for a beat with the clock stopped, then the next Pokémon.
  useEffect(() => {
    if (!revealing || run.paused) return;
    const t = setTimeout(advance, REVEAL_MS);
    return () => clearTimeout(t);
  }, [revealing, run.paused, advance]);

  // Switching tabs pauses the clock and hides the hints.
  useEffect(() => {
    const onVis = () => document.hidden && pause();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", pause);
    };
  }, [pause]);

  // A new hint or a new Pokémon brings the page back to the top, so the hint
  // cards sit fully below the header (and the newest hint is first on a phone).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [run.hints, run.index]);

  // Warm the reveal sprite and the next silhouette so neither waits on the network.
  useEffect(() => {
    const next = run.queue[run.index + 1];
    [spriteAnimated(p.id), next ? spriteStatic(next) : null].forEach((src) => {
      if (src) new Image().src = src;
    });
  }, [p.id, run.queue, run.index]);

  const daily = run.mode === "daily";
  const today = todayPuzzle(useGame((s) => s.debug.dayOffset));
  return (
    <div className="relative min-h-[100dvh] flex flex-col">
      <ForestBackdrop />
      <header className="sticky top-0 z-20 bg-[var(--sq-page)] border-b-[2.5px] border-[var(--sq-ink)]">
        <div className="h-[6px]" style={{ background: daily ? "var(--sq-red)" : "var(--sq-blue)" }} />
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 pt-3 pb-3 sm:pt-5 sm:pb-6">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex items-center gap-3 sm:gap-4 flex-wrap">
              <span className="text-[18px] sm:text-[22px] font-black whitespace-nowrap">
                {daily ? (run.puzzle === today ? "Daily" : `Daily, ${dayShort(run.puzzle!)}`) : "Arcade"}
              </span>
              {daily ? (
                <DailyProgress run={run} />
              ) : (
                <span className="text-[18px] sm:text-[22px] font-bold text-[var(--sq-text-2)] whitespace-nowrap">
                  {run.solved.length} named
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <motion.button {...press} className="btn h-[38px] sm:h-[44px] px-4 text-[14px] sm:text-[15px]" onClick={run.paused ? resume : pause}>
                {run.paused ? "Resume" : "Pause"}
              </motion.button>
              <motion.button {...press} className="btn h-[38px] sm:h-[44px] px-4 text-[14px] sm:text-[15px]" onClick={() => setConfirmQuit(true)}>
                Quit
              </motion.button>
            </div>
          </div>
          <div className="flex flex-col items-center gap-3 sm:gap-5 mt-3 sm:mt-0">
            <Clock />
            <div className="w-full max-w-[680px] flex items-center gap-4">
              <div className="flex-1">
                <GuessInput disabled={revealing || run.paused} />
              </div>
            </div>
            <HintPips hints={run.hints} />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-[200px]">
        <AnimatePresence mode="wait">
          {run.paused ? (
            <motion.div key="paused" {...hang} className="card p-8 sm:p-12 text-center max-w-[640px] mx-auto">
              <p className="text-[48px] sm:text-[64px] font-black leading-none">PAUSED</p>
              <motion.button {...press} className="btn btn-primary mt-8" onClick={resume}>
                Resume
              </motion.button>
            </motion.div>
          ) : revealing ? (
            <Reveal key={`reveal-${run.index}`} p={p} hints={run.hints} />
          ) : (
            <motion.div key={`hints-${run.index}`} {...hang}>
              <HintGrid p={p} hints={run.hints} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {confirmQuit && (
        <QuitDialog
          daily={run.mode === "daily"}
          onCancel={() => setConfirmQuit(false)}
          onQuit={() => {
            setConfirmQuit(false);
            useGame.getState().quit();
          }}
        />
      )}
    </div>
  );
}

/** The four hint balls. Each one lights up and pops when its hint is shown. */
function HintPips({ hints }: { hints: number }) {
  return (
    <div className="flex items-center gap-3" aria-label={`${hints} of 4 hints showing`}>
      {[1, 2, 3, 4].map((n) => (
        <motion.span
          key={n}
          animate={n <= hints ? { scale: [1, 1.25, 1], y: [0, -6, 0] } : { scale: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <HintBall n={n} on={n <= hints} size={36} />
        </motion.span>
      ))}
    </div>
  );
}

/** Six Poké Balls for the Daily: named ones in colour, the current one ringed, the rest grey. */
function DailyProgress({ run }: { run: Run }) {
  return (
    <span className="flex items-center gap-1.5" aria-label={`Pokémon ${Math.min(run.index + 1, DAILY_COUNT)} of ${DAILY_COUNT}`}>
      {Array.from({ length: DAILY_COUNT }, (_, i) => {
        const named = i < run.solved.length;
        const current = i === run.index && !named;
        return (
          <img
            key={i}
            src={asset("balls/poke-ball.png")}
            alt=""
            className="pixel w-[22px] h-[22px] sm:w-[27px] sm:h-[27px] rounded-full"
            style={{
              filter: named || current ? undefined : "grayscale(1)",
              opacity: named || current ? 1 : 0.35,
              boxShadow: current ? "0 0 0 2.5px var(--sq-ink)" : undefined,
            }}
          />
        );
      })}
    </span>
  );
}

/**
 * Desktop: every card has a fixed place, so a new hint appears where you
 * expect it. Phone: the newest hint comes first, followed by the next one
 * still to come.
 */
function HintGrid({ p, hints }: { p: Pokemon; hints: number }) {
  const cards = [
    { n: 1, body: <Learnset p={p} />, area: "lg:col-start-1 lg:row-start-1 lg:row-span-2" },
    { n: 2, body: <Stats p={p} />, area: "lg:col-start-2 lg:row-start-1" },
    { n: 3, body: <Evolution p={p} />, area: "lg:col-start-2 lg:row-start-2" },
    { n: 4, body: <Silhouette p={p} />, area: "lg:col-start-3 lg:row-start-1 lg:row-span-2" },
  ];
  // Phone order: newest revealed first, then the next locked one; the rest hide.
  const phoneOrder = (n: number) => (n <= hints ? hints - n : n === hints + 1 ? 4 : 9);
  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[1.2fr_1fr_0.8fr] lg:grid-rows-[auto_1fr] lg:gap-6">
      {cards.map((c) => (
        <HintCard
          key={c.n}
          n={c.n}
          shown={c.n <= hints}
          next={c.n === hints + 1}
          className={`${c.area} ${c.n > hints + 1 ? "hidden lg:flex" : ""}`}
        >
          {c.body}
        </HintCard>
      )).sort((a, b) => phoneOrder(a.props.n) - phoneOrder(b.props.n))}
    </div>
  );
}

function Reveal({ p, hints }: { p: Pokemon; hints: number }) {
  return (
    <motion.div {...hang} className="card p-8 sm:p-12 flex flex-col sm:flex-row items-center gap-6 sm:gap-12 max-w-[880px] mx-auto">
      <Field className="w-[260px] h-[220px] shrink-0">
        <img
          src={spriteAnimated(p.id)}
          onError={(e) => (e.currentTarget.src = spriteStatic(p.id))}
          alt=""
          className="pixel w-[200px] h-[200px] object-contain"
        />
      </Field>
      <div className="text-center sm:text-left">
        <p className="num text-[22px] font-bold text-[var(--sq-text-3)]">No. {String(p.id).padStart(3, "0")}</p>
        <p className="text-[48px] sm:text-[72px] font-black leading-[0.95] mt-1">{p.name}</p>
        <p className="text-[19px] text-[var(--sq-text-2)] mt-4">
          You named it with {hints === 1 ? "only the first hint" : `${hints} hints showing`}.
        </p>
      </div>
    </motion.div>
  );
}

function QuitDialog({ daily, onCancel, onQuit }: { daily: boolean; onCancel: () => void; onQuit: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 px-4" onClick={onCancel}>
      <motion.div {...hang} className="card p-7 max-w-[460px] w-full" onClick={(e) => e.stopPropagation()}>
        <p className="text-[26px] font-black leading-tight">Quit this run?</p>
        <p className="text-[17px] text-[var(--sq-text-2)] mt-3">
          {daily
            ? "This Daily ends where it stands, and you cannot play it again."
            : "The run ends here and is scored on the Pokémon you have named so far."}
        </p>
        <div className="flex gap-3 mt-6 justify-end">
          <motion.button {...press} className="btn h-[48px] text-[16px]" onClick={onCancel}>
            Keep playing
          </motion.button>
          <motion.button {...press} className="btn btn-primary h-[48px] text-[16px]" onClick={onQuit}>
            Quit
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
