import { fmtClock } from "./motion";
import type { DailyRecord } from "../store/useGame";
import { DAILY_COUNT } from "../store/useGame";
import { dayShort } from "./seed";

/** One square per Pokémon for how many hints it took. Emoji are fine here:
 * this is clipboard text, not interface chrome (same rule as PokéMAPs). */
const SQUARE = ["", "🟩", "🟨", "🟧", "🟥"];
export const HINT_SQUARE_LEGEND = [
  ["🟩", "learnset only"],
  ["🟨", "base stats"],
  ["🟧", "evolution"],
  ["🟥", "silhouette"],
  ["⬛", "not reached"],
];

export function dailyShare(rec: DailyRecord): string {
  const squares = Array.from({ length: DAILY_COUNT }, (_, i) =>
    rec.solved[i] ? SQUARE[rec.solved[i].hints] : "⬛"
  ).join("");
  const head =
    rec.endMs != null
      ? `PokéFinder Daily, ${dayShort(rec.puzzle)}: ${fmtClock(rec.endMs)} left`
      : `PokéFinder Daily, ${dayShort(rec.puzzle)}: ${rec.solved.length} of ${DAILY_COUNT} before time ran out`;
  return `${head}\n${squares}\n${location.origin}${location.pathname}`;
}
