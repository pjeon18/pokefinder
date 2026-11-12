/**
 * Content pipeline. Fetches PokéAPI's published CSV dump once (cached in
 * pipeline/cache/csv, gitignored), downloads the Gen 5 Black/White sprites
 * (static PNG for silhouettes, animated GIF for reveals) into public/sprites,
 * and writes src/content/pokemon.json. The shipped game makes no API calls.
 *
 * Scope: National Dex #1–649 (Gen 1–5). Learnsets are Black 2 / White 2
 * level-up moves. Evolutions are limited to Gen 1–5 species so the world is
 * consistent with that game. Base stats are current values.
 *
 * Safe to re-run: a warm cache makes every download a no-op.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CACHE = path.join(ROOT, "pipeline", "cache");
const UA = "speed-quiz-content-pipeline/0.1 (free fan project; github.com/pjeon18)";
const CSV_BASE = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv";
const SPRITE_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white";

const MAX_DEX = 649;
const VG_B2W2 = 14;
const VG_BW = 11;
const EN = 9;

let lastCall = 0;
async function throttled(ms) {
  const wait = Math.max(0, lastCall + ms - Date.now());
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
}

async function cachedFetch(url, file, throttleMs) {
  try {
    return await fs.readFile(file);
  } catch {
    /* miss */
  }
  await throttled(throttleMs);
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, buf);
  return buf;
}

/** Minimal RFC 4180 parser (quoted fields may hold commas and newlines). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [head, ...body] = rows.filter((r) => r.length > 1 || r[0] !== "");
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

async function csv(name) {
  const buf = await cachedFetch(`${CSV_BASE}/${name}.csv`, path.join(CACHE, "csv", `${name}.csv`), 1000);
  return parseCsv(buf.toString("utf8"));
}

const num = (s) => (s === "" || s == null ? null : Number(s));

// ——— load ———
const [
  speciesRows,
  speciesNames,
  stats,
  moves,
  moveNames,
  typeNames,
  pokeMoves,
  evolutions,
  itemNames,
  locationNames,
  pokemonTypes,
  items,
] = await Promise.all(
  [
    "pokemon_species",
    "pokemon_species_names",
    "pokemon_stats",
    "moves",
    "move_names",
    "type_names",
    "pokemon_moves",
    "pokemon_evolution",
    "item_names",
    "location_names",
    "pokemon_types",
    "items",
  ].map(csv)
);

const enName = (rows, idKey) => {
  const m = new Map();
  for (const r of rows) if (num(r.local_language_id) === EN) m.set(num(r[idKey]), r.name);
  return m;
};
const speciesName = enName(speciesNames, "pokemon_species_id");
const moveName = enName(moveNames, "move_id");
const typeName = enName(typeNames, "type_id");
const itemName = enName(itemNames, "item_id");
const locationName = enName(locationNames, "location_id");
const itemSlug = new Map(items.map((i) => [num(i.id), i.identifier]));
const moveType = new Map(moves.map((m) => [num(m.id), typeName.get(num(m.type_id))]));

const species = new Map();
for (const s of speciesRows) {
  const id = num(s.id);
  if (id > MAX_DEX) continue;
  species.set(id, {
    id,
    gen: num(s.generation_id),
    from: num(s.evolves_from_species_id),
    legendary: s.is_legendary === "1" || s.is_mythical === "1",
  });
}

// ——— stats (pokemon id == species id for default forms 1–649) ———
const statOrder = [1, 2, 3, 4, 5, 6]; // hp atk def spa spd spe
const statsBy = new Map();
for (const r of stats) {
  const id = num(r.pokemon_id);
  if (id > MAX_DEX) continue;
  if (!statsBy.has(id)) statsBy.set(id, Array(6).fill(0));
  statsBy.get(id)[statOrder.indexOf(num(r.stat_id))] = num(r.base_stat);
}

const typesBy = new Map();
for (const r of pokemonTypes) {
  const id = num(r.pokemon_id);
  if (id > MAX_DEX) continue;
  if (!typesBy.has(id)) typesBy.set(id, []);
  typesBy.get(id)[num(r.slot) - 1] = typeName.get(num(r.type_id));
}

// ——— learnsets (B2W2 level-up; BW fallback) ———
const learnBy = new Map();
for (const r of pokeMoves) {
  const id = num(r.pokemon_id);
  const vg = num(r.version_group_id);
  if (id > MAX_DEX || num(r.pokemon_move_method_id) !== 1) continue;
  if (vg !== VG_B2W2 && vg !== VG_BW) continue;
  if (!learnBy.has(id)) learnBy.set(id, { [VG_B2W2]: [], [VG_BW]: [] });
  learnBy.get(id)[vg].push({ level: num(r.level), order: num(r.order) ?? 0, move: num(r.move_id) });
}
function learnset(id) {
  const sets = learnBy.get(id);
  const list = sets?.[VG_B2W2]?.length ? sets[VG_B2W2] : sets?.[VG_BW] ?? [];
  return list
    .sort((a, b) => a.level - b.level || a.order - b.order)
    .map((m) => [m.level, moveName.get(m.move), moveType.get(m.move)]);
}

// ——— evolution methods, written as sentence fragments ———
const TIME = { day: "during the day", night: "at night" };
function how(row) {
  const t = num(row.evolution_trigger_id);
  const parts = [];
  if (t === 1) {
    if (row.minimum_level) parts.push(`at level ${row.minimum_level}`);
    else if (row.minimum_happiness) parts.push("with high friendship");
    else if (row.minimum_beauty) parts.push("with high Beauty");
    else if (row.known_move_id) parts.push(`after learning ${moveName.get(num(row.known_move_id))}`);
    else if (row.location_id) parts.push(`when levelled up at ${locationName.get(num(row.location_id))}`);
    else if (row.held_item_id) parts.push(`when levelled up holding a ${itemName.get(num(row.held_item_id))}`);
    else if (row.party_species_id)
      parts.push(`when levelled up with ${speciesName.get(num(row.party_species_id))} in the party`);
    else parts.push("by levelling up");
    if (row.minimum_level && row.held_item_id) parts.push(`holding a ${itemName.get(num(row.held_item_id))}`);
    if (row.minimum_happiness && row.held_item_id) parts.push(`holding a ${itemName.get(num(row.held_item_id))}`);
    if (row.relative_physical_stats !== "") {
      const r = num(row.relative_physical_stats);
      parts.push(r > 0 ? "if Attack is higher than Defense" : r < 0 ? "if Defense is higher than Attack" : "if Attack and Defense are equal");
    }
    if (row.time_of_day && TIME[row.time_of_day]) parts.push(TIME[row.time_of_day]);
    if (row.gender_id) parts.push(num(row.gender_id) === 1 ? "(female only)" : "(male only)");
  } else if (t === 2) {
    if (row.held_item_id) parts.push(`when traded holding a ${itemName.get(num(row.held_item_id))}`);
    else if (row.trade_species_id) parts.push(`when traded for ${speciesName.get(num(row.trade_species_id))}`);
    else parts.push("when traded");
  } else if (t === 3) {
    parts.push(`with a ${itemName.get(num(row.trigger_item_id))}`);
    if (row.gender_id) parts.push(num(row.gender_id) === 1 ? "(female only)" : "(male only)");
  } else if (t === 4) {
    parts.push("at level 20 with a spare party slot");
  } else {
    parts.push("by a special method");
  }
  // "a Upgrade" reads wrong; vowel-initial items take "an".
  return parts.join(" ").replace(/\ba (?=[AEIOU])/g, "an ");
}

/** The icon shown beside an evolution method: the item it needs, or a Rare Candy for a level-up. */
function evoItem(row) {
  const id = num(row.trigger_item_id) ?? num(row.held_item_id);
  if (id != null) return itemSlug.get(id);
  if (num(row.evolution_trigger_id) === 1 && row.minimum_level) return "rare-candy";
  return null;
}

// Pick one evolution row per evolved species: rows tied to a Gen 1–5 version
// group (or to none), preferring the latest such version group.
const evoRow = new Map();
for (const r of evolutions) {
  const to = num(r.evolved_species_id);
  if (to > MAX_DEX) continue;
  const vg = num(r.version_group_id);
  if (vg != null && vg > VG_B2W2) continue;
  const prev = evoRow.get(to);
  const rank = vg ?? 0;
  if (!prev || rank > prev.rank) evoRow.set(to, { row: r, rank });
}

const intoBy = new Map();
for (const s of species.values()) {
  if (s.from == null || s.from > MAX_DEX) continue;
  if (!intoBy.has(s.from)) intoBy.set(s.from, []);
  intoBy.get(s.from).push(s.id);
}

const missing = [];
const out = [];
for (const s of [...species.values()].sort((a, b) => a.id - b.id)) {
  const ls = learnset(s.id);
  const st = statsBy.get(s.id);
  if (!ls.length || !st) missing.push(s.id);
  const evoFrom =
    s.from != null && s.from <= MAX_DEX
      ? {
          id: s.from,
          name: speciesName.get(s.from),
          how: evoRow.has(s.id) ? how(evoRow.get(s.id).row) : "",
          item: evoRow.has(s.id) ? evoItem(evoRow.get(s.id).row) : null,
        }
      : null;
  const evoInto = (intoBy.get(s.id) ?? []).map((to) => ({
    id: to,
    name: speciesName.get(to),
    how: evoRow.has(to) ? how(evoRow.get(to).row) : "",
    item: evoRow.has(to) ? evoItem(evoRow.get(to).row) : null,
  }));
  out.push({
    id: s.id,
    name: speciesName.get(s.id),
    gen: s.gen,
    types: typesBy.get(s.id),
    stats: st,
    learnset: ls,
    from: evoFrom,
    into: evoInto,
  });
}
if (missing.length) throw new Error(`missing learnset/stats for ${missing.join(", ")}`);

await fs.writeFile(path.join(ROOT, "src", "content", "pokemon.json"), JSON.stringify(out));
console.log(`pokemon.json: ${out.length} species`);

// ——— evolution item icons ———
const ITEM_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items";
const usedItems = new Set(out.flatMap((p) => [p.from?.item, ...p.into.map((l) => l.item)]).filter(Boolean));
await fs.mkdir(path.join(ROOT, "public", "items"), { recursive: true });
for (const slug of usedItems) {
  try {
    const buf = await cachedFetch(`${ITEM_BASE}/${slug}.png`, path.join(CACHE, "items", `${slug}.png`), 150);
    await fs.writeFile(path.join(ROOT, "public", "items", `${slug}.png`), buf);
  } catch (e) {
    console.warn(`  ! item icon ${slug}: ${e.message}`);
  }
}
console.log(`item icons: ${usedItems.size}`);

// ——— sprites ———
if (!process.argv.includes("--no-sprites")) {
  let n = 0;
  for (const p of out) {
    for (const [kind, ext, sub] of [
      ["static", "png", ""],
      ["animated", "gif", "animated/"],
    ]) {
      const dest = path.join(ROOT, "public", "sprites", kind, `${p.id}.${ext}`);
      const cache = path.join(CACHE, "sprites", kind, `${p.id}.${ext}`);
      const buf = await cachedFetch(`${SPRITE_BASE}/${sub}${p.id}.${ext}`, cache, 120);
      await fs.writeFile(dest, buf);
    }
    if (++n % 50 === 0) console.log(`sprites ${n}/${out.length}`);
  }
  console.log(`sprites done: ${n}`);
}
