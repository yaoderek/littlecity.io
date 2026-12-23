# Look 06 Towers and buildings break like real ones      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5428.

## Derek, 2026-12-22
"Weird glitches with destruction physics, especially with towers, where the tower breaks into sharp shards instead of having
natural destruction."

## Where it is
`src/gen/damage/debris.ts` `partsOf` cuts a wall into a flat slab per storey and face. A round tower's wall is many narrow
faces, so its pieces are thin, pointed strips with hardly any thickness, and they fly and lie as shards. `damage.ts` and
`field.ts` cut the jagged edge of what is left; `src/life/mischief/` flies the pieces. Reproduce first: blow up and shoot
down round and square towers, tall and short, a lighthouse, a castle, a wonder's tower, and houses, from Free's own tools
and from cannon fire in Empire. Frame sequences of each. List every glitch you see, not only this one: pieces hanging,
sinking, popping, spinning in place, see-through walls, jitter, pieces that vanish at the end.

## What it should be
- **A tower falls as masonry.** Chunks are blocks and curved wall sections as thick as a real wall, with courses of stone,
  rough broken ends and no needle points; a few big ones, more middling ones, crumbs and dust.
- **Weight.** Hit low: it cracks, leans toward the hit, then the top comes down whole, breaking as it lands. Hit high: the
  top storey and its roof go, and tumble down the side. Storeys never fly apart from the middle.
- Pieces fall, bounce once or twice, roll and settle on the ground or the heap, or splash and sink. No piece passes through
  the ground or stops in the air. What is left ends in a stepped, broken edge of courses, not spikes.
- Houses get the same check: keep what already looks right.
- No cost: no frame over 25 ms when a tall tower falls on this Mac, fewer pieces on a phone, and nothing left running after.

This code is shared with the Free game, and the better look is meant for both. Buildings that stand must not change by a
hair. If Free's digest moves, show that only broken buildings moved it, and say so at the top of your report. Old saves with
ruins load, and mending works from every stage.

## Scenes and tests
`ready=tower-falls` (a row of towers and a gun to shoot them with, one click each) and a Free town with towers for its own
tools. Test that no piece is thinner than a set share of its length, that every piece comes to rest on something, and that
mending restores the building exactly. Pictures before and after, side by side.
