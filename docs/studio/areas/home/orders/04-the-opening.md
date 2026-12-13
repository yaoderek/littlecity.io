# 04 the opening: the storm, the wreck, dawn on the beach, and the first roof         (core)
Model: Fable   Branch: studio/home/04-the-opening   From: lights/main once 02 and 02b have merged
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-home4   Port: 5313
Starts: now (02b merged at 917d7988). May run beside every other order. Browser: yes; judged by eye.

## What the player gets
A new Empire begins at sea at night: "Welcome to Empire mode", rain, one small boat with a lantern,
lightning, rocks. Twelve seconds later it is dawn on a beach, with the wreck, two people, six Blocks washed
up and a fire just lit, and the House is in the player's hand with one glowing square to put it on.

## Done when
- **The opening plays once**, for a new Empire only (`?empire=new`, and the first opening of `?empire=1`):
  never on a load, never in a `ready=` scene, off with `&opening=0`. Any tap or key after the first second
  skips to the hand-over, which is the same either way. Seen from above throughout, never from the deck.
  - 0 to 3 s: a dark sea in warm indigo and plum (never grey, never navy), slanting pencilled rain, and
    "Welcome to Empire mode" written across the sky in the game's pencil hand, gone by 3 s.
  - 2 to 7 s: one small boat with one amber lantern climbs the swells toward the island. Lightning at 3.5
    and 5.5 s lights the cloud from inside, rose-white; no flash covers the whole screen or lasts over 80 ms.
  - 7 s: the third flash shows black rocks and the shape of the island. She strikes; the mast goes over.
    Nobody is shown hurt.
  - 7 to 12 s: the view comes down and round to the beach while the rain thins and dawn rises rose and
    gold. The wreck lies on the sand and the shallows. Two people wade ashore with a crate; six crates,
    the Blocks, lie along the tide line; one person kneels and the fire catches.
  - 12 s, the hand-over: the view rests at the town's usual angle, the build bar rises with the House in
    hand, one square beside the fire glows, and the note says, in at most eight words, to put up a roof
    by the fire. On screen: the note, the build bar, the Blocks count. No gold, no face, no card, no pill.
- **The Blocks are seen.** The six crates stay on the sand at the hand-over; each Block spent takes one.
- **Landfall is sound on every seed.** For a new Empire the wreck lies on sand or shallows, never on
  grass or across a river mouth; the fire stands on level ground with a free level patch of 3 by 3 within
  three columns; `roofSpot` returns a square. A test runs 500 seeds through `generateEmpireWorld` and
  fails on any that breaks one of these. A saved Empire's landing, fire and town never move: prove it with
  a save made before this order. If the two cannot both hold, keep the saved towns, widen `roofSpot` to
  search eight columns on any side, and say so in the Result.
- **Nothing is asked for without a mark.** The guide marks a square for any piece it asks the player to
  set down (today only for the House: the Flag is asked for with no square). If no square can be found the
  note never says "marked".
- **The first roof.** Set on the square, the two people carry a crate to it, go in, and its window lights.
  The step is done; the hand holds a Block; nothing else is said by this order (05 takes it from here, and
  until 05 merges the old steps follow).
- **Scenes.** `ready=opening` plays the opening on seed 7; `ready=landfall` opens on the hand-over.
  Pictures in `.context/home-04/`: `04-welcome.png` (2 s), `04-flash.png` (5.5 s), `04-strike.png` (7 s),
  `04-dawn.png` (the hand-over: wreck, two people, crates, fire, the glowing square, a bare bar),
  `04-roof.png` (the roof up, window lit), and `04-seed-a.png`, `-b`, `-c`: the hand-over on three other
  seeds, one of them a seed the 500-seed test caught before the fix.
- The opening's lines in nine languages in a `*.lines.ts` file found by name. `__lc.costs()` during the
  opening: after its first second no frame over 16 ms. Free build loads none of it; its digest unchanged.

## Yours to touch
`src/life/lights/opening/**` (new, with `opening.scene.ts`, `landfall.scene.ts`, `opening.lines.ts`),
`src/life/lights/landfall.system.ts`, `src/life/lights/beach.ts`, `src/ui/lights/guide/{steps,index,spot}.ts`
(the roof step and the mark only), `src/world/big/empire-world.ts` (where a new Empire lands, nothing
else), and one call in `src/app/lights.ts` that starts the opening.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. `tools/freeze-check.mjs` (the browser
launch options to copy).

## Not in this order
Sound: thunder and rain are a card for later. The second Block, the almanac, the night (05). Sea's boat
at the pier. A longer film: twelve seconds is the length.

## Director's notes (2026-12-13, after 02b merged)
- 02b found seed 23 opens `ready=night` with no house, nobody and no home: the same landfall fault this
  order's 500-seed test is for. Make sure that seed is in the test and passes after the fix.
- A fresh start today (`/?empire=new&seed=7`) reads as deep night at its "dawn", eight seconds in: the
  hand-over must read as dawn (rose and gold, the ground plainly green), at 1440 × 900 at 1x.
- The build bar shows gold prices (Stall 60, Fountain 60) before gold is known. At the hand-over and until
  gold is known the bar shows no piece that costs gold. This is yours: `src/ui/lights/` where the bar's
  pieces are listed, the smallest change, named in the Result.
- 02b's hands (a hand over each job) are on the trunk: the two trees and the palm show one at the
  hand-over today. Until the first roof is up nothing but the glowing square is marked: no hands.

## Result   (the builder fills this in, then stops)
