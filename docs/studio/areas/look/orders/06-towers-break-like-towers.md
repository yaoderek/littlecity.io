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

## Result

**Free's digest moved: `78d81893…` → `a3a8703f…`, by broken buildings only.** Of 399 lines (319 Free scenarios, 80
islands) five changed, all towns with ruins in them: `bandstand-ruins`, `mischief-ruins-houses`, `mischief-ruins-kinds`,
`mischief-ruins-tall`, and `orchard-ruins` (its shape number only; its mesh is the same). Dressing, parts, walking and
share code are the same in all five. Building by building in the four whose mesh moved: all 85 whole ones identical, 77
changed, every one a ruin. The new scenario `empire.tower-falls` is one more line.

**What was wrong** (pictures first, old code): needles as long as the tower; storeys flying apart from the middle; pieces
standing on end, hanging in the air or sunk in the ground; rubble that blinked out as it landed; holes one could see
through a castle to the grass behind; on the Empire's big map, splashes on dry land.

**What it does now**
- **A tower** (round, square, lighthouse, windmill) hit low cracks, leans toward the side it was hit on (or the nearest open side), goes over whole, and breaks
  as it lands into wall sections with real thickness and stone courses, plus crumbs. Hit high, the top storey and roof
  tumble down the side. The stump ends in a stepped edge of courses. In the sea it goes over into the water and sinks.
- **Every piece lies on something**: laid one by one on the ground, the heap and each other; none held by an edge alone.
  A piece with no room to lie goes to dust.
- **Castles and wonders** (wide stone): a breach is closed in behind with its own stone and has a floor; the slabs are
  smaller and thicker and fall to the foot of the wall.
- **Houses** keep their break; their pieces now lie on the heap by the same rules.
- **Mending** carries the strewn part off piece by piece, then builds as before. Old ruins load as they are; they say no
  fall direction, so a tower's lies beside its foot. The direction is kept in spare bits of `Block.ruin`.

**Cost on this Mac** (load 23, tests running beside it): 8 falls, tall tower and lighthouse. 4 had no frame over 25 ms;
4 dropped one or two (33 ms; one of 67 ms). The game's own work in the worst frame of a fall: 12 to 23 ms in 6 falls, 32
and 37 ms in 2. Nothing left flying after. A phone flies at most 18 pieces. **`perf:edit` fails its budget here, and fails it
just as much on the old code**: best of five, a town edit 139 ms now, 145 before (budget 52). Not run on a quiet Mac.

**Scenes** (port 5428): `?empire=new&ready=tower-falls`, five towers on the shore, at the helm, click to fire;
`?scenario=empire.tower-falls&mischief`, a Free town of towers, a castle, a mill and houses for Free's own tools.

**Tests**: damage 35, engine and resolve set 114, Empire fights with the scene and Free graph 40, no-throw and opening 8,
all pass; typecheck and lint clean. New: no needle pieces, every piece rests on something, a tower shot down from three
heights mends to the exact mesh, a keep's pieces never hang over the edge, each tower in the scene can be hit.

**Pictures** (this workspace, `.context/look-06/`): `pairs-*.png` before over after for 18 cases; `keep/`, `emp-before/`,
`emp-final/` (cannon fire), `wonder3/`, `mend/`. Sheets again: `node tools/fall-frames.mjs`.

**Not done**
- Storeys above a breach in a wide castle or wonder still stand if their neighbours do: only what is hit breaks.
- No frame times on a quiet Mac or a real phone; the phone was a phone-sized window here.
- Of Free's tools only the blast was pictured; nuke, lightning, saucer and mallet share the code but were not looked at.
