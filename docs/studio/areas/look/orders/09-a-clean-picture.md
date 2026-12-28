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
23. Cards: rows cut through their words at the foot, a line tight on its rule, the lamp's bar out of line; the shipyard's card over half the
    compass and home buttons (ship-shop, ship-menu-helm, shipyard-shop).
24. The map: its cloud crumpled paper by day and square blotches by night; the count dark on dark; a line said peeps out under it.
25. Storm, rough sea and rescue: stars through storm cloud, soot on the swells, the lantern a white blob; a far island torn to a flock of specks.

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

## Result, part 3

Mended: 11 (the last of the first list), 23, 24, and 25 but for the flock. Also a square dark patch in the cloud north of home: a drifting
cloud's shadow lay on the cloud bank and ended where the sea's sheet does.
Causes: a lamp wrote the same glow (1) as a coin flying to the count, which is drawn over the cloud: lamps are 0.99 now, and from above only 1
is over it (OWN_LIGHT, composite.ts). The cloud's tone from above was read at each roof's own place; it is read where the look meets the sea.
Open: the flock (storm, film-storm). For about a second after the film cuts, the Upside-Down City is drawn from its coarse tile, which is made
to be seen from above and has no underside. It wants the film to say where it is about to look (`expectAt`), or that tile kept fine: Platform's.

## The second round: the wonders, the towns, the small lighthouses, the near islands (v178), worst first

1. Otter Reef stands in a hard-edged, muddy brown patch, white cut-out rims round its stones (ashore-chest, place-reef).
2. "New area discovered" lies over the very place it names (penmarsh, islands-near, small-lights).
3. The falls of the Floating Isles are plain blue posts, a few pale sticks on them (floating-isles).
4. The lamps of the wonders' films are flat yellow discs nearly a column wide (babel, sky-village by night).
5. White pads with a pen line round wrecks, small rocks and sea stacks: bright violet cut-outs by night (small-lights, haverstock).
6. Bare tan squares cut into the green along a cliff's edge (haverstock, left; salmon at dusk).
7. Near clouds: huge see-through discs with a drawn edge, flat facets (upside-down, floating-isles, sky-village by day).
8. Woods and orchards are one black mass by night away from a lamp (ashore-village, light-duel).
9. Coins on the water go brown at dusk (haverstock, ashore-bones).
10. The lighthouse beam's foot is a hard pale wedge on the water by night (haverstock, islands-near).
11. A far wonder's outline ends in square steps in the sky just over the horizon (islands-near on a phone held sideways).

## Result, part 4

Mended: 1 to 6. The land's shape, its heights and what stands on it are untouched: only colours, meshes that lie on it, and what its rock's tops
are drawn as. The title: agreed with Home 41, its place and look here, when it comes and what waits for it theirs.
New: `surf` (parts/lights/surf.ts), white water round a small rock in the sea's own ink. Trap: anything lying on the water in another ink gets a
pen line round it.
For others: in `star-fortress` and `sea-wall` her boat is sunk within about eight seconds of the scene opening if nobody steers (Fighting).
In German "Reparieren" is wider than its round button on a phone (Platform 35).

## Result, part 5

Mended: 7 to 11 of the second list. Home 41's half of the title is merged with mine.
Causes: the Empire's night had no `leaf` share (grade.ts), so green things fell to black under the indigo. The thin veil over water sailed but not
lit spares the sea and greys all that stands above it: what gives its own light is let through (composite.ts), and by night it is thinner over land.
A sky cloud (sky-clouds.ts) thins away as she comes under it. The beam of a small lighthouse was cut off by the sea in a line: it fades before it.
`PATTERN.glow` in the Empire reads param b: what a thing keeps of its own light at any hour (the coins on the water).

The title on a phone held upright (`penmarsh`, `new-area-far`): it lay across her ship; now a slim block in the sky, under the
called-out line and beside the round map, clear of ship and town. Sideways it stands 5 px lower, clear of her stern.
The pass that draws the beams never has SEA_DEPTH, only LIGHT_MIST (surface.ts): what is meant for a beam goes under that.

## The third round: the first half hour, home, then the towns (v181), worst first

1. The Star Fortress's wall is a grey chessboard from above: its merlons are whole blocks, each as big as the gap beside it (warned).
2. The Upside-Down City's "anchor rope" is a dotted, jagged line: a fisher's ladder 38 storeys long, its rails under a pixel.
3. The crosshair is printed across the word over what she points at (moor-in, hail, town-sorry).
4. A ripe field is a wooden deck: straight pale and dark boards, a smooth cut edge (big-field, and every home).
5. The road's houses' lights burn white by night, and the road with them (road-town, first-road).
6. The glow round a ship pointed out is a muddy, square blob by night (golden-town, earning-town).
7. Ice floes are bright violet cut-outs by night (cold-north).
8. Pale brown wedges in the grass, with no pen line, at the steps of a cliff close under the eye (haverstock, town-first-shot).
9. Soft orange blobs over open water by night, one above the other (red-sails-waters, greenwood).

## Result, part 6 (the third round, 1 to 7 and 9)

1. A fort's merlon (a block alone on a wall) is drawn smaller and lower, with a cap; the block of the rules is as it was (src/gen/marble/marble.gen.ts).
2. A ladder longer than eight storeys has wider rails and rungs further apart, so it holds as one line far off (house.gen.ts).
3. The crosshair lies under the words of what she points at (sea.css).
4. A ripe field: scattered ears, patches where the wind lies, stalks at its sides, tufts along its open edges (surface.ts, gardens.ts).
5. The road's light and its lamps' halos follow the hour, 0.4 of the day's strength by night (roads.show.ts).
6. The glow round a ship pointed out is softer and thinner (pier-helm.css).
7. Ice floes darken by night with the sea (surface.ts).
9. The orange blobs were the far lights of lit lands (sea/horizon.ts), hung over bare water that the prepared scenes light to open the view. Such a light now stands only over land. In play hardly any stood over water: it is the scenes' pictures that change.

8. The brown wedges: a meadow beside rock faded toward rock, but rock drawn square (src/gen/terrain/crag.ts) has its own straight edge, which cut the fade off half-way. Beside such rock the grass now stays grass (terrain.gen.ts, only the picture; the levels are as they were).

## Result, part 7

1. The brown wedges at a cliff's step (8 above).
2. The glow of a ship pointed out follows her hull: her rail rises to bow and stern, she is cut away under both (pier-helm.ts `box`).
3. The ring round the thing in reach passes under her own ship, and is not drawn over a cliff or a wall: on land only where nearly all of it lies level, else its word stands alone (sea/start.ts).

Looked at and left: the grey patch on the sand by the home fire is a cloud's shadow passing (it drifts away in 40 s).


## The fourth round (v182): the raid, the rescue, the open sea, the towns

Worst first; what is mended moves to "Result, part 8".

1. By night the ship at the helm is one black shape under a lamp that burns (open-sea, rescue, every night at sea).
2. "New: Bomb" over the bar is bare ink straight on the ground, lost by night (town-night-raid, town-siege, town-ally).
3. Khaki tops on low steps between green and green: heather, drawn like a board laid on the step (haverstock, town-first-shot).
4. The dust of a hit on a wall is a row of brown marbles (sea-wall-guns).
5. The ring's gap under her own ship is the first boat's, whichever ship she steers.
6. The glow of a frigate or a galleon has a loose bar in the air behind her stern.

## Result, part 8

1. The ship at the helm is lit by her own masthead lamp from dusk on (sea/boat.system.ts `deckLight`), in the lantern's slot; raiders' torches take it before her.
2. "New: ..." over the bar on the paper pill of the other notes (ui/lights/new-block.css).
3. Heather up to two levels over a green meadow is that meadow's grass (gen/terrain/crag.ts); levels and shapes as before.
4. The dust of a hit is one pale roll, not two brown balls (parts/lights/battle.ts `dustPuffMesh`). Rounder powder smoke tried and taken back: no difference to be seen.
5. The ring's gap is the size of the ship steered (sea/start.ts `herSize`).
6. No glow along a lateen's yard, which swings (fleet/pier-helm.ts).

## Result, part 9 (Derek's playtest, 2026-12-27)

1. "What the fuck is the yellow outline?": the gold hatched wash with its rim round won places and regions is gone from the map, code and all (fighting/conquest/conquest.show.ts). A won place shows by its own mark. Gone too: the pale ring on the water round what E acts on, but on a phone, whose word is on its button (sea/start.ts). The gold ring round the fleet's target on the chart and the map is red, as its crosshair is.
2. "What are these random, circular white things?": six, none of them old storm code.
   - Rings astern of every ship but the first boat: now that boat's V of strokes (`shipWake`, sea/wake.show.ts).
   - A round of white curls and an arc of pale leaves over a fishing spot: deleted. Its fish were laid face down and never seen; they face up now (parts/lights/finds.ts, sea/fishing).
   - Rain's rings all over the sea: 0.35 of the squares, not 0.85, and fainter, the Empire's only (render/shaders/season.ts `RAIN_RINGS`).
   - Ice floes, thin white sheets off green islands: thick blocks, and only where the water is colder than -0.85 (sea/life).
   - A fisher's net, a closed ring of corks: an open net on a rope from its boat (sea/life/between.meshes.ts).
   - "A gun off the screen has fired at you", a bare white curve at the edge: a cannonball and an arrow (fighting/under-fire).
   Looked at and kept: the rings where something falls in or comes up, the whirlpool's arms, the race's eddies, the jellies' glow, the surf round rocks.
3. "Dive and Moor overlap": the helm's tags keep clear of each other, and of the cards, the buttons, the chart, the keys line and the bars (tag/keep-clear.ts).

## Result, part 10 (the towns further out, the fights)

1. Sandbars (sea/life/between.meshes.ts): three sheets with corners, now a wash gone at its rim, in the green of shallow water (sand's own yellow burnt like a fire at dusk).
2. The wind's streaks, lone white scratches round the boat: deleted (sea/boat.system.ts). The pennant shows the wind.
3. Washes with hard steps, now soft (parts/lights/art.ts `lyingSoft`, `lightRound`): the kraken's shadow, the jellies', bells', gift's and pool's light, the crab's and the old turtle's shadow; the gift's shaft of light (wonder-gifts/adrift.meshes.ts).
4. "Take the helm" twice over one ship: the fight's own steps aside while the guide's hand says it (ui/lights/fight-mark.ts).
5. White rings on empty water under the Colossus: the Free rule L06 rings the piers of the blocks inside the giant, which are not drawn. None where a sculpted body has taken its blocks out (life/water/water-ring.behaviour.ts `noPostIn`).

Not seen: the treasure pool's light, the bells' light.
