# World 21: Haverstock, a place you want to sail to

Derek, 2026-12-26: "the small islands kind of around like Haverstock, and like the individual small lighthouses kind of are neglected, they don't have a lot of love"; "rebuild the area zone haverstock. Also, make the towns like Haverstock area look better. They kind of look kind of haphazard right now". "We don't need to add like bespoke things, we need to make it like feel cohesive."

See it first: `?empire=new&ready=moor-six`. The town is grown by the base game's town maker on a small island (`src/world/big/towns.ts`): houses in heaps, no street, no front to the water, docks on every side, two lighthouses, nothing the eye goes to. The islets round it are bare terraced lumps with grey rubble. The generator that fills the near sea: `src/world/big/empire-world.ts`.

## 1. The area round Haverstock (first)
- **The town, composed:** seen from the water first, since that is how she meets it. A harbour front: one good stone quay with room to moor, a row of tall narrow coloured houses along it, fish racks, a crane, nets, lamps. One street up from it to a square with its hall or church; smaller houses climbing behind; gardens and a windmill at the top; one lighthouse, on its point, loved. A clear outline against the sky with one highest thing.
  Few colours that belong together: Haverstock's own. The cannon on its stone tower by the pier stays, and whatever its fight, its trade, its joining and its remembering use.
- **The islands round it belong to it:** a chapel rock joined by a footbridge, a fisher's islet with its hut and drying nets, a grazing island with a shepherd and stone walls, a wooded one with a jetty, a reef with a small light on it. The rubble goes, or becomes a ruin that reads as one (an arch, a stair, a wall with a window). Shores with beaches, coves, a sea stack, reeds; paths that go somewhere. Rowing boats go between them, smoke rises, washing hangs, lamps at dusk.
  All from the game's own pieces and makers; one hand over all of it.
- **The small lighthouses** (`src/life/lights/lighthouses`: Firstlight, the Fallen Tower, Wreckers' Rock, and the ordinary ones): each a little place: a keeper's cottage and garden, a stair, a boat drawn up, waves about the foot; lit, its beam turns over the water at dusk. The same care for each, not the same model.

## 2. Then the other towns
What made Haverstock good becomes a town maker for the sea's towns: a front, a street, a square, an outline, a palette, a character each (fishing, trade, stone, gardens), so no two look alike and none is a heap. Only after I have seen part 1.

## Rules
Empire only, digest the same. Old saves: her own pieces, a town she has taken or that joined her, and ships at its pier lose nothing; if a town's old shape has to stay in an old save, say so and why. No slower to make, draw or keep in memory than now. The mist, the map's picture and the missile's falling go on working with it.
First two stills of part 1, from the helm by day and at dusk, old beside new; send them before the rest. Judge them yourself at full size beside the best of the game. Scenes: `haverstock` (sailing in), `small-lights`.
Sea 49 makes "New area discovered" and gives islands their one thing to find at the same time (`places`): keep the places' marks where they can be reached from the water.

## Result, part 1: Haverstock and its islands (2026-12-26)
**What she sees.** From the water: a stone quay with its pier before the street, a row of tall narrow houses under red roofs, one street up to the
square and the church, whose spire is the highest thing; windmill, lighthouse on its rock, a crane, fish racks, nets, moored boats. Round it: the
chapel rock over a footbridge, the fisher's islet, the shepherd's island with its flock, the wood with its jetty, the old hall, the reef light. The
plain islands just past them have woods. At dusk the windows and quay lanterns are lit and lie on the water, and the last light is warm, not plum.

**How it is made.** Recipes on small maps of their own (`src/life/lights/towns/haverstock/`), laid by `src/world/big/near-places.ts` (`COMPOSED`: which
town, which islands, where). What no block draws (nets, racks, boats, lamps, sheep) is `src/life/lights/towns/dress/`: one still mesh a place, made within
120 columns of her boat and let go past 150; a thing whose ground is gone goes with it.

**Old saves keep their old town, and its islets.** A save builds its world again from its start number, so the new town would move land under her
pieces and her ships. It is therefore landing 11: new Empires only. In a new Empire the towns and lands near the first town lie elsewhere than before.

**Shared files changed**
- `src/render/grade.ts`: the Empire's late dusk is lamplit instead of plum, everywhere in the Empire.
- `src/render/warmlight.ts`, `shaders/composite.ts`: three warm lights instead of two.
- `src/life/lights/sea/horizon.ts`, `sea/start.ts`: a composed town's far glow hangs on its lighthouse and thins away once the town is in sight.
- `src/empire/light.ts`, `src/app/lights.ts`: a town's islands are lit with it, are its own ground, and join with it.
- `src/world/big/finds.ts`: no wreck, shoal or bottle in the town's waters; a mendable ruin with no room takes the next land.

**Traps**
- Once this is live, the ground in these recipes may not change: a landing 11 save makes them again each time it opens. A new shape needs a new number.
- Landing 12 is World 22's, 13 is World 23's, 14 is Penmarsh's (`empire-world.ts`).
- The town's name goes by the start number; the character goes with the town's place in `COMPOSED`.

**Cost, old beside new** (Derek's Mac, headless, dev server, scene `voyage`, 3 openings each, run twice in either order)
- Frame 16.7 ms both; opening 6.2 to 7.0 s new, 6.4 old, on the quiet run. Making the world: no slower (four start numbers).
- Page memory: 154 to 158 MB of heap (+4), buffers the same (231 to 234). About 600 to 960 more pieces of 66,000, mostly trees.

**Checked on GitHub.** Typecheck, lint, the Free digest, and the tests of world/big (old saves among them), towns, sea, ruins and the opening's sound.
Start numbers 7, 3, 12 and 23: all nine mendable ruins; every island but the reef light in 12, which has no room for it.
On v175, seen: day, dusk, the map from afar and near, and the quay hit by the missile's blast (it breaks, smokes and burns; worst frame 67 ms).

## Result, part 2: Penmarsh and its islands (2026-12-27)
**What she sees.** A white town with blue roofs round its own harbour: the harbour light on one head of the way in, the gun on the other; the market
hall with its clock at the back of the basin; thatched cottages, then wheat up the hill to three windmills on the ridge. Round it the marsh (creeks,
reeds, a boardwalk, eel nets), the orchard in rows, and the old mill on its islet. At dusk the basin holds the light of the quay lamps.

**How it is made.** As Haverstock: `src/life/lights/towns/penmarsh/`, the second of `COMPOSED`. A recipe may keep a `mole`, the column the chain's
fifth lighthouse stands on; that light goes first to the town that has one (`lighthouses.ts`), so it is no longer always the farther town's.

**It is landing 14, on top of World 22 (12) and World 23 (13)**: this branch has both merged, so it goes in after them. Old saves keep their old town.

**The ruins** (`finds.ts`). With two composed towns some starts had room for one or two of the three ruins near home. What is wanting now goes on the
same islands a second time, then on the Red Sails' bare lands, then on the far side of the home island.

**Cost, landing 13 beside 14** (as above). Frame 16.7 ms both; page memory 162 to 164 MB of heap; making the world the same (eight starts, 18.9 and 19.0 s
in all); opening 5.7 to 7.4 s and 6.0 to 7.4 s, too uneven to tell apart. Start 23 takes 7 to 9.5 s to make from landing 13 on (1.8 at 12): World 23's to look at.

**Checked.** 16 starts: Penmarsh and its three islands laid, six ships tied at either town's pier and each away again, the harbour light at Penmarsh. 80
starts: all nine ruins. Seen: day, dusk, the missile's blast (it breaks, smokes and burns; worst frame 33 ms), the map from afar and near.
Firstlight may stand within its own light of a town, as it always could; the town's ground is still refused ("This is their town.").
