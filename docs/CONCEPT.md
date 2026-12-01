# PokéFinder: decision log

The game is PokéFinder (D16); it was "Pokémon Speed Quiz" while in progress,
and the folder keeps the `speed-quiz` slug. The game is Paul's own idea:
he turned down a Connections-style game because one already exists.

Each decision is written so a later session does not reopen it. If a request
conflicts with one, raise the conflict with Paul instead of quietly changing
the behaviour.

## D1. The core rules (Paul's spec, 2026-11-11)

A clock counts down from 90 seconds (60 until D18). Each Pokémon is described by four hints in
a fixed order: its level-up learnset, its base stats, its evolution
relationship, and its silhouette. The first hint shows straight away. A
correct guess adds 10 seconds and moves to the next Pokémon. A wrong guess
costs 5 seconds (2 until D18) and reveals the next hint. Once all four hints
are showing, each wrong guess still costs 5 seconds, and the player keeps guessing until
they name the Pokémon or the clock runs out. The constants live at the top of
`src/store/useGame.ts`.

## D2. Arcade and Daily

Arcade mode keeps going until the clock runs out. It records the five best
runs, ranked by how many Pokémon were named and then by the highest clock.
Each run keeps the ordered list of Pokémon and how many hints each one needed.
The game also keeps lifetime totals.

Daily mode gives everyone the same six Pokémon in the same order on a local
date. The score is the time left after the sixth, or the number named if the
clock ran out first. Each day allows one attempt, as Wordle does (Paul accepted
this recommendation). Quitting a Daily ends it where it stands.

## D3. The pool is Gen 1 to 5

The pool is National Dex #1–649, default forms only. That matches the Black
and White sprite set exactly. Learnsets are Black 2 and White 2 level-up moves,
so every learnset comes from the same game. Evolutions that lead to or from a
Gen 6+ species are left out, so Eevee lists seven evolutions, without Sylveon.
Base stats and move types use current values, because those are the numbers
players look up today. This means Charm shows as Fairy.

## D4. Move types are shown in the learnset (Paul, 2026-11-11)

The plan proposed hiding move types to keep the first hint hard. Paul chose to
show them because the clock is already the difficulty. Each move carries a
small pill in the canonical type colour. This is the only decorative-looking
colour in the game, and it still carries meaning.

## D5. Name matching forgives spelling (Paul, 2026-11-11)

Paul asked for autocorrect and autofill so spelling never slows a player down.
`src/lib/match.ts` ignores case, accents, punctuation and spaces (♀ and ♂
become f and m), then ranks exact names first, then names that start with the
text, then names that contain it, then near-misses. Near-misses allow one typo
for 3 to 5 letters, two for 6 to 8, and three beyond that, with adjacent
letter swaps counting as one typo. The top match autofills as grey text, which
Tab or the right arrow accepts. Enter guesses the highlighted suggestion.
Text that matches no Pokémon costs nothing, and names already guessed wrong
for the current Pokémon cannot be picked again.

## D6. How the hints look

The learnset is a list of level and move name in large type with a type pill,
split into two columns when it runs past nine moves. A line at the top of the card says it is the Gen V moveset from Black 2 and White 2 (Paul asked for this so players know which game the moves come from). Base stats are six ink
bars drawn on a 180 scale, with the number beside each bar and the total
underneath. The evolution hint is written in sentences that never name a relative ("It
evolves at level 16 into" followed by a silhouette; see D17). The silhouette
is the Black and White sprite filled solid ink.

On desktop every hint card has a fixed place in a three-column grid, and cards
not yet shown sit there as hatched placeholders. On a phone, the newest hint
comes first, followed by the next locked card, and the rest stay hidden.

## D7. The clock

The clock shows tenths of a second and turns red only in the last 10 seconds.
Every change floats beside it in green or red. It stops for 1.5 seconds while
a correctly named Pokémon is revealed, so the reveal costs nothing. Switching
tabs pauses the clock and hides the hints behind a PAUSED card with a Resume button. The
clock is committed to localStorage every half-second, and a run restored after
a reload comes back paused, so reloading cannot win time back.

## D8. The guess field sits at the top

The plan put the guess field at the bottom of the screen. It moved to the top,
directly under the clock, because on a phone the keyboard covers the bottom
half. With the field at the top, the clock, the field and the suggestions stay
visible while typing.

## D9. The look is PokéMAPs' "field guide, turned up", with colour from the games

The game uses PokéMAPs' type and card style: a white page, very large M PLUS
Rounded 1c type, and chunky ink-outlined cards with a hard drop shadow. All
motion uses one hang grammar (`src/lib/motion.ts`): things rise fast and hold,
then fall away.

On 2026-11-11 Paul asked for more colour and more game art, so the colour now
comes from the games themselves:

- The Daily card is Poké Ball red and the Arcade card is Great Ball blue.
- The four hints are marked by a Poké, Great, Ultra and Master Ball, the same
  ladder PokéMAPs uses. The balls appear on each hint card and as the row under
  the guess field, and they light up as each hint is shown.
- Base stat bars are coloured by value, from red for low stats to teal for
  very high ones.
- The silhouette and the reveal stand on a grass battle base.
- The evolution hint shows the item each method needs (Fire Stone, Metal Coat,
  Prism Scale), or a Rare Candy for a level-up.
- The start screen opens on an overworld route: a tree line, one flower bed,
  a pond and four animated Pokémon drawn from a hand-picked list of friendly
  ones (Pikachu, Eevee, the starters, Psyduck at the pond and so on). Today's
  Daily Pokémon are never among them. Paul found random picks and dense
  flower fields messy, so both were cut back.
- A forest border sits at the foot of the start and result pages.
- A round is played in a forest clearing: grass with trees down both sides
  and along the bottom, fixed behind the hint cards. Paul suggested gym
  locations, but neither project has gym art, so the backdrop reuses the
  route art for consistency.
- The red and blue mode cards are cel-shaded with hard-edged light and shadow
  bands, a highlight along the top, a darker lip at the bottom and a faint
  Poké Ball drawn into the corner.

The clock's green and red still mean time gained and time lost.

## D12. Cards carry no eyebrow labels or taglines (Paul, 2026-11-11)

Paul rejected the first mode cards. They had a small, faint uppercase label in
the corner ("DAILY #1", "ARCADE"), a tagline title ("Today's six", "As far as
you can go") and subtext beneath it, and he called that pattern AI-generic. A
card's title is now the thing itself ("Daily #1", "Arcade"). Under the title
is something concrete: six Poké Balls, the best run's sprites, or today's
result. One plain sentence follows, then the button. The same rule replaced
the "HINT 1" labels with ball icons and the "DAILY #1" eyebrows on the run and
result screens.

## D14. Every change to the clock lands as a hit (Paul, 2026-11-11)

Paul wanted to see and feel each guess. A wrong guess shows an impact frame
for about 110 ms: an ink starburst behind white digits. The clock then shakes
hard, the "−2" bursts out, and the page edges flash red. A correct guess does
the same in green, but punches the clock upward instead of shaking it. All of
this lives in `src/components/Clock.tsx`.

## D15. How to play opens on the first visit

The first time a player opens the game, How to play appears as a popup with
the four hint balls and the list of rules. It stays closed after "Got it"
(`seenHowTo` in the store). The same content stays on the start page.

## D13. How to play is a list of plain facts

Paul asked for How to play to be concise and specific with no decorative
sentence structure. It is a list of one-line facts, and the learnset line uses
his wording: "Learnsets are the moves a Pokémon learns via level-up in Black 2
and White 2." The Learnset card itself says "Gen V level-up moves from Black 2
and White 2."

## D10. Assets and posture

All data comes from PokéAPI's published CSV dump and all sprites from the
PokéAPI sprite collection. Both are fetched once at build time by
`pipeline/build-content.mjs` and bundled, so the game never hotlinks or calls
an API. The game is free and non-commercial: there are no ads, no donation
links and no analytics, and the footer credits Nintendo, Game Freak and The
Pokémon Company.

## D11. The share text

The Daily share text names no Pokémon. It gives the puzzle number, the time
left, one square per Pokémon for the last hint needed (🟩 learnset, 🟨 stats,
🟧 evolution, 🟥 silhouette, ⬛ not reached), and the link. Emoji are allowed
here because the share text is clipboard text, not interface chrome.

## Open

- The name.
- The self-playing tour and the film. Paul chose to build these after he has
  played the game.
- Deploying to GitHub Pages. The workflow file is in place, but nothing has
  been pushed.

## D16. The name is PokéFinder, with the Poké Radar as its logo

Decided 2026-11-11 by Paul. The game is called PokéFinder. The Poké Radar item sprite sits beside the title
on the start screen and is the favicon, and the share string starts with
"PokéFinder #N" (since D18 it names the date instead). PokéMAPs uses the Town Map item sprite the same way, and its
"Try the PokéFinder game" button sits under its Hints card (at the bottom on a
phone). The folder slug, the persist key `speed-quiz` and the rest of the
design stay as they were. The game deploys from the `pokefinder` repo.

## D17. The evolution hint shows relatives as silhouettes, never by name

Decided 2026-11-11 by Paul. Naming the Pokémon it evolves from or into gave the
answer away (Sentret's hint read "It evolves into Furret at level 15"). Each
step now reads as the method first, then a black silhouette of the relative:
"It evolves at level 15 into" followed by Furret's silhouette, or "It evolves at
level 20 from" followed by Nincada's. The item icon still sits beside the
method. Two method phrases were reworded so no name leaks through them:
Shedinja's "when Nincada evolves" is now "at level 20 with a spare party slot",
and items starting with a vowel take "an". Trade partners (Shelmet, Karrablast)
and party requirements (Remoraid) are still named, because neither is the
answer or the relative shown. This replaces the sentence form described in D6.

## D18. A 90-second start, a 5-second miss, no Daily number, and past Dailies

Decided 2026-12-01 by Paul. The clock now starts at 90 seconds, and a wrong
guess costs 5 seconds instead of 2. A correct guess still adds 10.

The Daily is no longer numbered. The card and the run header just say
"Daily", the result screen says "today's Daily", and the share text names the
date instead of a count ("PokéFinder Daily, Dec 1: 1:12.4 left"). Paul did
not want a counter showing how long the game has been running. The puzzle
number still drives the seed internally and still keys the saved results.

Scrolling down the start screen now shows Past Dailies. Every day since launch
is listed, newest first, by its date. A day you played shows your result and
its six tiles. A day you missed shows six grey balls and a "Play this day"
button, and it can be played once, under the same one-try rule as today. Six
days show at first, and a button shows the older ones. A past day's run header
reads "Daily, Nov 29", and its result screen names the date. The store refuses
a day before launch or after today.

