# Fighting 31 What a wonder gives you      (core)

## Derek, 2026-12-23
To the idea that a beaten wonder is yours: "id prefer it to be more like custom vessels or custom things you can add to fleet, i dont think an
actual walking colossus would be the move. itd be too op."

## What the player gets
Each wonder won gives **one thing nobody else has**: a vessel for her fleet, or a piece fitted to a ship, made in that wonder's own image.
Seen across the bay you know where it came from. The director's first thoughts, better ones welcome:
- the Drowned Cathedral: a bell ship; its toll makes foes near it lose their aim for a few seconds
- the Floating Isles: a small balloon tender that goes with the fleet and drops one bomb, then must wind up again
- the Tree: a living ship of green wood, slow, that mends herself at sea
- the Colossus: a bronze ram in the shape of its fist, for any big ship's bow
Cover the wonders that have a fight today, and leave a plain slot (one folder each) for those to come.
- **Fun and different, never too strong.** Each does one clear new thing with a real weakness; none is simply the best ship. Beside a galleon of
  the same price class it wins some fights and loses others: show it in a table. One of each; sunk, she can be built again at the yard for a price.
- **The winning is a moment**: the wonder gives it up before your eyes, and it sails or is lifted into your fleet.
- It is steered, moored, repaired, named, fitted and called to the fleet as every ship is, and has a card. The Almanac shows the ones
  still to win as dark shapes.
Someone who has already won a wonder in an old save gets its gift the next time they sail there.

## Yours
A new folder `src/life/lights/fighting/wonder-gifts/`, and the ship kinds it needs, built on what Sea 40 (her ironclad) made for new kinds.
Scenes: `gift-<wonder>` for each, and `gift-fleet` (all of them sailing together).

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.

## Result
**Each wonder won gives one thing nobody else has**, before your eyes, a moment after it is won (an old save: the next time you sail there).

| Wonder | Gift | How it is given | What it does | Its weakness |
|---|---|---|---|---|
| World Tree | the living ship | a seed flies over, falls in the sea and grows into a ship | mends herself, a hit every 4 s, even under fire | the slowest ship (1.5), half a galleon’s guns |
| Drowned Cathedral | the bell ship | comes up out of the sea bow first, water pouring off her, and tolls | her bell tolls by itself within 17 columns: stars go round every enemy's masthead and they aim wide for 8 s of every 12.5 | half a galleon's guns, a thinner hull (8) |
| Floating Isles | the isle ship | let down out of the sky by her own little isle on its chain | the isle flies out up to 20 columns, over anything, and drops a bomb of 7 hits; at her helm you aim it with the mouse and fire | no guns at all, nothing nearer than 5, the thinnest hull (5) |
| Colossus | the bronze fist | tossed high, turning over, down on to your bow | on the bow of a frigate, galleon or ironclad: sail straight into an enemy and it strikes 8 hits | red hot and useless for 20 s after, and each blow costs your own bow a hit |

One of each. A ship lost is in the yard's list again for 4,500 gold; the fist is cast again on a ship's card for 3,000. Each ship is steered,
moored, mended, named, fitted and called like any other, and her card says what she does. The Almanac shows the ones still to win as dark
shapes with the wonder to win.

**Beside a galleon** (played by the rules, 8 seeds each: fights won, seconds, hull left). None is best everywhere, and the galleon is the quickest at all but one line's fight.

| Fight | Galleon | Bell ship | Isle ship | Living ship |
|---|---|---|---|---|
| alone, a man-o'-war | 75%, 45 s, 31% | 100%, 79 s, 41% | 100%, 89 s, 60% | 100%, 79 s, 43% |
| alone, eight longships | 100%, 70 s, 66% | 100%, 110 s, 59% | 63%, 160 s, 93% | 63%, 154 s, 99% |
| with a galleon, three men-o'-war | 50%, 70 s, 15% | 38%, 84 s, 16% | 13%, 165 s, 33% | 25%, 131 s, 41% |
| with two galleons, five men-o'-war | 63%, 105 s, 6% | 75%, 124 s, 39% | 25%, 195 s, 68% | 63%, 101 s, 33% |

The fist, at the helm of a galleon: a man-o'-war in 35 s instead of 60, but 38% of the hull left instead of 71%; two of them in 94 s instead of 132.
Eight seeds: read a difference of one or two fights (13 to 25%) as none.

**Scenes** (`?empire=new&ready=`): `gift-world-tree`, `gift-cathedral`, `gift-floating-isles`, `gift-colossus` (the givings), `gift-fleet` (all together),
`gift-isle` (aim the isle: click), `gift-fist` (hold W), `gift-yard` (all lost: build them again; the fist on the galleon's card), `lineup-gifts` (beside the galleon).

**Wonders to come:** one folder and one line each, told in `src/life/lights/fighting/wonder-gifts/README.md`.

**Speed**, dev server, 2560 x 1440, 8 s, no frame cap, the Mac busy: `gift-fleet` median 10.1 ms, 95th percentile 15.3; the like-sized `grey-patrol`
(seven ships as well, none of them gifts) 9.6 and 15.5. With no gift owned or being given, nothing is made or drawn.

**Fixed on the way:** a fleet's saved orders dropped every ship whose kind the list did not name (the ironclad's too): `fleet.rules.ts` `read`.

**Shared files changed:** `src/empire/lights-api.ts`; `src/empire/lights/fighting/{foes,tuning}.ts`; `src/empire/lights/sea/{berths,gear,rules,tuning,water}.ts`;
`src/empire/voyage/sailing.ts`; `src/life/lights/fighting/{duel/duel.rules,duel/duel.show,fleet/fleet.rules,kraken/fair,kraken/kraken.rules,serpent/serpent.rules}.ts`;
`src/life/lights/fighting/guns/{define,swivel,bow-chaser,long-gun}`; `src/life/lights/look/lineup/*`; `src/life/lights/sea/{start,mortar/reticle,acts/gun.rules,moor/ropes.system}.ts`;
`src/life/lights/ships/hooks.ts`; `src/life/ships/visit.ts`; `src/parts/actors/ships/{rig,sail.part,build-stages}.ts`; `src/rules/life/berths.fact.ts`; `src/vocab/ships.vocab.ts`;
`src/ui/lights/{almanac,dock,shipyard}.ts`; and the lists in four tests (`litwater`, `yard`, `long-gun`, `ships`).

**Tests:** `src/empire/lights`, `src/ui/lights`, `src/parts/actors/ships`, `src/life/lights/{fighting,ships,sea,look}`, `src/life/ships`, `src/app/ready`, the lines and tap words,
`free-graph`: pass. Typecheck and eslint clean. Free digest `a3a8703fb59950ff03cc9336e7dadfab8110c48a`. `tools/starts.mjs`: all four up, no page errors.

**Not done:** not pictured on a phone (the isle's fire button there is wired as the mortar's, untried). The whole suite was not run. In the scenes of the
givings a whale of the ordinary sea life often comes up beside the new ship. The five wonders without a fight give nothing yet.

**Pictures:** in the workspace's `.context/wonder-gifts/`.
