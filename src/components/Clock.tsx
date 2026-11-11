import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { timeLeft, useGame } from "../store/useGame";
import { fmtClock } from "../lib/motion";

/** A jagged starburst, the shape behind an impact frame. */
function burstPoints(spikes: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer * (0.86 + ((i * 37) % 13) / 90) : inner;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    pts.push(`${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`);
  }
  return pts.join(" ");
}
const BURST = burstPoints(14, 50, 30);

const IMPACT_MS = 110;

/**
 * The clock repaints itself every frame through a ref, so the rest of the
 * screen does not re-render 60 times a second. It also drives the store's
 * tick(), which commits time and ends the run at zero.
 *
 * Every change to the time lands as a hit. A wrong guess flashes an ink
 * starburst behind white digits for a few frames (the impact frame), then the
 * clock shakes hard and the page edges flash red. A correct guess does the
 * same in green and punches the clock upward instead of shaking it.
 */
export default function Clock({ size = "lg" }: { size?: "lg" | "md" }) {
  const ref = useRef<HTMLSpanElement>(null);
  const delta = useGame((s) => s.run?.delta ?? null);
  const [float, setFloat] = useState<{ v: number; n: number } | null>(null);
  const [impact, setImpact] = useState<{ good: boolean; n: number } | null>(null);
  const impactUntil = useRef(0);
  const seen = useRef(delta?.n ?? 0);
  const body = useAnimationControls();

  useEffect(() => {
    if (!delta || delta.n === seen.current) return;
    seen.current = delta.n;
    const good = delta.v > 0;
    setFloat(delta);
    setImpact({ good, n: delta.n });
    impactUntil.current = performance.now() + IMPACT_MS;
    body.start(
      good
        ? { scale: [1, 1.2, 0.97, 1], y: [0, -10, 2, 0], transition: { duration: 0.42, times: [0, 0.25, 0.7, 1] } }
        : {
            x: [0, -18, 16, -12, 9, -5, 2, 0],
            rotate: [0, -2.5, 2, -1.5, 1, 0, 0, 0],
            scale: [1, 1.12, 1, 1, 1, 1, 1, 1],
            transition: { duration: 0.45 },
          }
    );
    const a = setTimeout(() => setImpact(null), IMPACT_MS);
    const b = setTimeout(() => setFloat(null), 900);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [delta, body]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const s = useGame.getState();
      const r = s.run;
      if (r) {
        s.tick();
        const left = timeLeft(r);
        const el = ref.current;
        if (el) {
          el.textContent = fmtClock(left);
          el.style.color =
            performance.now() < impactUntil.current
              ? "#fff"
              : left <= 10_000 && r.status === "playing"
                ? "var(--sq-bad)"
                : "var(--sq-text)";
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    // A hidden page does not run animation frames, so a timer keeps the
    // clock honest (and ends the run) while the tab is in the background.
    const iv = setInterval(() => useGame.getState().tick(), 250);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(iv);
    };
  }, []);

  const cls = size === "lg" ? "text-[56px] sm:text-[88px] lg:text-[112px]" : "text-[44px]";

  return (
    <>
      <div className="relative inline-flex items-center" role="timer" aria-label="Time left">
        <motion.div animate={body} className="relative">
          {impact && (
            <svg
              aria-hidden
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[230%] pointer-events-none"
            >
              <polygon points={BURST} fill={impact.good ? "var(--sq-good)" : "var(--sq-ink)"} />
            </svg>
          )}
          <span ref={ref} className={`relative num font-black leading-none tracking-[-0.02em] ${cls}`}>
            1:00.0
          </span>
        </motion.div>
        <AnimatePresence>
          {float && (
            <motion.span
              key={float.n}
              initial={{ opacity: 0, y: 18, scale: 0.6 }}
              animate={{ opacity: 1, y: -6, scale: [0.6, 1.35, 1], transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }}
              exit={{ opacity: 0, y: float.v > 0 ? -34 : 26, transition: { duration: 0.45, ease: "easeIn" } }}
              className="absolute left-full ml-3 sm:ml-5 top-1/2 -translate-y-1/2 num text-[28px] sm:text-[44px] font-black whitespace-nowrap"
              style={{
                color: float.v > 0 ? "var(--sq-good)" : "var(--sq-bad)",
                textShadow: "0 2.5px 0 var(--sq-ink)",
              }}
            >
              {float.v > 0 ? "+" : "−"}
              {Math.abs(float.v / 1000)}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {/* The page edges flash with the hit. */}
      <AnimatePresence>
        {float && (
          <motion.div
            key={`edge-${float.n}`}
            aria-hidden
            className="fixed inset-0 z-40 pointer-events-none"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0, transition: { duration: 0.5, ease: "easeOut" } }}
            exit={{ opacity: 0 }}
            style={{
              boxShadow: `inset 0 0 0 6px ${float.v > 0 ? "var(--sq-good)" : "var(--sq-bad)"}, inset 0 0 140px ${
                float.v > 0 ? "rgba(28,163,94,0.45)" : "rgba(217,74,74,0.55)"
              }`,
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
