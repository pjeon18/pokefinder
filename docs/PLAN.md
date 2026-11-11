# Pokémon speed quiz: build plan

Status: approved by Paul on 2026-11-11 with two changes (move types are shown, and name matching forgives spelling). See CONCEPT.md for the decisions as built.

## What the game is

A clock counts down. One Pokémon at a time is described through four hints that
appear in a fixed order: its level-up learnset, then its base stats, then its
evolution relationship, then its silhouette. The first hint is visible when the
Pokémon appears. A correct guess adds 10 seconds and moves to the next Pokémon.
A wrong guess costs 2 seconds and reveals the next hint. After the fourth hint
there is nothing left to reveal, so each wrong guess only costs 2 seconds. The
run ends when the clock reaches zero, or in Daily mode when the sixth Pokémon is
named.

Arcade mode keeps going for as long as the clock lasts. It records your best
runs: how many Pokémon you named, the order you named them in, and the highest
the clock reached at any point in the run.

Daily mode gives everyone the same six Pokémon in the same order on a given
date. Its score is the time left on the clock when you name the sixth one.

## What it reuses from PokéMAPs and Pocket Tactics

- The stack is the same as PokéMAPs: React 18, TypeScript, Vite, Tailwind,
  Zustand with localStorage persistence, and Framer Motion.
- The daily seed is PokéMAPs' `seed.ts` as it stands: a local-midnight puzzle
  number from a launch epoch, and `mulberry32` with `seededPick` for every
  daily choice. Nothing in the daily path calls `Math.random()`.
- The pipeline follows PokéMAPs' pattern. A Node script fetches once, caches
  every response in `pipeline/cache/` (gitignored), throttles, and writes static
  JSON into `src/content/`. The shipped game makes no API calls.
- `asset()` handles base-path-safe URLs so the game survives a GitHub Pages
  subpath.
- The design language is PokéMAPs' "field guide, turned up": a white page, very
  large M PLUS Rounded 1c type, chunky ink-outlined cards with hard drop
  shadows, IBM Plex Mono for small labels, and colour used only for meaning.
  This makes it a third member of the same Pokémon family rather than a new
  look.
- The sprites are the Gen 5 Black and White set, the same art Pocket Tactics
  uses. Static PNGs drive the silhouette, and the animated GIF plays when the
  Pokémon is revealed. Both are downloaded at build time and bundled, never
  hotlinked (PokéMAPs' rule). Pocket Tactics hotlinks its sprites, so
  only the art carries over, not the loading method.
- The type-ahead search follows PokéMAPs' `SearchBar` and is rebuilt for
  Pokémon names.
- The project keeps PokéMAPs' fan-project posture: it is free, has no ads or
  donation links, and the footer credits Nintendo, Game Freak and The Pokémon
  Company.
- It has a `?debug` panel with these controls: day offset, reveal the answer,
  set the clock, and reset.

PokéMAPs' own sprite folders only hold the species that appear in its
locations, and they are split across five game eras, so they cannot cover a
whole Pokédex. The quiz needs one consistent set for every Pokémon in the pool.

## Data source

The source is PokéAPI's published CSV dump (`PokeAPI/pokeapi/data/v2/csv`),
fetched once. About eight files cover everything: `pokemon_moves`,
`pokemon_stats`, `pokemon_species`, `pokemon_evolution`,
`pokemon_species_names`, `move_names` and `version_groups`. This takes eight
requests instead of roughly 1,600 API calls. All the URLs were checked today
and return 200.

- Learnsets come from Black 2 and White 2 level-up moves, which cover every
  Pokémon from Gen 1 to Gen 5. A learnset is shown as it was in one game, so
  every entry comes from the same game.
- Base stats use current values. Gen 6 changed a few of them, and current values
  are the numbers players look up today.
- Evolutions record the species before and after, plus the trigger: a level,
  an item, a trade, friendship or another condition.
- The pool uses default forms only, so there is one Deoxys and one Rotom.
- The output is one `pokemon.json`, around 300 KB raw and 60 KB gzipped,
  plus about 2 MB of PNGs and about 10 MB of GIFs.

## How each hint looks

1. **Learnset.** The level-up moves are listed as rows with the level on the
   left and the move name on the right, in level order. They are set in large
   type with no move types, so the first hint stays hard.
2. **Base stats.** Six horizontal bars for HP, Attack, Defense, Sp. Atk,
   Sp. Def and Speed, with the number beside each bar and the total underneath.
   Bars share one ink colour because the length carries the information.
3. **Evolution.** One or two sentences, such as "It evolves from Charmander at
   level 16. It evolves into Charizard at level 36." or "It does not evolve."
   Branching families list each branch, and the unknown Pokémon's own slot in
   the chain is a blank.
4. **Silhouette.** The sprite filled solid ink, drawn large with pixelated
   scaling.

When a hint is revealed it rises in using the hang motion: a fast rise that
slows at the top, then holds. Earlier hints stay visible and step back slightly.

## Guessing

You type, and a list of up to six Pokémon names appears. Matching ignores
accents, punctuation and spaces, so "farfetchd", "mr mime" and "flabebe" all
match. Enter picks the top match. The game only counts a name it recognises as
a guess, so a typo never costs time. Names you have already guessed for the
current Pokémon are greyed out.

## The clock

- The clock shows tenths of a second in very large tabular figures. It turns
  red in the last 10 seconds, and that is the only time it changes colour.
- Each change floats beside the clock: "+10" in green, "−2" in red.
- The clock stops for about 1.5 seconds while the sprite is revealed after a
  correct guess, so the reveal takes no time from your run.
- If you switch tabs, the clock pauses and the hints are hidden until you
  return. This stops you looking up an answer while the clock is paused.
- When the clock reaches zero, the game shows the Pokémon you missed and then
  the run summary.

## Where it's stored (localStorage)

- **Arcade:** the top five runs. Each run records the date, the number named,
  the ordered list of Pokémon with the hints each one needed, and the highest
  the clock reached. The game also keeps lifetime totals.
- **Daily:** a result for each puzzle number with the time left (or how many
  were named, if the clock ran out) and the hints used per Pokémon. It also
  keeps your best time left ever and a streak of days played.

## Daily share text

Share text carries no spoilers. It uses emoji, as PokéMAPs' share text does,
because it is clipboard text rather than part of the interface. It has one
square per Pokémon showing how many hints it took:

```
<Name> #12 — 0:47.3 left
🟩🟨🟩🟥🟧🟩
https://pjeon18.github.io/<slug>/
```

The squares mean: 🟩 learnset only, 🟨 stats, 🟧 evolution, 🟥 silhouette,
⬛ not reached.

## Screens

The app is a single screen with three states:
1. **Start.** Two large mode buttons, Daily (with today's number) and Arcade.
   Beneath them are your best results and a short How to play written in full
   sentences.
2. **Run.** The clock at the top, the hint stack in the middle and the guess
   field fixed at the bottom. At 390 px the guess field stays above the
   keyboard.
3. **Result.** For Arcade, the run's Pokémon in order as sprites with their
   hint counts, and the highest clock. For Daily, the six Pokémon, the time
   left, the share button and a countdown to tomorrow's puzzle.

## Project setup

The project goes in its own folder, `assets/<slug>/`, as its own git repo with
nothing pushed. It gets port 5540 in `assets/.claude/launch.json`. The project
has its own `CLAUDE.md`, a README covering setup and data sources, and a
`VALIDATION.md` checked at 1440 px and 390 px.

## Decisions Paul needs to make

1. The starting clock. I recommend 60 seconds for both modes. To finish Daily,
   you then need to average about 20 seconds per Pokémon, because six correct
   guesses add 60 seconds to the 60 you start with.
2. The generations in the pool. I recommend Gen 1 to 5 (649 Pokémon), because
   it matches the Black and White sprite set and the B2W2 learnsets exactly.
   Adding Gen 6 to 9 would mix 3D-render sprites in with the pixel art and
   needs learnsets from several different games.
3. How many Daily attempts you get. I recommend one attempt a day, the way
   Wordle works. A second attempt would mean playing six Pokémon you already
   know.
4. The name. A working slug is enough to start the build. I'd avoid "Who's
   That Pokémon?" because it is the anime's own segment.
5. The tour and the film. The three-deliverables rule asks for a self-playing
   tour and a film eventually. I recommend building them after you have played
   the game.
