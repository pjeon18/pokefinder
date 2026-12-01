# PokéFinder

This is a free, fan-made speed quiz. A clock counts down while you name
Pokémon from four hints that come in order: the level-up learnset, the base
stats, the evolution, and the silhouette. You start with 90 seconds. A correct
guess adds 10 seconds, and a wrong one costs 5 seconds and shows the next hint.
Arcade mode runs until the clock does, and Daily mode gives everyone the same
six Pokémon each day. Past Dailies, below the start screen, show how you did on
earlier days and let you play any day you missed.

## Setup

You need Node 20 or later.

```bash
npm install
npm run dev        # http://localhost:5540
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build
```

Add `?debug` to the URL for a gear button in the bottom-right corner. It can
shift the day, reveal or solve the current Pokémon, set the clock, clear
today's Daily and reset everything. In development, the store is available in
the console as `window.quizStore`.

## Data sources

The game makes no network calls for data. Everything is fetched once at build
time and committed:

- **Learnsets, base stats, evolutions, names and move types** come from
  [PokéAPI](https://pokeapi.co)'s published CSV dump
  (`PokeAPI/pokeapi/data/v2/csv`). Learnsets are Black 2 and White 2 level-up
  moves. Base stats and move types use current values.
- **Evolution item icons** (25 of them, from Fire Stone to Prism Scale, plus a
  Rare Candy for level-ups) come from the PokéAPI sprite collection, fetched by
  the same script.
- **Scenery** (grass, trees, flower fields, reeds, water) is cut from the tile
  sheets Paul supplied for Pocket Tactics (`../pocket-tactics/tiles-src/`) by
  `python3 -I pipeline/cut-scene.py`. The same script copies the Poké, Great,
  Ultra and Master Ball sprites from PokéMAPs and crops them to their pixels.
- **Sprites** are the Generation V Black and White sprites from the
  [PokéAPI sprite collection](https://github.com/PokeAPI/sprites). The static
  PNGs (2.5 MB) are used for silhouettes and lists. The animated GIFs (29 MB)
  play when a Pokémon is revealed, and each one only loads when it is needed.

To rebuild the data, run `npm run content`. The script caches every download
in `pipeline/cache/`, which is gitignored, so it only fetches on the first run.
It writes `src/content/pokemon.json` and `public/sprites/`. Add
`--no-sprites` (`node pipeline/build-content.mjs --no-sprites`) to rebuild
only the JSON.

## Checking it

With the dev server running on port 5540:

```bash
node scripts/check.mjs shots
```

The script plays a full Daily and an Arcade run at 1440 and 390 pixels wide
with headless Playwright, which it borrows from `../iso-prototype`. It checks
the timing rules, the hint ladder, the forgiving name matching, the one-attempt
Daily, pausing and saving, and it writes screenshots to `shots/`.

## Legal

This is a non-commercial fan project. Pokémon and all related names and images
are © Nintendo, Game Freak and The Pokémon Company. The project is not
affiliated with or endorsed by them.
