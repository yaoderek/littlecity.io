# 06b5 the chain's loose ends            (fix, by eye)
Model: Opus   Branch: studio/home/06b5-the-chains-loose-ends   From: lights/main at 6febaef2 or later
Starts: after Home 09 (the logbook) has merged and a browser is free: both are in `src/ui/lights/guide/`.
Browser: yes. About 60 turns: stop at 75 whatever is left, with the Result written.

## Why
06b3 played the first chain from the first sale to the Flag and mended three dead ends. Its Result lists
what it saw wrong and left. The worst cost 57 seconds of a first play: the note said "Tap the fire to build
it up", she tapped the fire with the House still in hand, and every tap laid a House on the fire's square
until her Blocks were gone.

## What the player gets
From the first sale to the Flag, every tap the guide asks for does the thing the note says, and every name
over a building is the name the note used.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/home-06b5/`. A commit after each line.

1. **Before any change, look.** `?empire=new&ready=first-mill`, seed 7: play to the fire's step with the
   House in hand and tap the fire three times. `before-fire-1.png` to `-3.png`. Open 06b3's `c7-fire.png`
   and `d7-fire.png` (`wt-studio-chain/.context/home-06b3/`) and say in a line each what they show.
2. **The fire takes the tap.** While the guide asks for the fire, a tap on the fire builds the fire up
   whatever is in her hand, and lays nothing; the piece stays in her hand for the next tap elsewhere. No
   piece can be laid on the fire's own square at any time. The fire's arrow comes down the moment another
   note is up. `fire-tap.png`; a test that the fire's step is never asked while the Flag is hers to plant,
   and a test that a tap on the fire with a House in hand lays no House.
3. **The bakery is a bakery.** Its name over it reads the word the note and the card use, in nine
   languages, and it is drawn as a finished building, not pale. `bakery-named.png`.
4. **The marked square is a good square.** The Flag's marked square is never a garden square, a field or
   the fire's; a square a villager stands on is still marked plainly; the mark shows against firelit sand
   (it was the sand's own colour). Where four squares are asked for, four are marked. `flag-square.png`,
   `field-squares.png`.
5. **A note never covers the tray.** A two-line note keeps clear of the tray's row of kinds at 1440 × 900
   and at 1024 × 700. `note-two-lines.png`, `note-two-lines-1024.png`.
6. **The tapped door is shown.** When a note says "this door", that home's bubble is the one marked
   (ringed as the tray's piece is ringed) until the note goes. `this-door.png`.
7. **Seed 12 timed.** One play from `ready=first-sale` on seed 12 with 06b3's `play.mjs`: seconds to each
   step and to the Flag, and every stretch over 30 s. `e12.log`. No change is owed for it: say what it shows.
8. Old saves load (nothing new is kept). Targeted tests (`src/ui/lights/guide`), `src/ui/lights/lights.e2e.test.ts`
   once at the end, typecheck and eslint on your files, the Free build line unchanged.

Lines 2 to 4 are the order.

## Yours to touch
`src/ui/lights/guide/**`, the fire's tap where the game takes it (find it; say where in the Result), the
bakery's name where it is given, css beside them. Not `src/empire/**` (ask if a rule is wrong), not the
logbook's files (Home 09), not the boat's steps (Sea 16), not `src/ui/lights/{wanted,almanac,count}.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result, Asks and Director's notes of
`06b3-the-chain-played.md` (all of it: it is the list), and the Results of `09-the-logbook.md` and
`docs/studio/areas/sea/orders/16-the-first-boat-step-by-step.md` (what they left in the guide).

## Not in this order
The handcart on a paved walk (06c). When the Flag is offered. The 49 s from the first sale to the first
Block (the rules' gold). The bakery's shape (a small house like a home: 06c looks at buildings told apart).

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)
Home 09 (the logbook), 12 and 12b (no workers: every place works the moment it stands; the guide's shut step and
the "nobody to work it" answers are gone) have merged. Anything in 06b3's list about a shut place or hands is
gone with them: say so and skip it. The two logbook fix cards are yours too if they fall in your files: the
Windmill's line has a cost before its step; `names.ts`'s ground name is not shown twice under an unlock note
(name the file's owner in Asks if it is not yours).
