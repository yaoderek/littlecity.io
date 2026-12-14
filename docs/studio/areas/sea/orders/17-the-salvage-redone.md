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

## Director's notes (before the start, 2026-12-14)
From lights/main at faa0fb4c or later. Since this was written: Sea 18, 19, 19b, 19c and 19d made every hull and
everything built solid to every craft (`src/empire/voyage/solid.ts`, `keepoff.ts`); 19b already made the salvage
boat see a pier. The boat's road uses that one way of going round (call `layRound` and the solid test; do not
write a second search, do not change `src/empire/voyage/**`: Sea 19e is in it now, in wt-studio-newberth). Line
3's test counts piers, quays and spans as well as hulls. Home 10 (the coin) has merged: line 5 calls its coin.
