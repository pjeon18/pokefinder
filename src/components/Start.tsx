import { motion } from "framer-motion";
import { useState } from "react";
import { asset } from "../lib/assets";
import { spriteStatic } from "../lib/content";
import { fmtClock, press } from "../lib/motion";
import { dayLong } from "../lib/seed";
import { DAILY_COUNT, dailyQueue, todayPuzzle, useGame } from "../store/useGame";
import { DailyTiles, ShareButton, dailyHeadline, rise, useCountdown } from "./Result";
import HowToModal, { HintLadder, HowToList } from "./HowTo";
import { RouteScene } from "./Scene";

const ball = (name: string) => asset(`balls/${name}.png`);

/** A large, faint Poké Ball drawn into the corner of a mode card. */
function Emblem() {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="cel-emblem">
      <g fill="none" stroke="currentColor" strokeWidth="7">
        <circle cx="50" cy="50" r="44" />
        <path d="M6 50h30M64 50h30" />
        <circle cx="50" cy="50" r="13" />
      </g>
    </svg>
  );
}

/** Every day before today, newest first. Played days show how you did; the rest can still be played. */
function PastDailies({ today }: { today: number }) {
  const s = useGame();
  const [all, setAll] = useState(false);
  const days = Array.from({ length: today - 1 }, (_, i) => today - 1 - i);
  if (days.length === 0) return null;
  const played = days.filter((d) => s.daily[d]).length;
  const shown = all ? days : days.slice(0, 6);
  return (
    <motion.section {...rise(4)} className="mt-16 sm:mt-24">
      <h2 className="text-[32px] sm:text-[40px] font-black leading-none">Past Dailies</h2>
      <p className="text-[19px] sm:text-[20px] text-[var(--sq-text-2)] mt-4">
        You have played {played} of the {days.length} earlier {days.length === 1 ? "day" : "days"}. Any day you missed can
        still be played once.
      </p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
        {shown.map((d) => {
          const rec = s.daily[d];
          return (
            <article key={d} className="card p-5 sm:p-6 flex flex-col">
              <h3 className="text-[22px] sm:text-[24px] font-black leading-tight">{dayLong(d)}</h3>
              {rec ? (
                <>
                  <p className="num text-[28px] font-black mt-3">{dailyHeadline(rec)}</p>
                  <div className="mt-3">
                    <DailyTiles rec={rec} names={false} />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-6 gap-2 mt-4" aria-hidden>
                    {Array.from({ length: DAILY_COUNT }, (_, i) => (
                      <span
                        key={i}
                        className="grid place-items-center aspect-square rounded-[var(--sq-radius-sm)] border-2 border-[var(--sq-ink)] bg-[var(--sq-well)]"
                      >
                        <img src={ball("poke-ball")} alt="" className="pixel w-[60%] h-[60%] opacity-40 grayscale" />
                      </span>
                    ))}
                  </div>
                  <motion.button {...press} className="btn mt-5 self-start" onClick={() => s.startDaily(d)}>
                    Play this day
                  </motion.button>
                </>
              )}
            </article>
          );
        })}
      </div>
      {days.length > shown.length && (
        <motion.button {...press} className="btn mt-8" onClick={() => setAll(true)}>
          Show {days.length - shown.length} older {days.length - shown.length === 1 ? "day" : "days"}
        </motion.button>
      )}
    </motion.section>
  );
}

export default function Start() {
  const s = useGame();
  const puzzle = todayPuzzle(s.debug.dayOffset);
  const todays = s.daily[puzzle];
  const best = s.arcadeBest[0];
  const countdown = useCountdown();

  return (
    <>
      <HowToModal open={!s.seenHowTo} onClose={s.closeHowTo} />
      <RouteScene exclude={dailyQueue(puzzle)} />
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 pt-10 sm:pt-16 pb-16">
        <motion.h1
          {...rise(0)}
          className="flex items-center gap-[0.18em] text-[48px] sm:text-[96px] lg:text-[120px] font-black leading-[0.9] tracking-[-0.02em]"
        >
          <img src={asset("logo/poke-radar.png")} alt="" className="pixel w-[0.9em] h-[0.9em] shrink-0" />
          PokéFinder
        </motion.h1>
        <motion.p {...rise(1)} className="text-[20px] sm:text-[24px] leading-snug text-[var(--sq-text-2)] mt-5 max-w-[760px]">
          Name each Pokémon from its moves, stats, evolutions and silhouette before the clock runs out.
        </motion.p>

        <div className="grid lg:grid-cols-2 gap-6 mt-10 sm:mt-14">
          {/* Daily: Poké Ball red */}
          <motion.section
            {...rise(2)}
            className="card cel cel-red p-6 sm:p-8 flex flex-col text-white"
          >
            <Emblem />
            <h2 className="text-[44px] sm:text-[56px] font-black leading-none">Daily</h2>
            {todays ? (
              <>
                <p className="num text-[32px] sm:text-[40px] font-black mt-5">{dailyHeadline(todays)}</p>
                <div className="mt-4">
                  <DailyTiles rec={todays} names={false} />
                </div>
                <p className="text-[19px] sm:text-[20px] font-bold leading-snug mt-5 flex-1">
                  The next Daily starts in <span className="num">{countdown}</span>.
                </p>
                <div className="mt-6">
                  <ShareButton rec={todays} />
                </div>
              </>
            ) : (
              <>
                <div className="flex gap-2 sm:gap-3 mt-6" aria-hidden>
                  {Array.from({ length: DAILY_COUNT }, (_, i) => (
                    <motion.span
                      key={i}
                      className="grid place-items-center w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white border-[2.5px] border-[var(--sq-ink)]"
                      initial={{ y: -24, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.25 + i * 0.06, type: "spring", stiffness: 520, damping: 18 }}
                    >
                      <img src={ball("poke-ball")} alt="" className="pixel w-[27px] h-[27px] sm:w-9 sm:h-9" />
                    </motion.span>
                  ))}
                </div>
                <p className="text-[19px] sm:text-[20px] font-bold leading-snug mt-6 flex-1">
                  Everyone gets the same six Pokémon today. You get one try.
                </p>
                <motion.button {...press} className="btn mt-8 self-start" onClick={() => s.startDaily()}>
                  Play Daily
                </motion.button>
              </>
            )}
          </motion.section>

          {/* Arcade: Great Ball blue */}
          <motion.section
            {...rise(3)}
            className="card cel cel-blue p-6 sm:p-8 flex flex-col text-white"
          >
            <Emblem />
            <h2 className="text-[44px] sm:text-[56px] font-black leading-none">Arcade</h2>
            {best && best.order.length > 0 ? (
              <div className="flex flex-wrap gap-1 mt-5 -ml-2">
                {best.order.slice(0, 12).map((o, i) => (
                  <img key={i} src={spriteStatic(o.id)} alt="" className="pixel w-14 h-14 -my-1" />
                ))}
              </div>
            ) : (
              <div className="flex gap-2 sm:gap-3 mt-6" aria-hidden>
                {["great-ball", "ultra-ball", "great-ball", "ultra-ball", "great-ball", "ultra-ball"].map((b, i) => (
                  <motion.span
                    key={i}
                    className="grid place-items-center w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white border-[2.5px] border-[var(--sq-ink)]"
                    initial={{ y: -24, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 + i * 0.06, type: "spring", stiffness: 520, damping: 18 }}
                  >
                    <img src={ball(b)} alt="" className="pixel w-[27px] h-[27px] sm:w-9 sm:h-9" />
                  </motion.span>
                ))}
              </div>
            )}
            <p className="text-[19px] sm:text-[20px] font-bold leading-snug mt-6 flex-1">
              {best
                ? `Your best run is ${best.count} Pokémon. The clock peaked at ${fmtClock(best.peakMs)}.`
                : "Name as many Pokémon as you can before the clock runs out."}
            </p>
            <motion.button {...press} className="btn mt-8 self-start" onClick={s.startArcade}>
              Play Arcade
            </motion.button>
          </motion.section>
        </div>

        <PastDailies today={puzzle} />

        <div className="grid lg:grid-cols-[1fr_1fr] gap-x-16 gap-y-12 mt-16 sm:mt-24">
          <motion.section {...rise(5)}>
            <h2 className="text-[32px] sm:text-[40px] font-black leading-none">How to play</h2>
            <div className="mt-6">
              <HintLadder />
            </div>
            <div className="mt-6">
              <HowToList />
            </div>
          </motion.section>

          <motion.section {...rise(6)}>
            <h2 className="text-[32px] sm:text-[40px] font-black leading-none">Your best Arcade runs</h2>
            {s.arcadeBest.length === 0 ? (
              <p className="text-[19px] sm:text-[20px] text-[var(--sq-text-2)] mt-6">You have not played Arcade yet.</p>
            ) : (
              <ol className="mt-6 flex flex-col">
                {s.arcadeBest.map((r) => (
                  <li key={r.at} className="py-4 border-b-2 border-[var(--sq-line)]">
                    <div className="flex items-baseline gap-4">
                      <span className="num text-[32px] font-black w-[48px]">{r.count}</span>
                      <span className="text-[18px] text-[var(--sq-text-2)] flex-1">
                        Pokémon, peak clock <span className="num font-bold text-[var(--sq-text)]">{fmtClock(r.peakMs)}</span>
                      </span>
                      <span className="text-[16px] text-[var(--sq-text-3)]">{new Date(r.at).toLocaleDateString()}</span>
                    </div>
                    {r.order.length > 0 && (
                      <div className="flex flex-wrap gap-0.5 mt-2 ml-[56px]">
                        {r.order.map((o, j) => (
                          <img key={j} src={spriteStatic(o.id)} alt="" loading="lazy" className="pixel w-10 h-10 -my-1" />
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            )}
            <p className="text-[17px] text-[var(--sq-text-3)] mt-4">
              You have played {s.arcadeTotals.runs} Arcade {s.arcadeTotals.runs === 1 ? "run" : "runs"} and named{" "}
              {s.arcadeTotals.named} Pokémon in total.
            </p>
          </motion.section>
        </div>
      </div>
    </>
  );
}
