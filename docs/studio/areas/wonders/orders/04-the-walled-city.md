# Wonders 04: the Great Lighthouse's walled city

Replaces "The place" in order 03, and act 1's gates. The drawn fortress of World 24 goes, all of it but the tower.

Derek, 2026-12-29: "the new great lighthouse outer walls are unacceptable and not up to standard / aesthetic. they shouldn't be made out of weird foreign blocks, should still be native blocks so you can actually feel like you're destroying something rather than hitting a boss. this is just the wrong art direction. doesn't feel like it belongs in the game." "a city sprawling kind of like this with the red roofs would be cool. like I'm talking sprawl. this is just inspo, you don't have to copy, but notice the layouts." "you can't really play dynamically against what you have and i don't like that. i want to blast through any part of the wall if i so please."

Their picture: `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-lights-preview/.context/director/inspo-city.jpg` (not ours: look at it, never put it in the repository or the game).

## Two rules above all others

1. **Everything is the game's own blocks**: the same pieces, roofs, windows, trees and quays a player builds with, dressed as theirs are. No drawn walls, skins, meshes or special stone. Only the lighthouse tower stays as it is.
2. **Anything she hits breaks, where she hits it.** No strike counts, no gate that is "the" way in, no health bar on a wall. A hole blasted in the wall down to the water is a way in, anywhere on it, for her and her fleet. A tower whose foot is shot away falls, with its gun. A missile or a bomb takes a great bite.

## What the picture teaches

- One long **curtain wall that winds with the coast**, never a circle: headlands, coves, a beach outside it, a corner that juts into the sea. It is low (6 to 8 levels). Its rhythm is **many small towers all alike, each with a red cap**, every dozen columns or so, some fifty of them.
- Inside, **hundreds of small red-roofed houses**, thick and at all angles, with trees between them. That is the sprawl: small things without number, not big things.
- **Quarters told apart by colour and kind**: the red city; a harbour quarter with green roofs, dark timber forts, piers and moored warships; gardens on a rocky hill; white squares.
- **A few grand buildings** stand up out of it, three or four times a house's height: domes on stacked colonnades, a long hall with a stepped roof, a round arcade about a square. The eye goes wall, roofs, domes, tower.
- Warm, bright, beautiful. It is a capital, and the enemy holds it.

## The place

The same slot, 216 across, and the same middle. Land and sea both: a broad low city island cut by **canals and basins her ships can sail and fight in** (8 columns wide at least, about 12 since World 29, basins 20 and more), so that a hole in the wall always leads on to water within a few columns. Where the wall crosses water it stands in it.

The ten outposts keep their ids and their work (mirrors, flak, mortars, foundry, prison) and become buildings of the city, each a landmark among the roofs: a mirror is a domed tower with its lens, the foundry the great timber arsenal, the prison a harbour fort. The inner wall goes round the lighthouse's hill the same way, whiter and higher. The shield's generator stands under the greatest dome.

## The battle on it

The save, the fleets, the light, the outposts, the shield and the last stand of Fighting 52 stay. What changes: guns are cannons on real towers and die with them; she is "inside" when she is inside, by whatever way; the generator is a building that can be shot, burnt or bombed once she is under the shield. What is broken is the world's own blocks, so it is broken in the save by itself. Fires run through the roofs as they do in any town.

## In this order, and Derek sees each

1. **A corner, playable.** About 70 columns of the wall on the side toward home with a headland and a cove, eight or so towers with guns, the harbour quarter and some eighty red-roofed houses behind it, one canal and one grand domed building. Beside it the rest of today's fortress may simply be gone. Scene `city-corner`: her late fleet before it, planes and missiles aboard. The whole test: is it beautiful, does it belong, and is it fun to blow a hole anywhere and sail in?
2. Only after Derek's yes: the whole city.
3. The battle fitted to it, then the performance pass, then the air and the ending's last frames.

## Limits

Frames and memory at the Iron City's or better on Auto. The whole city is several times the Iron City's blocks: far parts must be cheap, and step 1 says in numbers what one quarter costs, so the whole is known before it is built. Old saves and those of v203 to v207 open with her towns kept. Free's digest unchanged.

## The whole city, as built (World 27): the doors for Fighting

All of it is in `src/life/lights/wonders/walled-city/whole.ts`, in the slot's own columns (chart = column + `ORIGIN`). The corner is `plan.ts`, as Derek played it in v211.

- **Towers.** `TOWERS`: 58 on the outer wall, `tower-0` to `tower-57` (0 to 10 the corner's, as saved in v211). `INNER_TOWERS`: 21 on the inner wall, `keep-0` to `keep-20`. One gun each, a work of its own in `LAST_WORKS` (parts `tower`, `keep`). A tower falls with its gun by itself.
- **What holds the light, till the battle moves in:** the 21 `keep` guns, not all 79 (`last-battle.rules.ts`, `keep`). Yours to change.
- **Outposts.** `POSTS`, the ten ids kept, each with its middle, its ground and `guns` (columns, and the level they stand on): flak-1 (111,40), mirror-1 (132,38), mortar-1 (168,55), prison-1 (180,104), flak-2 (183,152), mirror-2 (156,170), foundry-1 (108,173), flak-3 (70,178), mirror-3 (60,126), mortar-2 (48,98). Their guns fire already. A mirror's lens is the `lighthouse` blocks in its open top.
- **Generator.** Under the greatest dome, `GREATEST` (137,137), on land level 4, inside the inner wall. It has the lagoon on three sides.
- **Where fleets sail.** Water runs all the way round behind the outer wall, wide enough for the carrier (checked over the real blocks). Room to turn: `BASINS` (99,34), (171,128), (56,150), about 22 columns across, and the lagoon east of the hill, round (148,110). `CANALS` are the ways between quarters.
- **Inside.** `sideOf(x, z)`: 0 outside, 1 in the city, 2 within the inner wall.
- **The old numbers** (`great-lighthouse.plan.ts`: rings, gates, `OUTPOSTS`' and `GENERATOR`'s places, the shield's middle) still say where the ring's things were. Nothing of the city reads them.
- **Never one district.** `stretchOf` cuts the walls into stretches for the resolver (`setDistrictCuts`), or every shot would work out 36,000 blocks again.


## Wider canals and passages (World 29)

Derek, 2026-12-29: "i love the city", and "make the canals, passageways SLIGHTLY wider so that a fleet could pass through, right now its a bit cramped."

- **The width.** The battleship (`ironclad`) is 11.5 long and 2.9 in the beam, the largest hull (`carrier`) 17.9 by 4.4. Her fleet sails abreast of her with 2 columns of water between hulls: battleship and two galleons abreast take 11.4 columns, and she comes about on the spot in 11.9. So about 12 is wanted; where it is less they fall into her wake, one hull wide.
- **What it came to** (open water straight across, over the real blocks): behind the outer wall 12.5 in the middle case (was 8.8), outside the inner wall 11.8 (was 8.5). `WIDER` in `whole.ts` is what the shores were drawn back by.
- **Cleared:** the six rocks of the corner and three of the city's, the corner's bridge (it shut the way round behind the wall), the long piers and stages, the wall's rows of houses across from an outpost.
- **Still narrow,** because an outpost stands there and keeps its place: 5 to 7 columns by flak-2, flak-3 and the prison, and about 3 at the arsenal's south-west corner. Round the arsenal there is a new canal, (101,155) to (92,174).
- Every tower, outpost, basin, dome and berth is where it was. Recipe version 8, shared with Fighting 56's hill shore: a kept Empire has the city laid anew once, what was shot down stays down (`relay.ts`, `shotTo`).
- 33,883 blocks (36,122 before). `city-corner` takes `&from=`, `&to=` and `&holes=` to lie anywhere in the city.

## Result: the battle on it (Fighting 55)

All in `src/life/lights/fighting/last-battle/`; every place is `city.ts`'s, over World's `whole.ts`.

- **One fight, no acts** (`last-battle.rules.ts`). Outside, the fleets of three nations come one on the heels of another. Inside, 19 ships lie moored in seven waters: those she comes upon cast off, and while no more than two of his are at her the next do, from another side each time; then what is left of the fleets outside comes in through her hole. Never more than about ten of his sail at once (`TIDE.most`), none comes or goes where she sees it.
- **Ways in** (`lanes.ts`): the city's water is looked over again whenever something comes down, so a hole anywhere is a way for her, her fleet and his.
- **The outposts** (`last-field.ts`) work till they are rubble, and are nothing but blocks: a mirror's light is stopped by what stands (a wall, a row of houses), the mortars find who lies still, the flak forts own the sky, the foundry sends a gunboat a minute, the prison's three ships are hers once its guns are down. No strike counts: a storey with less than half of it left gives way.
- **The shield** lies over all within the inner wall till the greatest dome falls in. A shaft of its light shows where it comes from.
- **The last stand**: the flagship lies in the widest water inside, before the greatest dome; the tower throws its own light. Generator rubble and flagship sunk, it is over: the guns fall silent and E lights it. No towers to count; `keep` holds nothing any more.
- **The Missions** say one thing, with one mark: the wall, the hole, the inner wall, an outpost that strikes her within 50 columns, the generator, the flagship.
- **The save**: `broken` holds every gun, ship and outpost by name, and `won`. Bags of v208 to v217 are read into it.
- **Scenes**: `last-outside`, `last-inside`, `last-stand`, `last-light` (the first three take `&broken=mirror-1,flak-2`); `last-stand&shield` is the moment before, the greatest dome still standing. `last-wall`, `last-drowned` and `last-shield` are gone.
- **Numbers** (World 27's way, dev server, High): `last-inside` 18.4 ms mean, `last-stand` 19.9 ms, phone size inside 16.7 ms. Memory at one spot within the inner wall (`city-corner&b=100&r=39`): v217 889 to 988 MB, now 855 to 897; the late fleet's `last-stand` 988 to 1,023. What grows as she nears the middle is the city's own trees and furniture, each a mesh of its own (over 20,000).
