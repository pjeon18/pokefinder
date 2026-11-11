/**
 * One motion vocabulary (Paul's "hang" grammar): things rise fast, slow at
 * the top and hold; exits fall away with gravity. Taps answer instantly.
 */
export const HANG_IN = { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const };
export const HANG_OUT = { duration: 0.28, ease: [0.55, 0, 1, 0.45] as const };
export const RISE = 56;
export const STAGGER = 0.08;
export const press = { whileTap: { scale: 0.96, y: 2 }, transition: { type: "spring", stiffness: 700, damping: 30 } } as const;

export const hang = {
  initial: { opacity: 0, y: RISE },
  animate: { opacity: 1, y: 0, transition: HANG_IN },
  exit: { opacity: 0, y: RISE * 0.6, transition: HANG_OUT },
};

/** m:ss.t */
export function fmtClock(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 100));
  const s = Math.floor(t / 10);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}.${t % 10}`;
}
