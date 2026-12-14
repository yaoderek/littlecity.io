# 17 the salvage redone            (fix, by eye)
Model: Opus   Branch: studio/sea/17-the-salvage-redone   From: lights/main with Sea 14 merged
Starts: after Sea 14 has merged and a browser is free. Browser: yes. About 70 turns: stop at 85 whatever
is left, with the Result written.

## Why (Derek, 2026-12-13, playing the dev site)
"The salvage: the animation is so clunky and it glitches through other ships."

What the code does today (`src/life/lights/finds/finds.system.ts`, `startRow`, `rowStep`): the rowing boat
starts at the middle of her ship, goes in one straight line to the wreck's side and back in one straight
line to where her ship **was** when she pressed E, at 0.7 columns a second, facing one way a whole leg and
flipping end for end at the wreck. Her ship may sail off meanwhile. So it starts inside her hull, crosses
any hull between, crawls, snaps round, and comes home to empty water.

## What the player gets
She presses E by a wreck. Her sail comes down, a rowing boat puts off from the side of her ship nearest
the wreck, rows round whatever floats between, takes the crates down, rows back and comes alongside her
where she lies. The crates go up to her count. It takes a few seconds, it never passes through anything,
and nothing in it jerks.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-17/`. A commit after each line.

1. **Before any change, look**: `ready=voyage`, sail to the wreck, press E, and take a picture every half
   second until the pay, from her helm. `before-*.png`. List what you see wrong, in the Result, in a line each.
2. **She heaves to while the boat is away.** On E her way comes off within a second and her sail is seen
   down; the helm's keys do not move her until the boat is back aboard; Esc calls it back at once (it
   returns with what it has loaded: nothing loaded, nothing paid, the wreck still to salvage). From E to
   the pay is never over 10 s from the edge of reach and about 5 s from close by: move `ROW`'s numbers, or
   bring the reach of this one act in, to make it so. Not offered while a foe's ring is on her.
3. **The boat's road.** It puts off from her side nearest the wreck, outside her hull, and comes back
   alongside her, outside her hull. Its road keeps clear of every hull afloat (Sea 14's one list, her own
   ship and the wreck among them) and of land, by at least half its own beam: a test in the rules alone,
   the road from twelve bearings round the wreck with a hull laid across the straight line, on ten seeds,
   touches no rectangle at any step. If no road is clear the act is not offered and its word says so.
4. **Nothing jerks.** The boat's heading follows its road and never turns faster than half a turn a
   second (it comes about at the wreck in an arc, not a flip); it gathers and loses way over half a
   second; the rower's oars keep one stroke the whole way (`src/life/boats/rower.behaviour.ts` has a
   rower already: use its stroke if it fits). The crates come down one at a time as now, and none is
   drawn inside a hull or the boat's side. `row-out.png`, `row-turn.png`, `row-load.png`, `row-home.png`,
   and a strip of eight frames across the turn (`turn-1.png` to `turn-8.png`).
5. **The pay is seen** where the boat comes alongside her: the crates rise to the Blocks count as now,
   and the gold's one coin rises to the gold count (Home 10 owns the coin: call what it left; if Home 10
   has not merged, say so and leave the coin).
6. The stand of good timber and the bottle are untouched. From the view above (her ship at her pier, the
   wreck's bubble tapped) the same boat, road and pay, with nothing to heave to.
7. Old saves load (nothing new is kept). Targeted tests (`src/life/lights/finds`, `src/life/lights/sea/acts`),
   typecheck and eslint on your files, the Free build line unchanged.

Lines 2 to 4 are the order.

## Yours to touch
`src/life/lights/finds/finds.system.ts` and new files beside it (the road is its own file with its own
test), `src/life/lights/sea/acts/salvage.act.ts`, `acts.lines.ts` (nine languages for any new word), of
`src/life/lights/sea/boat.system.ts` only what heaving to needs. Not `acts/gun.*`, not `fighting/**`, not
`src/ui/lights/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Results and Director's notes of
`14-hulls-are-solid.md` (the list of hulls) and `12-she-moors-at-her-berth.md` (how her sail comes down
and her way comes off).

## Not in this order
What a wreck pays. New finds. The grapnel's price. The view (Fighting 10b owns the helm's view).

## Result   (the builder fills this in, then stops)

### Before (line 1), `ready=voyage`, wreck-2, from her helm, `.context/sea-17/before-01.png` to `before-60.png`
(The voyage scene has no grapnel; the run fits it with `fitOut('grapnel')` first.)
- She keeps her sail up and her helm free the whole time; nothing about her says the boat is away.
- The boat appears out of her starboard side, its bow and oars inside her hull (`before-04`, `before-08`).
- It rows at walking pace: 30 s after E nothing has been paid (`before-60`), so E to the pay is well over 10 s.
- Its road ends on the wreck itself: in `before-20` it sits up on the wreck's bow by the bowsprit, in `before-35`
  it is drawn on the wreck's deck, inside her hull.
- Its heading snaps from one leg of the road to the next (the yaw is set per segment), no arc at the turn.
- The word "Salvage" stays offered, can-do, the whole time the boat is away; E again does nothing visible.
- Nothing stops the act while a foe's ring is on her, and nothing says when no road is clear.

### Done
- Line 1: the before run, seen and listed above.
- Line 3, in the rules only: `src/life/lights/finds/road.ts` (`layRoad`, `rowingOn`/`rowOn`/`rowPose`, `CLEAR`,
  `ROW`, `wreckHull`) with `road.test.ts`. The road puts off from her side nearest the wreck, outside her hull,
  and comes back alongside her. Its middle is straight where that has room, else laid by keepoff's `wayRound` →
  `layRound` for a square hull 2 × `CLEAR`. It tries six put-off points and eight points at the wreck and keeps
  the shortest clear road. The whole road is looked along in tenth-column steps for `CLEAR` (the boat's
  half-diagonal plus half its beam) of room from every hull and solid column. Null when nothing is clear.
- Line 4, in the rules only: the heading follows the road, its turning capped at 0.9π rad/s with eased
  turning; way gathers and is lost over 0.5 s; one stroke (0.55/s) the whole way; corners cut into arcs
  (Chaikin) where that stays clear; at the wreck it comes about ahead-and-out in an arc.
- Test: twelve bearings × ten seeds, a ship laid across the straight line and a four-column pier beside it.
  The boat's real rectangle is rowed through the whole trip; at every step it is at least half its beam from
  every hull and pier column, and it never turns faster than half a turn a second (120 of 120 roads found). A
  wreck walled in by land has no road.

### Not done
- Nothing is wired into the game yet: `finds.system.ts` still rows the old way, so every fault above is still
  in the built game. Left for the next builder: replace `startRow`/`rowStep` with `layRoad` + `rowOn`; the
  road's solid is `voyage.solid` with the wreck's keep-off ring opened (columns within `WRECK_KEEP` of the
  wreck's column count as solid only where the land is, or a reef column); the hulls are `voyage.afloat()` plus
  `wreckHull(lay.hull.x, lay.hull.z, lay.hull.yaw)`.
- Line 2 (heave to): not built. The plan is a small file beside finds.system that, while the boat is away,
  holds `voyage.steer` and `voyage.throttle` at 0 with `Object.defineProperty`, damps `boat.speed` to 0 within
  `ROW.heave`, and calls `setCourse(null)`. boat.system then sets the sail's `want` to 0 and furls faster.
- Line 2's timing: the skipped test in `road.test.ts` measures it. At `ROW` (pace 2.6, load 1.5) the edge of
  reach averages 7.5 s but is 10.6 s at worst; close by averages 7.8 s. The long ones are wrecks lying across
  her, where the road goes round the end (8 to 9 columns). Bringing the wreck's reach in to about 4.5 in
  `salvage.act.ts`, or a quicker pace, is still to do.
- Lines 2 (Esc, foe's ring), 3 (not offered, with its word in nine languages), 5, 6: not built.
- Pictures `row-*.png`, `turn-*.png`: none, since nothing is in the game yet.

### Pictures
- `.context/sea-17/before-01.png` to `before-60.png`, `before-0-arrived.png`, and `before-sheet.png` (frames
  2, 4, 8, 20, 35 and 59 side by side). Seen. What is wrong in them is listed under Before.

### Tests run
- `npx vitest run --project unit src/life/lights/finds src/life/lights/sea/acts`: 43 passed, 1 skipped (the
  timing test above). eslint and tsc are clean on road.ts and road.test.ts.

### Traps
- `ready=voyage` has no grapnel, so the act reads "Needs a grapnel". `.context/sea-17/shoot.mjs` fits one with
  `__lc.lights.fitOut('grapnel')`.
- On the way to wreck-2, E first picks up the fragment if that is still in reach.
- `voyage.solid` has a 2.3-column ring round every wreck. A road laid on it directly can never reach the
  wreck's side.
- With `withHulls`, her own hull's columns cover the put-off points. The middle stretch is laid from points
  0.9 out (`a1`, `b1`), and the ends are checked exactly.

### Asks
- `main.ts`: `jobs.frame.escapeFirst` should also call a `recallRow(stage)` from finds.system once it exists.
  The job frame swallows Esc before anything of mine sees it.
- Ships at the helm draw their own sail in `fleet.system`, so heaving to will only be seen on the first boat
  unless Fighting adds it there.

### Free build line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, the same before and after.

### Second builder (2026-12-14), last commit before this note 4520d47d
Done, in the built game:
- Wired: `finds.system.ts` rows `layRoad` + `rowOn` (phases lower, out, load, back, aboard). The road's solid is land
  within `WRECK_KEEP` of the wreck, else `voyage.solid`; its hulls are `afloat()`, her own and `wreckHull`. The old
  `startRow`/`rowStep`/`ROW` are gone. The boat is carried with her while it is lowered, and the road is moved with
  her and looked along again when the heave ends.
- Line 2: `heave.ts` lets go of "Sail there", makes the helm's steer and throttle read 0 and takes her way off
  within `ROW.heave` (0.6 s), eased. `rowing.ts` holds what others read (away, heaving to, no road, recall).
  boat.system furls the first boat's sail at once while hove to; fleet.system draws a helmed ship's sail down (that
  line only). Esc (`main.ts`, one line in `escapeFirst`) calls the boat back: on the way out it stops and turns
  home, while loading the crates go back on the wreck, and nothing is paid. Not offered while a foe's ring is on her.
- Timing: `ROW` pace 2.9, load 1.2, the boat lowered within the heave, the pay as she comes alongside. The test is
  on: worst 9.2 s and mean 6.5 s at 8 columns (the edge: the reach is taken from her bow or stern), mean 6.0 s or
  less close by. The reach stays `FIND_REACH`: at 4.5 the act was never offered where "Sail there" stops her.
- Line 3: if no road is clear the act is not offered and reads "No clear water to row" (`acts.no-road`, nine
  languages in `acts.lines.ts`). Wrecks within 8 columns are looked at every half second.
- Line 5: the crates rise to Blocks and one coin (`coinFrom`) rises where the boat comes alongside.
- Line 6: timber and the bottle untouched. From the view above (helm left, bubble tapped) the same boat, road
  and pay, with no heave.

Pictures, each opened (`.context/sea-17/`): from the helm, E to the pay in 6.2 s:
- `row-out.png`: sail down, the boat clear of her side, rowing out. `row-load.png`: the boat lies off the wreck's
  side with a crate coming down. `row-turn.png` and `turn-1.png` to `turn-8.png` (0.25 s apart, `turn-sheet.png`):
  it comes about in an arc, no flip. `row-home.png`, `pay.png`: the blocks and the coin rise from the boat.
- `esc-01.png` to `esc-36.png`: Esc at 2.5 s while loading; the boat rows home, nothing paid, offered again at 6 s.
- `above-0-above.png`, `above-01.png` to `above-20.png`: from the view above, paid at 7 s.

Still wrong in them:
- At the wreck the boat lies among its reef rocks; in `row-load.png` a rock is drawn over its bow.
- It pays about a column off her side, bow toward the camera, not lying along her.
- The boat hangs at her side and drops in; no davit or falls are drawn.
- Moving hulls are looked at only when the road is laid and when the heave ends, not on the way.
- The foe's ring and the no-road word are in code and tests, not seen in a picture.

Tests: `src/life/lights/finds` and `src/life/lights/sea/acts`, 44 of 44. tsc and eslint are clean. Nothing new is
saved. Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

Asks:
- The voyage's "Sail there" stops her about 6.8 columns from a wreck's middle. Bringing her nearer would make
  close-by salvage the usual case (about 5 s).
- A davit for the boat to hang from, if Sea wants the lowering seen.

## Director's notes (before the start, 2026-12-14)
From lights/main at faa0fb4c or later. Since this was written: Sea 18, 19, 19b, 19c and 19d made every hull and
everything built solid to every craft (`src/empire/voyage/solid.ts`, `keepoff.ts`); 19b already made the salvage
boat see a pier. The boat's road uses that one way of going round (call `layRound` and the solid test; do not
write a second search, do not change `src/empire/voyage/**`: Sea 19e is in it now, in wt-studio-newberth). Line
3's test counts piers, quays and spans as well as hulls. Home 10 (the coin) has merged: line 5 calls its coin.

## Director's notes (after the first builder, 2026-12-14)
Not merged: nothing a player sees has changed yet. Line 1's pictures and `road.ts` with its test (120 of 120 roads
clear, half a turn a second at most) stay. A fresh agent finishes the order on this branch: wire the road into
`finds.system.ts`, then lines 2 to 6 with their pictures. Asks decided:
1. Esc calls the boat back: one line in `src/app/main.ts` handing Esc to the salvage while the boat is away,
   Empire only, before the job frame takes it.
2. Her sail down while she heaves to: on the first boat as the order says; for a ship of hers at the helm drawn by
   `fleet.system`, read the same "heaving to" flag there to lower its sail (the sail's drawing only, nothing else
   in `fighting/**`).
3. The time: bring this act's reach in until the worst from the edge of reach is under 10 s, and keep the rowing
   pace natural; the timing test is turned on and must pass.
4. The rower on the wreck's bow and drawn on its deck (line 1) are line 4's to end: the boat lies off the wreck's
   side, outside its hull, while the crates come down.

## Director's notes (after the merge, 2026-12-14)
Seen by the director: `turn-sheet.png` (she heaves to, the boat comes about in an arc, rows home, the pay rises
over it: right), `row-out.png` (her sail down, the boat clear of her side: right), `pay.png` (blocks and the coin
rise: right). Wrong: in the first frames the boat lies among the wreck's reef rocks with a rock over its bow, and
it pays a column off her side. Merged (Free line unchanged). Fix card 17b (browser): the boat lies off the wreck
in clear water, never among its rocks (the rocks count as land to the road); it comes alongside her before it
pays; a davit at her side lowers and takes it up; "Sail there" brings her to within the act's reach.
