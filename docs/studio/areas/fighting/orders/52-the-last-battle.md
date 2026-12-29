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

## Result of piece 3: the inner ring and the shield

**The shield** (`blast/shield.ts`, seen in `last-shield.show.ts`). A dome over ring and tower from the first minute. Missiles, rockets and mortar shells burst on it and it ripples; a cannonball is too small for it; a ship sails in under its rim. The skin answers a missile before it is there: rings of light run in on the place it is flying at.

**The inner ring.** Two gates and their four bastions, the closest and hardest guns of the game, and two groups of its own ships (`WARDS`). In the lagoon behind it the mortars fire though the field is silent, at a ship that lies still 1.5 s.

**The generator** (170 strikes, by her guns only, so through a gate). As it dies the dome cracks from over it into panes across the whole sky, and now a missile goes through.

**The last stand.** What still stands of the ring's guns, and the tower's own lamp thrown straight down on her. When the last gun falls the light can be lit.

**Shorter** (the director's note): strikes for a gate 200, citadel gun 28, bastion 28, inner 40, mirror 190, foundry 300, and each outpost broken takes 5% off the mirrors and the foundry left. A ship of the ring's own squadrons once sunk stays sunk.

**Flak against a missile** was never seen: its shells were single streaks from behind. The three towers now reach 74 columns and burst their shells ahead of it; it is flown round them or lost.

**The ring's own stone.** Its blocks are marble of a colour past the palette's (`DARK_STONE`, `core/whole.ts`), dark in face, rubble and break. The recipe's version is 5, so a saved ring is laid anew in it.

**The missile's look back** at something that falls against a wall stays where it was thrown back to; it stared at bare wall for five seconds.

**The long frame** at 17 s: as the town's detail arrives, every chimney's puffs (2,700), garrisons and dogs of the whole chart were made in one frame, and the card's buffer grew ten times over. They are made as they are first near.

**Frames after piece 3** (Auto, headless, `turn.sh alone`, one run each at 81bac5526; the longest-running work goes on in Platform 41): median 16.8 ms in the field and the city at both sizes. The slowest twentieth of the field 25 ms and over, against the city's 19 to 20; its longest frames 59 ms (phone 101) against 37 (33). So the field is still the slower. Held after a collection the two are level (field 563 MB, city 555); `usedJSHeapSize` shows what is not yet collected. A hill burnt long ago began to grow back as its district came in, and had the town written again for a minute and a half: mended (`director.ts`).

**The inner ring and the last stand** (d26d24aed with Platform 41's c259b0211 merged in a scratch copy; `slow-frames.mjs --auto --bare --mid 8`, the ship fighting, two runs each beside the city). "Work" is the page's own, from 8 s on.

| 2560x1440 | Iron City | Ring | Last stand |
|---|---|---|---|
| Frames a second | 51, 57 | 55, 53 | 52, 56 |
| Work, median ms | 14.2, 10.8 | 12.5, 10.0 | 14.2, 13.7 |
| Work, p95 ms | 27, 18 | 24, 28 | 27, 24 |
| Longest frame of the run, ms | 100, 100 | 100, 100 | 117, 150 |

| Phone size | Iron City | Ring | Last stand |
|---|---|---|---|
| Frames a second | 60, 60 | 58, 56 | 59, 58 |
| Work, median ms | 7.0, 8.9 | 12.8, 14.0 | 11.0, 12.1 |
| Work, p95 ms | 13, 16 | 22, 25 | 20, 21 |
| Longest frame of the run, ms | 67, 67 | 100, 83 | 100, 83 |

On the desktop level with the city within what two runs can tell; at phone size 1 to 4 frames a second fewer. Memory was not measured here. The scenes take some 30 s to open as they are built; a real save made in one opened in 12.7 s on the development server, one made at the city in 5.7 (one run each, not looked into).

Scene: `last-shield` (`&broken=inner-west,generator`: the last stand). `&fleet=` works in all three scenes. Tool: `tools/last-reload.mjs` (a real save, reloaded).

**Numbers** (the test captain, middling, equipment at 3, one run each): the wall 9 minutes in two sorties, the field 15 in two, the ring and the last stand 12 in three: 36 in all. A whole fleet is lost in four of the seven.

**A ruin between the helm's eye and her** gives way as the wall does: she hides from the light, not from the player.
