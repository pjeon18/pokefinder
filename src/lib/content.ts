import data from "../content/pokemon.json";
import { asset } from "./assets";

export type Move = [level: number, name: string, type: string];
export interface EvoLink {
  id: number;
  name: string;
  how: string;
  item: string | null;
}
export interface Pokemon {
  id: number;
  name: string;
  gen: number;
  types: string[];
  stats: number[]; // hp atk def spa spd spe
  learnset: Move[];
  from: EvoLink | null;
  into: EvoLink[];
}

export const POKEMON = data as unknown as Pokemon[];
export const byId = new Map(POKEMON.map((p) => [p.id, p]));
export const POOL_IDS = POKEMON.map((p) => p.id);

export const STAT_LABELS = ["HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"];

export const spriteStatic = (id: number) => asset(`sprites/static/${id}.png`);
export const spriteAnimated = (id: number) => asset(`sprites/animated/${id}.gif`);
export const itemIcon = (slug: string) => asset(`items/${slug}.png`);
export const scene = (name: string) => asset(`scene/${name}.png`);

/** Hint n is marked with the nth ball, the way PokéMAPs numbers its hints. */
export const HINT_BALLS = ["poke-ball", "great-ball", "ultra-ball", "master-ball"];
export const ballIcon = (n: number) => asset(`balls/${HINT_BALLS[n - 1]}.png`);

/** Base stat colour by value, the way battle sims shade them. */
export function statColor(v: number): string {
  if (v < 50) return "#e0533f";
  if (v < 80) return "#ee8a2a";
  if (v < 100) return "#e3b51c";
  if (v < 120) return "#4fb548";
  return "#1f9e8f";
}

/** The canonical type palette, used only to label move types. */
export const TYPE_COLOR: Record<string, string> = {
  Normal: "#9a9a78",
  Fire: "#e8742f",
  Water: "#4f7fe0",
  Electric: "#e0b416",
  Grass: "#5fa83a",
  Ice: "#68bfbf",
  Fighting: "#b0302a",
  Poison: "#9440a0",
  Ground: "#c9a35a",
  Flying: "#8f7fe0",
  Psychic: "#ec4f7f",
  Bug: "#98a820",
  Rock: "#a8913a",
  Ghost: "#6a5590",
  Dragon: "#6a3ef0",
  Dark: "#6a5848",
  Steel: "#9a9ab8",
  Fairy: "#d9789a",
};
