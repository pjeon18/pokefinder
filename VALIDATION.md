# Validation

Latest run on 2026-11-11, after the forest, impact and popup pass (D9, D14,
D15): 40 of 40 checks passed at both widths. The four new checks confirm that
How to play opens on the first visit and stays closed afterwards. Screenshot
`*-02b-wrong-hit.png` catches a wrong-guess impact mid-animation.

Earlier run on 2026-11-11 after the colour and scenery pass (D9, D12, D13). The
timing checks now press Enter inside the page and measure the clock across
that one key press, because wall-clock timing failed while the machine was
under heavy load (load average 64 to 226 from other sessions). Under that load
one run also stalled with the guess field disabled; the next run passed all 36.

First run on 2026-11-11 against the dev server with `node scripts/check.mjs shots`
(headless Chromium at 1440×900 and at 390×844 with 2× pixels). All 36
assertions passed at both widths. `npx tsc -b` and `npm run build` are clean;
the only warning is the bundle size, which comes from the inlined Pokémon data.

| Requirement (Paul's spec) | How it was checked | Result |
|---|---|---|
| The first hint shows when a Pokémon appears. | A Daily starts with six queued and `hints === 1`. | Pass |
| A wrong guess costs 5 seconds and shows the next hint (2 before D18). | The clock drops by 5.0 s across the Enter press, and `hints` goes to 2. | Pass |
| Hints stop at four, and wrong guesses still cost time. | A fifth wrong guess leaves `hints` at 4 and adds to the wrong list. | Pass |
| A correct guess adds 10 seconds and moves on. | The clock rises by 10.0 s across the Enter press, and the status becomes `reveal`, then `playing` on the next Pokémon. | Pass |
| The reveal costs no time. | The clock is stopped (`runningSince` is null) during the reveal. | Pass |
| Spelling is forgiven (D5). | "Fafetch’d" names Farfetch’d. | Pass |
| Text that matches no Pokémon costs nothing. | Typing "zzqqxx" and pressing Enter changes neither the hints nor the clock. | Pass |
| Daily is six Pokémon, the same for everyone, and its score is the time left. | The Daily finishes after six with `endMs` recorded; the queue comes from `seededPick(puzzle)`. | Pass |
| Daily keeps the hints per Pokémon for sharing. | The recorded `hints` match the play (4, then 2 on the third). | Pass |
| Daily allows one attempt per day. | The play button is gone after finishing, and `startDaily()` does nothing. | Pass |
| Daily results persist. | The result survives a reload. | Pass |
| Arcade tracks the highest clock at any point. | `peakMs` is about 88 s after three quick solves. | Pass |
| Arcade ends at zero and keeps the best run, its count and its order. | `arcadeBest[0]` has count 3 and three ordered entries. | Pass |
| Pausing stops the clock and hides the hints. | The clock is unchanged across 400 ms; screenshot `*-08-paused.png`. | Pass |
| Both widths lay out without sideways scrolling. | `scrollWidth - innerWidth` is 0 at 1440 and at 390. | Pass |
| There are no runtime errors. | No page or console errors were seen in either run. | Pass |

## Data spot checks

These were checked by hand in `pokemon.json` after the pipeline run:

- Eevee lists seven evolutions without Sylveon.
- Tyrogue's three branches are worded by its Attack and Defense comparison.
- Shedinja, Escavalier (traded for Shelmet), Mantine (with Remoraid in the
  party), Mr. Mime (after learning Mimic) and Burmy (female and male branches)
  are all worded correctly.
- Unown's only move is Hidden Power, and Smeargle's are all Sketch.
- All 649 Pokémon have a Black 2 and White 2 learnset and base stats. The
  pipeline fails the build if any are missing.

## Addendum 2026-11-11: evolution hint without names (D17)

- Sentret reads "It evolves at level 15 into" with Furret's silhouette; Shedinja
  reads "It evolves at level 20 with a spare party slot from" with Nincada's;
  Ninjask reads "It evolves at level 20 from"; Eevee lists its seven methods,
  each with its stone icon where it has one and a silhouette. Checked by
  screenshot at 1440 and 390.
- No evolution method in the data contains the name of the Pokémon it belongs
  to or of the relative it points at.
- `npx tsc -b`, `npm run build` and `scripts/check.mjs` (40/40) pass.

## Addendum 2026-12-01: 90-second start, 5-second miss, past Dailies (D18)

- `scripts/check.mjs` passes 46 of 46 at 1440 and 390. The new checks cover the
  5-second miss, a future day being refused, no "Daily #" or "PokéFinder #"
  text anywhere on the start screen, and "Play this day" buttons for missed
  days. The arcade peak check now expects more than 90 seconds.
- With two seeded past results, Past Dailies shows the finished day with its
  time left and tiles, the day that ran out as "2 of 6" with the unreached
  Pokémon faint, and every other day with grey balls and "Play this day".
  Clicking the first one starts the missed day, and the header reads
  "Daily, Nov 29". Checked by screenshot at 1440 and 390, with no page errors.

## Not checked

- I have not tested the game on a physical phone. The on-screen keyboard
  layout was reasoned about but not seen.
- I checked clipboard sharing by code path only, because headless Chromium
  blocks clipboard access.
