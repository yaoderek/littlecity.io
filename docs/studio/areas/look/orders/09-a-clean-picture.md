# Look 09: a clean picture

Derek, 2026-12-26: "aesthtic cleanup and stuff too". The bar is the Free game's own drawings, and the best of the Empire: the World Tree, the day sky, the missile's blast.

Go through the prepared scenes in docs/studio/play.txt by day, dusk and night, at full size. List (into this file, worst first, at most 25) all that looks cheap, stiff, broken or as if from another game; then mend from the top.

## Look at least at
- Hard lines, seams, dotted lines, flicker where two faces meet, things floating over or sunk in the ground or water, square mist edges, shapes popping in.
- Smoke, fire, splashes and dust that are plain white lumps (the glider's bomb and the mortar shell are Fighting 41's; find the rest: chimneys, cannon, grey column smoke that shows as stacked discs over far places).
- Unlit land beside the town: flat grey, dead. It should look asleep, not unfinished.
- Colours: too dark or plum at dusk, greys that belong nowhere, one effect many times brighter than the rest (the glow over a town that burns out its roofs).
- The cards, tags and buttons in the Empire: one set of sizes, corners, spacing, icons; nothing overlapping; the pale text over bright mist.

## Rules
Mend with the pieces, colours and shaders there are; no new look, no new monuments, no redesign of a screen he knows. Not slower, not heavier; measure. Pictures old beside new for each.
Borders: Haverstock and the towns are World 21's, the small lighthouses World 22's, bare islands and open sea World 23's, the opening film Look 08's, phone layout Platform 35's, what is unclear Home 41's.

## The list, worst first

Seen in the built game at 1440x900 by day, dusk and night: earning-town, harbour, open-sea, dusk, hard-fight, town-first-shot,
world-tree, ruins, raid-steals, harbour-guns. (More scenes are still to be gone through.)

1. Land no light reaches is flat grey by day beside the bright town (ruins, harbour-guns): a plum shade over green is grey.
2. A blaze over Haverstock at any hour, noon too, bleaching its roofs (town-first-shot): home's and the towns' guide light.
3. Her new ship, or a raider under a tool, wears a yellow tent over hull and mast; by night a grey one (earning-town).
4. A grey-green dirty ring round the fire at dusk (dusk, raid-steals).
5. Yellow burnt spots at the doors at dusk; roofs between a door and the fire burnt orange by night (raid-steals, harbour-guns).
6. Pale flat discs heaped on the water off a river's mouth (open-sea).
7. The wonder's name tag half off the page, under the Missions (world-tree).
8. The Missions' small text runs to the card's very edge at the helm (hard-fight).
9. The scene `harbour` opens over nothing but cloud.
10. Chimney smoke and the fire's smoke are see-through discs one over another; by night blue ones in front of the fire.
11. Things under the cloud show as pale scraps by day and lone lamp specks by night (harbour).
12. The ships' and land's colours go washed and grey by day in water not lit (hard-fight).
13. Cannon smoke and the burst on a hull are grey lumps by night (hard-fight).
14. The keys' row in the corner is pale text over bright ground (every town scene).
15. Far towns' smoke stands as a column of cut discs (moor-six).
16. Torn white blocks along the horizon where the cloud meets the far water (great-lighthouse).
17. Where a ship lies on the bottom: a flat blue slab, its stern cut off square, warm grey at dusk (hard-fight).
18. A fish shoal is a cut-out with corners, ringed by oblongs; by night the brightest blue on the water (harbour, first-raid-tools).
19. The kraken's arms under the water are ruled ribbons, one inside the other (kraken); the serpent's dark the same.
20. A ruled line across the night's sky just above the horizon (blast-wall).
21. The coins on the water are nearly black by night (town-first-shot).
22. The rings behind ships grow into a tangle of thick, cornered white hooks (town-first-shot by day, hard-fight).

## Result, part 1

Mended: 1, 2, 3, 5, 6, 7, 8, 9, 14, 15, and 10 in part (smoke blends now; by night it is still blue).
4 was mostly no fault: the dark patch by the fire is a drifting cloud's shadow. The fire's light can no longer darken what it falls on.
Pictures, old left, new right: `.context/look-09/` in the workspace. Again: `tools/scene-look.mjs`.
Traps: the Empire's water is drawn by `surface.ts` under SEA_DEPTH, not by `shaders/sea.ts`. A picture taken right after a scene opens
always has the same cloud's shadow by the fire.

## Result, part 2

Mended: 17, 18, 19, 20, 21, 22, the rest of 10, and 13 (powder smoke is one cloud with one line round it; seen by day only).
16 and 12 are no longer to be seen: the water of great-lighthouse and hard-fight is discovered now. 11 is still open.
Tools: `lyingSoft` (parts/lights/art.ts) lays a flat wash with a soft rim; `wakeRing` for the Empire is in life/lights/sea/wake.show.ts.
Traps: `tools/check.sh` with no folder named fails every test part. `tools/turn.sh` gives up after 30 minutes.
