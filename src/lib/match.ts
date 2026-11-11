/**
 * Forgiving name matching. This is a speed game, so spelling should never be
 * the obstacle: accents, punctuation, spaces and case are ignored, and small
 * typos still find the Pokémon you meant ("charzard" finds Charizard).
 */
import { POKEMON, type Pokemon } from "./content";

export function normalize(s: string): string {
  return s
    .replace(/♀/g, "f")
    .replace(/♂/g, "m")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const INDEX = POKEMON.map((p) => ({ p, key: normalize(p.name) }));

/** Optimal-string-alignment distance (Levenshtein plus adjacent swaps). */
function distance(a: string, b: string, cap: number): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const prev2 = new Array(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      rowMin = Math.min(rowMin, v);
    }
    for (let j = 0; j <= b.length; j++) prev2[j] = prev[j];
    prev = cur;
    if (rowMin > cap) return cap + 1;
  }
  return prev[b.length];
}

/** How many typos a query of this length is allowed. */
const allowance = (len: number) => (len < 3 ? 0 : len < 6 ? 1 : len < 9 ? 2 : 3);

export interface Suggestion {
  p: Pokemon;
  /** true when the typed text is the start of the name, so it can autofill. */
  prefix: boolean;
}

/**
 * Ranked suggestions for what has been typed. Exact names first, then names
 * that start with the text, then names that contain it, then near-misses
 * (typos measured against the whole name and against its opening letters).
 */
export function suggest(query: string, limit = 6): Suggestion[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: { p: Pokemon; score: number; prefix: boolean }[] = [];
  const cap = allowance(q.length);
  for (const { p, key } of INDEX) {
    if (key === q) {
      scored.push({ p, score: 0, prefix: true });
      continue;
    }
    if (key.startsWith(q)) {
      scored.push({ p, score: 1 + key.length / 100, prefix: true });
      continue;
    }
    if (q.length >= 3 && key.includes(q)) {
      scored.push({ p, score: 2 + key.length / 100, prefix: false });
      continue;
    }
    if (cap === 0) continue;
    const whole = distance(q, key, cap);
    const head = distance(q, key.slice(0, q.length), cap);
    const d = Math.min(whole, head + 0.5);
    if (d <= cap) scored.push({ p, score: 3 + d + key.length / 1000, prefix: false });
  }
  scored.sort((a, b) => a.score - b.score || a.p.id - b.p.id);
  return scored.slice(0, limit).map(({ p, prefix }) => ({ p, prefix }));
}
