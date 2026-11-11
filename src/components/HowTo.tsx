import { AnimatePresence, motion } from "framer-motion";
import { POKEMON } from "../lib/content";
import { hang, press } from "../lib/motion";
import { HintBall, HINT_TITLES } from "./Hints";

export function HowToList() {
  return (
    <ul className="flex flex-col gap-3 text-[19px] sm:text-[20px] leading-snug text-[var(--sq-text-2)]">
      <li>You start with 60 seconds.</li>
      <li>Each Pokémon has four hints: its learnset, its base stats, its evolutions and its silhouette.</li>
      <li>A correct guess adds 10 seconds.</li>
      <li>A wrong guess takes away 2 seconds and shows the next hint.</li>
      <li>Type a name and press Enter. Small spelling mistakes are fine.</li>
      <li>The pool is all {POKEMON.length} Pokémon from Gen 1 to Gen 5.</li>
      <li>Learnsets are the moves a Pokémon learns via level-up in Black 2 and White 2.</li>
    </ul>
  );
}

/** The four hints in order, each with its ball. */
export function HintLadder() {
  return (
    <div className="grid grid-cols-4 gap-2">
      {HINT_TITLES.map((t, i) => (
        <div key={t} className="flex flex-col items-center gap-2 rounded-[var(--sq-radius-sm)] bg-[var(--sq-well)] py-3">
          <HintBall n={i + 1} on />
          <span className="text-[14px] sm:text-[16px] font-extrabold text-center leading-tight">{t}</span>
        </div>
      ))}
    </div>
  );
}

/** Shown once, on a player's first visit. */
export default function HowToModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4 py-6 overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            {...hang}
            role="dialog"
            aria-modal="true"
            aria-labelledby="howto-title"
            className="card p-6 sm:p-8 w-full max-w-[560px]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="howto-title" className="text-[36px] sm:text-[44px] font-black leading-none">
              How to play
            </h2>
            <div className="mt-6">
              <HintLadder />
            </div>
            <div className="mt-6">
              <HowToList />
            </div>
            <motion.button {...press} className="btn btn-primary mt-8" onClick={onClose} autoFocus>
              Got it
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
