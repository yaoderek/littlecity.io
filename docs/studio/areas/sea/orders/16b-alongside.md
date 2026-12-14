# 16b alongside            (fix, by eye)
Model: Opus   Branch: studio/sea/16b-alongside   From: lights/main at Sea 16's merge or later
Starts: when a browser is free (after Home 09). Browser: yes. About 70 turns: stop at 85 whatever is left,
with the Result written.

## Why
Sea 16 made the first boat a chain of plain steps. Its Result and the director's notes list what still
reads wrong: she lies two lengths off the pier's end while the note says "She lies at your pier".

## What the player gets
She builds three Docks near the wreck, sees her boat brought in and laid alongside the pier, and every
word on the screen is true at the moment it is read.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16b/`. A commit after each line.

1. **Before any change, look.** `ready=boat-pier` (build the marked pier), `ready=boat-mend`, `ready=boat-oil`:
   `before-pier.png`, `before-mend.png`, `before-oil.png`, and a line each on what they show.
2. **One pier head.** `sea/steps.ts` reads a pier's sea end through Home's `pierHead` (`src/empire/lights/home/gold.ts`),
   moved there from `steps.ts` (the end whose land end touches land, as `eb0dd74a` does). Every caller of
   `pierHead` gets it. `steps.test.ts`'s pier-the-other-way test stays; add one for `pierHead` itself.
3. **Alongside.** At her pier she lies alongside its head, her side to the pier's side, a hand's width of
   water between, on whichever side has open water; never off its end. Three Docks are enough. Saves with
   her moored off the end are moved alongside on load. `alongside.png` (seed 7), `alongside-12.png` (seed 12).
4. **The words are true.** The note "She lies at your pier" appears only once she is there; while she is
   towed it says she is being brought in. A click's message never repeats the note: it says something the
   note does not, or nothing shows. `towing.png`, `mend-click.png`.
5. **The squares near her.** The marked pier squares are the nearest run that counts to the wreck, not
   across a spit. `squares-7.png`, `squares-12.png`.
6. **Bubbles appear in place.** No bubble on the sea flies in from the screen's corner when it appears (the
   tags, the gun's in `acts/`, the wreck's): it fades in where it stands. Say the cause in the Result.
   `bubble-in-1.png`, `-2.png` (two frames 100 ms apart as one appears).
7. Every new line in nine languages. Old saves load. Targeted tests (`src/empire/lights/sea`,
   `src/empire/lights/home`, `src/ui/lights/guide`, `src/life/lights/sea`), typecheck and eslint on your
   files, the Free build line unchanged.

Lines 2 to 4 are the order.

## Yours to touch
`src/empire/lights/sea/**`, `pierHead` in `src/empire/lights/home/gold.ts` (that function and its callers'
imports only), `src/life/lights/sea/**`, `src/life/lights/landfall.system.ts` (the wreck's model only),
the boat's steps' lines and `src/ui/lights/guide/boat*.ts`, the sea bubbles' css. Not the logbook's files.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). `16-the-first-boat-step-by-step.md` (the
Result and the director's notes: all of it).

## Not in this order
What the mend or the oil costs. The salvage (17). The pier's look.

## Result   (the builder fills this in, then stops)

## Director's notes (before the start, 2026-12-14)
From lights/main at 48f94a83 or later. Since this order was written: Sea 19, 19b and 19c made everything
built solid to every craft (`src/empire/voyage/solid.ts`): alongside means against the pier's solid, never in
it; read 19's and 19c's Results. Line 8, if turns allow, only to see: 19c's card line when a lane is walled
off (`src/life/lights/ships/way.lines.ts`, shown in `src/ui/lights/shipyard.ts`) and an idle ship moved out of
a quay on load: `way-card.png`, `moved-ship.png`; say what is wrong, change nothing there.

## Director's notes (after the second builder, 2026-12-14)
Seen by the director: `alongside-12.png` (she lies along the pier's head, the note true: right) and `squares-7.png`
(the squares in the open bay, the bubble above them; but from the town's camera they draw over two house roofs,
away from the wreck). Not merged yet. With 19d merged in (1efa47ee), `boat-mend` still fails: lane 1 is held at its
town end from the new berth, and that scene's fleet falls 26 to 20 of 28 and its sloop 5 to 3 of 5. That is the
shared way of going round, not this order's: Sea 19e fixes it on a branch from 1efa47ee, and 16b merges with it.
After that, a fix card (16c, browser): the marked squares seen from the town's camera, never drawn over a roof, and
the view brought to a run out of sight (the camera hook in `src/ui/lights/index.ts`).
