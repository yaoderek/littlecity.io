# Fighting 52: the last battle, acts 1 to 3

The order is `docs/studio/areas/wonders/orders/03-the-last-battle.md`. Code: `src/life/lights/fighting/last-battle/`. Every place is read from World's plan (`wonders/great-lighthouse.plan.ts`), never copied.

## Result of piece 1: the wall

**The save.** Its own bag, `last-battle`: every gun and gate broken by the plan's names, what each gate has taken, how many of the wall's fleets are sunk, the farthest act. Nothing in it is ever undone. What stands again in the world though it is in the bag (the ring laid anew by a later plan) is taken out quietly.

**The guns** (`last-guns.ts`). Each work of the ring is a guarded box of its own. They sleep till a ship of hers is near; all their crews take turns, so one shot at a time is told. Strikes: a citadel's gun 44, a bastion's 28, an inner bastion's 60.

**The fleets** (`WAVES`). The Red Sails', the Grey Court's, the Iron Fleet's: one at a time, from past the edge of her picture, in line round the wall, till sunk or she is gone. They are the squadrons and the navy there were (`warships.send`, `navy.lay`). While she is at the ring nothing else is dealt: no other squadron, kraken, storm or sight (`claimSea`, `mate/danger.ts`).

**A gate** (`gate.ts`) falls three ways: her guns, once its two citadels are silent (420 strikes); a mortar, whatever still fires; one bomb from a plane on its winch house. A missile bites it and no more. It cracks and groans at once, goes over into the field in one fall some four seconds later, and its dust rolls out over the water.

**Command** passes to the next of her fleet by the rule there was (`fighting/command`). All sunk: home.

**The light** is lit at the tower's foot (`AROUND_GREAT`), once a gate is down. Pieces 2 and 3 put the field and the inner ring between.

**Numbers** (`last-battle.test.ts`, a middling captain, equipment at 3): the fleet is sunk at the wall at first, and gets through it on a later sortie, after 10 to 25 minutes of fighting. Four galleons do not pass.

Scene: `last-wall` (`&at=`, `&off=`: where she lies; `&broken=citadel-195,…`; `&fleet=galleon,galleon`). Tool: `tools/last-look.mjs`.

## Result of piece 2: the drowned field

Act 2 begins with the first gate down. Ten outposts in any order (`last-field.ts`, seen in `last-field.show.ts`); the wall's guns look out to sea and are silent while she is inside, the inner ring's till the field is hers.

**The light.** The tower's lamp is thrown on one mirror after another. The lens burns brighter for 2.8 s, then its sheet of light swings over its third in 11 s, white-hot on the water. It burns what it crosses once a pass: a fifth of her hull. Behind any tall ruin there is none. A mirror broken (130 strikes), its third stays dark.

**The mortars** fire three shells in closing red rings on a ship that has lain still four seconds, never while the light is about to cross her. **The flak islands** hold the sky over their third against planes and missiles. **The foundry** (210 strikes) launches a gunboat about every minute, each fourth a cruiser, two afloat at most. **The prison** broken, its three sloops sail out by its mouth under a gold pennant and fight for her to the end.

**Their ends.** A mirror goes over whole into the water; the broad works burst, blast after blast, and fall in. What was broken before the page was opened is gone quietly.

**Numbers** (`last-field.test.ts`): a middling captain with the best fleet needs three sorties, about 24 minutes, and loses two fleets. Measured before the salvo was eased.

**Found on the way.** A gate or outpost broken before its stones were cut (a gate from past 60 columns) stopped the battle's drawing: it stood though it was down. Mended in `lighthouses/fall/falling.ts`; piece 1 as first pushed (23ef1de7f) has the fault. Hulls among ruins, ways over water and the aiming ray each asked the same columns over and over: asked once now, the answers the same.

**Frames** (Auto, headless, the Mac busy: load 15 to 30, so a run differs from the next by some 6 ms). Median 19 to 30 ms at 1440 × 900 against the Iron City's 17 to 24, p95 38 to 51 against 33 to 37; phone size 20.7 against 22.9, p95 44 against 42. The script's own time a frame is below the siege's (12.0 ms against 13.7, profiled), the picture's triangles about the same. Memory 660 to 1130 MB against 660 to 1070. So on a desktop it is not shown to be no worse: to be measured again on a quiet Mac. The scene has one long frame (0.3 to 0.9 s) some 17 s after it opens, while the ring's opened gate is taken in; a mirror and the foundry falling have none.

Scene: `last-drowned` (`&at=`, `&off=`, `&broken=mirror-1,flak-2`); `last-field` is World's.

## Next

Piece 3: the inner ring and the shield.
