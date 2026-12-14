# 06b7 no ghost, no swapping            (fix, by eye)
Model: Opus   Branch: studio/home/06b7-no-ghost-no-swapping   From: lights/main at its head
Starts: now. Browser: yes, port 5340, one short run at a time (another browser agent runs beside you).
About 60 turns: stop at 75 whatever is left, with the Result written.

## Why
06b6's Result (read it) left two visible faults: after a tap with Auto in hand a pale ghost of a House shows
under the pointer; and the guide's ripe note trades places with other notes (chain-save, town-homes) as bubbles
come and go, so the line the player is reading jumps.

## What the player gets
With Auto in hand, nothing pale hangs under the pointer after a tap; the guide's note holds still while she reads.

## Done when
Seen in the built game at 1440 x 900, each picture opened, in `.context/home-06b7/`. A commit after each line.
1. **Before, look.** `ready=ripe` (seed 7): tap a ripe bubble with Auto in hand, `before-ghost.png`; three
   frames a second apart while bubbles come and go, `before-swap-1..3.png`. Say the cause of each in the Result.
2. **No ghost.** With Auto in hand the hover preview shows only what a tap there would place, and nothing after a
   tap that gathered or paid (the pointer's next move shows it again if a place is under it). `ghost.png`.
3. **No swapping.** A guide note, once shown, stays until its own thing is done or a note of a higher rank (the
   guide's existing order) comes; two notes of the same rank never trade places while both hold. A test in the
   guide's tests with notes coming and going. `swap-1..3.png`.
4. Targeted tests (`src/ui/lights/guide`, `src/ui/lights` files you touch), typecheck and eslint on your files,
   the Free build line unchanged; old saves load.

## Yours to touch
`src/ui/lights/guide/**` (the note's choice only), the Empire hover preview with Auto in hand (find where it is
drawn; if that is a Free file, change it only behind the Empire's own check, the Free line unchanged).

## Read
`docs/studio/HOW-TO-WORK.md`. `06b6-the-ripe-arrow.md` (the Result and the notes).

## Result   (the builder fills this in, then stops)

Branch studio/home/06b7-no-ghost-no-swapping. Pictures in `.context/home-06b7/` (the worktree's), driven by
`look.mjs` there on the built game, port 5340.

Before, looked at (before-ghost.png on `ready=ripe` seed 7; before-swap-1..3.png on the new `ready=waits` seed 7,
the ripe town with the waits' notes still to say):
- The ghost. The Empire's only "no preview here" was the fire (`noPreview` in src/ui/lights/index.ts). Over a
  ripe bubble the pointer's cell got the House preview of the Auto block in hand, and the tap that gathered
  left the pointer where it was: once the bubble was gone the town changed, the preview was worked out again
  for that cell, and a pale House hung there until the pointer moved (in before-swap-1.png it is still there
  54 s after the last tap).
- The swap. `advance` (src/ui/lights/guide/steps.ts) let the first wanted step in the list put out the note on
  screen once it had held HOLD (2.5 s). The waits (town-ripe, town-homes, wish-goods, chain-save) come and go
  with the town: town-ripe stands first of them, so each new bubble put out "No empty homes ... Add House
  blocks." under her eyes (63.5 s: homes; 64.0 s: ripe), and each gathering brought the other back.

Done, and seen in the built game (each picture opened before it was described):
- No ghost (43bf3a67). With Auto in hand the Empire now says "no preview" where a tap would gather, pay or
  hail rather than place: over a drawn tap target (a ripe bubble, a hand, any target with a `near`), found by a
  new side-effect-free `tapsDrawn` in src/life/lights/taps.ts (`tapAt` uses the same search, so the two can't
  disagree), through `townTakes` in src/ui/lights/town.ts. After a tap that gathered or paid, the preview stays
  hushed at that pointer spot (within 3 px) and comes back on the pointer's next move. Ground taps without a
  drawn target (the mist's tag, a tree's footprint, a trader) still show the preview, so the mist's press tint
  (art-1 fix 13) is untouched. ghost-over.png: the pointer on the bubble, no House under it. ghost.png: after
  the gathering tap, no House under the coin. ghost-moved.png: the pointer moved on, and the preview is back
  where a tap would place. Only the Empire is changed: `noPreview` is the Empire's own hook (`lightsUi`), and
  src/ui/interface.ts is not touched.
- No swapping (bc14d557). The waits share one rank (`rank: 'waits'` on the Step; the rank is the list place of
  the first of its rank). A held note keeps its place against any wanted note of the same or a lower rank for
  as long as it is wanted itself; a note of a higher rank still comes after HOLD, as before. swap-1..3.png
  (`ready=waits` seed 7, at 60, 64.9 and 69.5 s after three gathering taps): "No empty homes, so no boat comes.
  Add House blocks." stays while the bubbles ripen again, none, one and then two drawn; the log has the note
  unchanged from 9.8 s to 72 s with ripe going 0, 1, 2, 3. New test in src/ui/lights/guide/chain.test.ts,
  "(Home 06b7) the waits hold still": the ripe note holds while a home is wanted, the homes note holds through
  30 s of bubbles coming and going, the ripe note after a home is built, then the saving's note holds through
  ripe toggling, and the Windmill, a higher note, still comes at once. One line of the old "the waits" test
  changed to the new rule: with the saving's note on screen and the town filled again it now holds (a wait of
  the same rank), and the homes note is asked for when the guide next opens.
- Checks: `tools/turn.sh heavy npx vitest run --project unit src/ui/lights/guide src/life/lights/taps.test.ts
  src/life/lights/home/scenes/waits.test.ts`: 6 files, 85 tests pass. No unit tests import
  src/ui/lights/index.ts or town.ts. `tsc --noEmit` clean; eslint clean on every file changed. The Free line
  prints 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged. Old saves: nothing saved changed (`rank` lives in
  the code's step list; the hush is in memory only).

Still wrong / not done:
- The preview still shows under ground tap targets without a drawn mark (a ripe tree's footprint, the trader,
  the mist's tag); there a tap does what the target says, and the preview there says "a House" wrongly. Hiding
  it there too would take the mist's press tint with it, so it is left for whoever owns that look.
- No player text was added.

Notes / asks:
- Two files outside "Yours to touch": src/life/lights/taps.ts (Town's) gained `tapsDrawn`, a read-only twin of
  `tapAt`'s search (`tapAt` now goes through the same `takerAt`, behaviour unchanged, test added in taps.test.ts);
  and a new prepared scene, src/life/lights/home/scenes/waits.scene.ts (+ waits.test.ts), which the swap
  pictures needed because `ready=ripe` marks the waits as taught.

## Director's notes (after the merge, 2026-12-14)
Merged (the Free build line, typecheck, eslint clean; guide, taps, home and scene tests pass). Seen by the director:
`ghost.png` (no House under the coin after the tap, the arrow above the bubble) and `swap-3.png` (the homes note holds
as bubbles ripen): right. The edit to `src/life/lights/taps.ts` (`tapsDrawn`, read-only) and the new `waits` scene stay.
Left: the House preview over a ripe tree's footprint, the trader and the mist's tag with Auto in hand (a later card,
keeping the mist's press tint).
