# 16j every tag clear            (fix card, by eye)
Model: Opus   Branch: studio/sea/16j-every-tag-clear   From: lights/main at the 16i merge or later
Starts: now. Browser: yes, port 5347 (Neighbours 04 runs beside on 5348). About 60 turns: stop at 80, Result written.

## Why
16i set the pier tags over their crates with `src/life/lights/sea/tag-spots.ts`. Two tags still sit wrong in
`ready=harbour` (seed 7; 16i's `.context/sea-16i/harbour.png`): "Gun · 250 gold" (drawn by
`src/life/lights/acts/gun.show.ts`, not by `tag-spots`) half under the trader's "Trade" chip, and its stalk ends on
open water; "Load 2 casks of oil · 100 gold" covers a cog's sail because its crate stands among the berthed ships.

## What the player gets
Every price tag in the harbour, the Gun's too, over its own thing on dry planks, on a short stalk, clear of every
hull, sail, chip and other tag.

## Done when
Seen at 1440 × 900, every picture opened, in `.context/sea-16j/`. A commit after each line.
1. Look first: `ready=harbour`, `ready=boat-oil`, `ready=gun` on seed 7, and `ready=harbour` on seed 12. `before-*.png`.
2. The Gun tag placed by `tag-spots` with the others, its stalk ending on its crate or gun on the pier.
3. The oil crate set on the pier or quay inshore of the berths, so its tag stands clear. Where it stands in a saved
   world must not move: change only where a new crate is set, or decide where it is drawn, not the save.
4. The same four scenes after: `harbour.png`, `harbour-12.png`, `boat-oil.png`, `gun.png`.
5. Targeted tests (`src/life/lights/sea`, `src/life/lights/acts` where touched), typecheck, eslint on your files, the
   Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/sea/tag-spots.ts`, `start.ts`, `src/life/lights/acts/gun.show.ts`, where the oil crate is set.

## Not in this order
What the tags say or cost. The chapter card at the bottom (it covers pier tags when zoomed: name it, no more).

## Result   (the builder fills this in, then stops)

What changed: the Gun tag is now stood by `tag-spots` with the other pier tags. In `src/life/lights/sea/acts/gun.show.ts`, `PriceTag.ask()` fills the tag and marks it `data-stand="pier"` when her pier exists. Then `src/life/lights/sea/start.ts` adds it to the per-frame `stood` list, anchored on the free pier column nearest the kit's three crates, with dry shore first. It is eased and placed like the other tags, and it is hidden away from her pier. The oil crate's spot now comes from `show.pier.quay`, the dry shore nearest the pier column, inshore of the berths. That change is in `price.ts`, `price.show.ts` and `show.ts`, with a new test in `price.test.ts`. It is draw-only: nothing saved changes and old saves load the same.

Pictures (1440x900, `.context/sea-16j/`): before-*.png are the 16i state. In harbour.png the Gun tag stands over the pier foot by the lamp and the Load-oil tag on the shore beside it. Both are clear of the cog's hull and sail, of each other and of the Trade chip. The Spyglass and Grapnel tags stay over their crates. In boat-oil.png the Lamp oil, Spyglass and Grapnel tags are over their crates, and the Gun tag is at the pier foot's sand spit, faint over the pier posts while the boat's step is asked (the existing quiet style). In gun.png at sea there is no gun tag, as before; the offer shows only at her pier. harbour-12.png (seed 12, day) shows no ships or tags, the same as before.

Tests: `tools/turn.sh heavy npx vitest run` her-pier, any-pier, pier-run, scenes and `src/life/lighthouses`: 16 files and 92 tests passed. tsc reported no errors and eslint on my files was clean.

Free line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` (unchanged).

Asks:
- No gun mesh or crate is drawn under the Gun tag, so its stalk ends on bare planks or shore. A small gun crate at `gunAt` would finish it.
- The chapter card covers the pier tags when the camera is zoomed in.
- The seed-12 harbour scene shows no ships or tags, so it doesn't test the tags.
- In harbour the Load-oil tag flies about 120 px sideways off its quay spot to clear the Gun tag. They are readable but crowded together.

Second pass: a tag now also keeps off her own hull and off every building and prop near the pier. In `start.ts`, `layPier` stores each built column within 10 cells of the pier, above the planks and ground (`builtByPier`). Each frame that column's screen box is added to what the tags must keep off. In `tag-spots.ts`, if nothing within `STALK` (40 px) is clear, a tag tries stalks up to `STALK_FAR` (72 px) before covering anything. A stalk whose upper part runs through another tag or a house also costs more. Re-taken as `harbour-after2.png` and `boat-oil-after2.png` (seed 7), both opened:
- In boat-oil the Gun tag stands on open water below her stern. Only its top border touches the tips of the pier legs.
- In harbour the Gun tag stands on the shore just right of the beacon, and the Load tag is above it. Neither covers the beacon or a roof.
- What's left: the Load stalk runs from its crate (behind the green house) up behind the Gun tag. Weighing that heavier pushed the Gun over the pier sign and the beacon vane, so I kept the lighter weight.

Checks: the targeted tests passed (16 files, 92 tests), tsc and eslint on the two files are clean, and the Free line is unchanged at 78d81893….

## After the merge (director, 2026-12-14)
Merged after a second pass (her own hull and the pier's buildings kept off). The Free line unchanged, typecheck and
eslint clean, sea and every-scene seed 7: 35 files, 260 passed. Seen: `harbour-after2.png`, `boat-oil-after2.png`,
and on the preview after Neighbours 04 merged, `.context/director/d-harbour-n20.png` and `d-trader30.png`: every tag
clear of hulls, the beacon, roofs and the Trade chip. Left: the Gun tag's top edge touches the pier legs in boat-oil;
nothing drawn under the Gun's stalk (an Ask).
