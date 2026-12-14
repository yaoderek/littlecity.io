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

Paused by the coordinator (the Mac going to sleep) after line 4's commit. Lines 1 to 3 are done and seen;
line 4 is built and half seen (the field, not yet the Flag); lines 5 to 7 are not started; line 8 in part.
Branch `studio/home/06b5-the-chains-loose-ends`. Pictures in `.context/home-06b5/`.

1. **Looked first** (seed 7, `ready=first-mill`, `before.log`). The fire's step came at 38 s with the House
   in hand. The three taps under the arrow each laid a House (Blocks 10 to 7); the fire stayed at level 0 and
   its price pill never opened. The arrow hangs about 50 px over the flames, the tap missed the fire's small
   hit sphere (it has no `near`) and fell through to building. `before-fire-1.png`: the note, the House
   ringed, a new House just behind the fire. `before-fire-3.png`: a three-House tower where the fire was, the
   fire hidden. 06b3's `c7-fire.png`: the same note with the House in hand and the arrow over the fire, five
   Blocks, the fire still in sight. `d7-fire.png`: the same moment in its second play, the note fading out and
   the arrow still up.
2. **The fire takes the tap: done** (8dea128f). `fire-tap.png` (`after.log`, step at 40 s): the first tap
   built the fire to level 1 (gold 61 to 1), no House laid, Blocks still 10, the House still in hand; the note
   moved on to "Boats bring people…" and the fire's arrow went with it. Wrong in it: the pale hover ghost of
   a House shows on the square behind the fire (the ordinary hover preview). Where the tap is taken: the
   fire's own sphere is in `src/life/lights/landfall.system.ts` `tapTargets()` (not mine, unchanged); the
   guide now adds a target over the fire's whole square, with a `near` while its note is up, in
   `src/ui/lights/guide/index.ts`; `src/ui/lights/fire.ts` (`asked`) pays for the feed in the same tap while
   the guide asks; `src/ui/lights/gate.ts` refuses any block or floor on the fire's column, silently. The
   fire's step waits while the Flag is hers to plant (`steps.ts`; an old save with no offer known plants the
   Flag first). Tests in `guide/chain.test.ts` and `gate.test.ts`.
3. **The bakery is a bakery: done** (69b09ed2). `bakery-named.png` (30 s): "Bakery" on the ground under the
   finished blue-and-red house by the mill. `bakery-named-note.png` (27 s): the unlock note reads "New building
   unlocked! Bakery". A Shop the rules count as a bakery, or found while the guide asks for the bakery, is
   named with `t('Bakery')` (nine languages already) in `src/ui/lights/names.ts` and `src/ui/lights/index.ts`.
   Wrong: for about a second as it rises it is drawn pale with the find's stars (the build's own rise, seen in
   `bakery-named-note.png`, then finished); it is shaped like any home (06c's).
4. **The marked square: built, the Flag's picture not taken** (39a0298b). Four Garden squares asked for, four
   marked (`field-squares.png`: a 2×2 block marked in gold beside the fire, "Lay four Garden squares side by
   side."; wrong: it lies on grass by day, so firelit sand is not yet seen, and two squares from the fire).
   The Flag's square skips every column with ground laid in it at any height (06b3's Ask 6); the fire's square
   was already kept 2.5 columns clear. The mark is now gold with a firmer ink edge and a light halo, never
   breathing below 0.8, and the mark is an overlay, so a villager on it does not hide it. Not seen: the Flag's
   step (a debug run of 200 s from `ready=first-mill` never reached it; `flag.log`). **Exact next step:**
   reach the Flag's step (a long run from `ready=first-sale`, or the line 7 run) and shoot `flag-square.png`
   at night on sand.
5. to 7. Not started (the note against the tray, the tapped door ringed, seed 12 timed).
8. Old saves: nothing new is kept. Targeted tests `src/ui/lights/guide` with `gate.test.ts`: 5 files, 88
   passed. `tsc --noEmit` clean. eslint clean on the eight files changed. The Free build line prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged. `lights.e2e.test.ts` not run (owed at the end).

Gone with Home 12/12b and skipped: 06b3's Asks 3 (`hands`) and the "bakery shut" wishes. The logbook fix
cards: not done; the Windmill's line is in `todo.ts` (guide, Home 09's logbook lines); the name shown twice
lies in `names.ts` with the unlock note in `src/ui/lights/index.ts`, both now mine to finish.

### Asks
1. The fire's hit sphere in `landfall.system.ts` is small for a tap from the arrow; the guide's square
   target covers it now, but the system's owner may want a `near` of its own.
2. The bakery looks like a home (06c).
3. The chain stalls on seed 7 between "No empty homes" and "A Windmill costs 90 gold" for over 40 s (the
   rules' gold, not this order's).

### Second builder (branch `studio/home/06b5b-the-chains-loose-ends`, from fca2e545)
Pictures are in `.context/home-06b5/`, taken on the built game at 1440 × 900 unless said.

- **The Flag's square, at night on sand: seen.** `flag-square.png` (from the seed 12 play, the Flag's step):
  a gold square with an ink edge on open firelit sand left of the fire, the arrow over it, clear of the fire,
  the homes and the field. Wrong: nothing I can see.
- **5. The note keeps clear of the tray's open row: done, seen.** `note-two-lines.png` (note 687 to 737, the
  House's kinds from 745) and `note-two-lines-1024.png` (note 487 to 537, kinds from 545). The note goes
  above any `.lc-pop` open over the tray (`guide/index.ts`). Found in line 7 and fixed in the same place: the
  note also goes above its own marked square and that square's arrow (seed 12's House square lay under the
  note and the tap fell on the note: `st4.png` shows it before the fix).
- **6. "This door" ringed: done, seen.** `this-door.png`: the apples bubble over the asking home is ringed
  (a second `lc-tutor-ring`, `data-ui="tutor-door"`) while "Market stall: too far from this door" is up.
  Wrong: the ring is faint against the orange roof.
- **7. Seed 12 timed: `e12.log`.** One play can't run past four minutes, so the page's clocks run 4× fast
  (`play.mjs --warp 4`; the rules run at 61 frames a second, so nothing is lost; a 2× run, `e12-warp2.log`,
  matched a plain run to within 2 s). Times are game seconds from `ready=first-sale`: first sale 11, buy a
  Block 48, Garden 57 (laid by 71), save for the Windmill 131, Windmill 229, Plaza 239, bakery 260 (unlocked
  283), chain carried 297, wish 310, answer 318, fire 415, Flag offered 431, **Flag raised 441**. Stretches
  over 30 s: saving for the Windmill, 131 to 229 (98 s, gold 48 to 90, broken by short "No empty homes" and
  "ripe" notes); and **a stall of 51 s, 350 to 401, with 47 to 147 gold in hand**, 11 people: the "Something
  is ripe" arrow points at a tree below its bubble, at night no bubble is drawn (`e12-baker-3.png`), and eight
  taps under the arrow gathered nothing. Before the square fix the same play never reached the Flag in 887 s:
  stuck from 353 s at 11 people with gold rising 63 to 737 (`e12-before.log`).
- **The logbook cards: done.** The Windmill's line shows 90 gold before its step (`todo.ts`, a test). A find
  told by its unlock note is not written on the ground (`names.ts`, `index.ts`); seen in `e12-bakery-0.png`:
  "Bakery" once, in the unlock note. Also: the logbook says "1 more person, then the Flag" (was "1 more
  people"), in all nine languages (`chain.lines.ts`, `steps.ts`, a test).
- **The fire's own hit: done, seen.** `fireHit` in `src/life/lights/landfall.system.ts`: the sphere and a low
  slab over its whole square (a test: straight-down taps on the four corners hit at levels 0 to 3, the next
  squares miss). `fire2.log`: off the guide, a tap opened the fire's pill. The fire's arrow now sits on the
  flames (`e12-fire.png`).
- **No pale House on the fire: done, seen.** `fire2-hover.png`: the pointer under the arrow with a House in hand,
  no preview. This needed one line in `src/ui/interface.ts` (`ghostOf` asks `lightsUi.noPreview`), outside my
  files.

Checks: `tsc --noEmit` clean; eslint clean on the changed files; `src/ui/lights/guide` (4 files, 79 passed),
`landfall.test.ts` (11 passed). `lights.e2e.test.ts`: 2 of 2 fail at the first House (162, not 163) — **on
fca2e545's own sources as well**, so it was already failing before this work. Old saves: nothing new is kept.
The Free build line is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

### Asks (second builder)
1. `lights.e2e.test.ts` fails on lights/main (fca2e545): the first House click places nothing. The owner of the
   opening should look.
2. The ripe arrow: it should point at the bubble, and the bubble should show at night (51 s stall on seed 12).
   This is in the guide's ripe target and the bubble drawing; I ran out of turns before fixing it.
3. `src/ui/interface.ts` has one line for the fire's no-preview; its owner should know.

## Director's notes (2026-12-13, before the start)
Home 09 (the logbook), 12 and 12b (no workers: every place works the moment it stands; the guide's shut step and
the "nobody to work it" answers are gone) have merged. Anything in 06b3's list about a shut place or hands is
gone with them: say so and skip it. The two logbook fix cards are yours too if they fall in your files: the
Windmill's line has a cost before its step; `names.ts`'s ground name is not shown twice under an unlock note
(name the file's owner in Asks if it is not yours).

## Director's notes (after the merge of lines 1 to 4, 2026-12-14)
Lines 1 to 4 merged at 12214147 (the Free build line, typecheck, eslint clean). A fresh agent finishes this
order from its Result: the Flag's square seen at night on sand, lines 5 to 7, the two logbook cards (the
Windmill's cost line in `todo.ts`, the ground name twice in `names.ts`), the e2e. Asks decided: (1) yes, make
the fire's own hit sphere in `landfall.system.ts` cover its square too, so a tap off the guide works the same;
(2) the bakery's shape is 06c's; (3) the 40 s stall on seed 7 is under the 45 s bar: line 7 gives the seed 12
times, and a stall over 45 s there is named with the gold in hand. Also: no pale House preview on the fire's
square while the fire's note is up (seen in `fire-tap.png`).
Seen by the director at fca2e545 in the builder's fire-tap.png and bakery-named.png: the fire built up with nothing laid on it, Bakery on the ground.

## Director's notes (after the merge of 06b5b, 2026-12-14)
Merged at 78ab3039 (the Free build line, typecheck, eslint clean). The e2e failure was this order's: the
opening's test laid its first House beside the fire, where the fire's flames now take the tap (right for the
player); the test keeps off the fire and its neighbours (48f94a83) and passes 2 of 2. The one line in
`src/ui/interface.ts` stays (Empire only). The ripe arrow under its bubble and the bubble unseen at night
(the 51 s stall on seed 12) are a fix card for the next free browser after 16b.
