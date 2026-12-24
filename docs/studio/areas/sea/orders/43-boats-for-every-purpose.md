# Sea 43 Boats for every purpose, their own dock, and more to buy      (core)

## Derek, 2026-12-23
"add a speed oriented boat like a sailboat, other specialized boats. like an explorer, catamaran, many other boats. should require a new dock to
build these. also more items too"

## What the player gets
1. **A new dock of its own** (the director's thought for a name: the Boatyard): light, quick, bright boats beside the shipyard's heavy ships. It is built from the bar like
   any building (Home 30's rule: one way to build), comes early enough to be a second road through the game, and grows as she adds to it. Its card shows
   every boat it can build and what the next ones need.
2. **At least eight boats, each for one thing it does better than anything else**, each seen and felt in the first ten seconds at the helm:
   - a racing sloop: the fastest thing on the water, heels hard over, paper-thin
   - a catamaran: nearly as fast, turns on a coin, skims shallows where no keel goes
   - an explorer: sees far through the mist, needs no harbour for long, finds treasure and wrecks from further off
   and more of that kind, better ones welcome: a tug that tows a limping ship home, a fishing smack with great nets, a salvage barge with a crane, a fire ship to send
   blazing into a fleet, a whaler's longboat with a harpoon, an ice breaker for the north, a paddle steamer that laughs at the wind, a submersible.
   Leave out any that is only a number changed. **Every one looks its own at a glance from the high helm view**: its hull, its rig, how it moves, its wake.
3. **Somewhere to use them**: a place or a job each is right for. Races round buoys against the clock or a rival with a small prize suit the fast ones.
4. **More to buy in the Shop**, at least twelve new things that change how she sails or fights, not only by how much: say a grapnel to board and take a ship, smoke to vanish in,
   mines dropped astern, a figurehead's blessing, oars for a calm, a diving bell, a signal rocket that calls the fleet, a decoy, a drag anchor for a hand-brake turn,
   lanterns and sail colours to make her hers. Group the Shop so that it stays easy: what a thing does is one line and a picture. Few slots on a boat, so choosing matters.
A table in the Result: each boat and each item, its price, what it is best at, what it is bad at, and a fight or a race against its nearest neighbour. None best at everything.

## Yours
`src/life/lights/sea/shop/`, the new boats and their dock, built on what Sea 40 (her ironclad) made for new kinds and Home 30 for building. Each boat its own folder.
They are bought, named, moored, repaired, fitted, pointed at to join the fleet, saved and sunk as every ship is. What a wonder gives is Fighting 31: stay off it.
Scenes `boatyard`, `boats` (all of them side by side at sea), `boat-<name>` at the helm of each, `race`, and `shop-new`.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Several agents work side by side:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.

## Result, first batch: the Boatyard and its first three boats
Branch `yaoderek/boats-and-new-dock`. Scenes: `ready=boatyard`, `boats` (side by side at sea), `boat-sloop`, `boat-catamaran`, `boat-explorer` (at the helm).

**The Boatyard.** An ordinary building on the Buildings tab, 250 gold (half as much again for each more), offered once her first boat is mended.
The boathouse comes with its slip; the slip turns to the shore under the pointer. Docks built onto it make it grow: 4 for level 2, 8 for level 3 (13 and 18 for levels 4 and 5, second batch).
Its card has every boat it builds, a line on what each is best at, three bars, a price, and what the next one needs. The shipyard builds none of
these, and the Boatyard no ships. A boat is built on the slip, slides down it, and lies in a row off its end.

| Boat | Gold | Level | Top speed | Turn | Hits | Guns a side | Slots | Lamp | Best at | Bad at |
|---|---|---|---|---|---|---|---|---|---|---|
| Racing sloop | 450 | 1 | 3.9 | 48 | 2 | 0 | 1 | 50 | the fastest afloat; heels hard, thin straight wake | no guns, two hits |
| Catamaran | 900 | 2 | 3.0 (3.3 until the races were timed) | 95 | 3 | 0 | 2 | 60 | turns in her own length, a third faster over shallows | no guns |
| Explorer | 1,600 | 3 | 2.5 | 42 | 6 | 1 | 2 | 180 | sees furthest of the three, mends herself at sea, rides rough water | slow to turn, one gun |

**Numbers.** Dev server, 2560 x 1440, median / 95th percentile frame, ms: `voyage` (before) 16.6 / 21.2; `boat-sloop` 16.6 / 18.2;
`boat-catamaran` 16.7 / 18.0; `boat-explorer` 16.6 / 18.5; `boats` 16.6 / 21.4; `shipyard-town` (before) 16.6 / 18.9; `boatyard` 16.7 / 18.8.

**Checks.** Typecheck and lint clean; tests of every file changed pass, `free-graph` and the nine languages with them. Free digest unchanged. `starts.mjs`:
no page errors in all four. `perf:edit` was over its budget on a loaded Mac, and so was the commit this branch started from, by as much: to be measured again on a quiet Mac.

**Found on the way.** Three leftovers of Sea 40, fixed here with the same lines as on `lights/main`: the phone's short lines for the ironclad's two steps,
the lamp test's list, and ships that cost no Blocks refused when the count is below nothing.

**Shared files changed.** `core/{whole,kinds}.ts`; `rules/roles/R-K06`, `rules/life/berths.fact.ts`; `vocab/ships.vocab.ts`; `style/palette.ts`;
`render/worldmap.ts`; `fly/solid.ts`; `life/mischief/{ground,engine}.ts`; `life/town/chains/build.ts`; `life/birds/town.ts`; `life/ships/{body,visit}.ts`;
`parts/actors/ships/{rig,sail.part,build-stages,empire/cloth}.ts`; `empire/lights-api.ts`, `empire/lights/empire.ts`, `empire/lights/shared/{blocks,ledger,look,context,pieces,tuning}.ts`,
`empire/lights/sea/{rules,tuning,berths,water,gear}.ts`, `empire/lights/fighting/tuning.ts`, `empire/voyage/sailing.ts`;
`life/lights/ships/{billow,hooks,director,start,yard-hover,yard.system,fleet.system}.ts`, `life/lights/pieces/yards.ts`, `life/lights/sea/{start,chart/source,acts/gun.rules,moor/ropes.system}.ts`,
the rules of `duel`, `kraken` and the guns in `life/lights/fighting`, `life/lights/look/lineup`; `ui/{icons,pieces}.ts`, `ui/lights/{tray,words,recipes,dock,shipyard,shipyard.css}`,
`ui/lights/works/{stamp,works-ui,blockworks.lines}.ts`, `ui/lights/phone/hint.ts`; `app/main.ts`; eight locale files. `sea/yard.ts` and `jobs/helm.ts` are untouched.

**Not done yet.** Seven more boats, the races, the Shop's new things, and the table of races and fights between neighbours. Nobody has yet played from the first
mended boat to the third level in one sitting. Pictures: `.context/boats/` in this workspace.

## Result, second batch: seven more boats, each with a job
Scenes: `ready=boats` (all ten, a skiff and a cog for size), `boat-smack`, `boat-whaler`, `boat-steamer`, `boat-towboat`, `boat-salvager`, `boat-fireship`, `boat-submersible`.
Each opens beside what she is for. F does her job; its word stands over what it is done to. A phone's thumb button does the same.

| Boat | Gold | Level | Top speed | Turn | Hits | Guns a side | Slots | Lamp | Best at | Bad at |
|---|---|---|---|---|---|---|---|---|---|---|
| Fishing smack | 300 | 1 | 2.4 | 45 | 4 | 0 | 1 | 60 | two great nets of her own: fishes at full speed, 2.5 times the gold | slow, no guns |
| Harpoon longboat | 700 | 2 | 2.9 | 70 | 3 | 0 | 1 | 50 | a harpoon from the first day, loaded in half the time; oars | three hits, no guns |
| Paddle steamer | 1,400 | 3 | 2.9 | 40 | 7 | 2 | 2 | 90 | asks no wind: full speed at once, ahead or astern; feels 15% of a rough sea or a whirlpool | turns slowly |
| Tug | 1,100 | 3 | 2.3 | 60 | 8 | 0 | 1 | 70 | tows a hurt ship: no enemy sees it, and a hit is mended every 2.5 s | slow, no guns |
| Salvage barge | 2,200 | 4 | 1.9 | 34 | 6 | 0 | 2 | 70 | lifts a sunken ship of hers, half whole, with what was fitted to it; wreckage pays 3 times | the slowest afloat |
| Fire ship | 800 | 4 | 3.0 | 45 | 2 | 0 | 0 | 50 | lit, blows up on an enemy: half its hits, and it burns on | spent in one go |
| Submersible | 4,000 | 5 | 2.2 | 55 | 5 | 0 | 1 | 60 | 22 s under water, unseen; a charge of 6 hits under each enemy she passes beneath | slow; no guns when up |

**Checks.** Typecheck and lint clean. The tests of what changed pass (boats' jobs, ships' drawings, fleet, duel, guns, harpoon, kraken, wreckage, sailing, fishing, Shop,
nine languages, `free-graph`), not the whole suite. Free digest unchanged. `starts.mjs`: no page errors in all four.
Frames at 2560 x 1440 under sail, median / 95th percentile, ms: `boats` 16.6 / 21.3; `boat-smack` 16.5 / 20.9; `boat-steamer` 16.6 / 18.4; `boat-fireship` 16.6 / 18.6; `boat-submersible` 16.7 / 18.2.

**Found on the way, fixed.** Her ironclad, left out at sea, was dropped from the fleet's save and came back at home (`fleet.rules.ts` listed the old kinds only).

**Shared files changed.** `empire/lights/fighting/foes.ts` (ships hidden from foes); `empire/voyage/{sailing,voyage}.ts` (engines); in `life/lights/fighting`: `duel/duel.rules.ts` (`mendShip`),
`fleet/fleet.rules.ts` (the save), `guns/{define,long-gun,bow-chaser,swivel}`, `harpooners/her-harpoon.rules.ts`, `wreckage/wreckage.rules.ts`, `kraken/kraken.rules.ts` (weights);
in `life/lights/sea`: `start.ts` (F), `fishing/*`, `hostile/carry.ts`, `mortar/mortar.show.ts` (its blast, lent), `moor/ropes.system.ts`, `shop/shop.show.ts`, `touch/*`;
`life/lights/{tag/tag,ships/fleet.system,look/lineup/*}.ts`; `parts/actors/ships/{rig,ships.test}.ts`; `rules/life/berths.fact.ts`; `vocab/ships.vocab.ts`. `sea/yard.ts` and `jobs/helm.ts` are untouched.

**Not done yet.** The races, the Shop's new things, and the table of races and fights between neighbours. The fire ship's hit on an enemy is tested, not pictured. No whole game has been
played through these prices yet. Pictures: `.context/boats/`.

## Result, after the second batch: the submersible under water, and an open slip
**The submersible, down, is plainly a submarine** (`ready=boat-submersible`, F): her copper hull seen through the water with its plates, conning tower and hatch, lit portholes down
both sides, her lit eye throwing a beam ahead, square planes and a turning screw; her brass periscope stands out of the water and a line of bubbles is her only wake (`boatyard/submersible/under.ts`).

**No visitor lies in the Boatyard.** The ship across its slip was the harbour's merchant cog: every Dock was a berth to it. A Boatyard's slip and the Docks joined to it are now no
berth for a big ship or a fishing boat, and no rowboat is moored off the slip's mouth (`rules/life/berths.fact.ts`, L17, L18). A town's trader had the same fault waiting: she took
any Dock for a pier, and lay at its head unchecked when no berth fitted. She now takes a berth, the quay or the beach only where her whole hull is clear of what is built and of the ships there;
with no such place she stays home, and if something is built there while she is on her way she comes about (`towns/way-in.ts`, out of `towns/start.ts`). A raider's longship already
keeps off every Dock. Tests: `towns/boatyard-berth.test.ts`, on the shores of seeds 7, 1 and 12.

## Result, third batch: the Shop, the races, and the table
**The races** (`ready=race`). Six striped buoys and a gold start buoy with a chequered flag lie on the open water nearest her Boatyard; the Heron, a sloop under red sails, waits by the
start. At the start buoy E (on a phone, the Race button) counts 3, 2, 1. A gold arrow stands over the next buoy, or at the edge of the screen when it is out of sight; one pill shows the time, the buoy and
1st or 2nd. First home wins: 150 gold, then 300, then 600, then 40 a race; the Heron sails harder after each of the first two wins. Any boat may race. She sails by the helm's own step: same wind,
turn and shores. The course and her best time are saved; built over, the course is laid somewhere else.

**The Shop** (`ready=shop-new`, `shop-aid`, `shop-hull`). Five shelves: Sailing, and so on by what a thing is for. Fourteen new things, a picture and one line each. Eight are used at the helm with the
number keys 1 to 5 (buttons on a phone), four work by themselves, and sail colours and lanterns take no slot.

### Every ship and boat: a race and a fight
Race: seconds round the course (78 to 124 columns, by the room there is; here the largest), the same helmsman, the mean of four winds, nothing fitted. Fight: side by side, every ball striking, no hand aiming: worked out from hits, guns and
reload, not played. `race/balance.test.ts` holds that of any two, each is better at something.

| Ship | Gold | Race | Hits | Guns | Slots | Best at | Bad at | Against its nearest neighbour |
|---|---|---|---|---|---|---|---|---|
| Skiff | 150 | 30.1 | 3 | 0 | 1 | cheap and quick | no guns | 4.4 s behind a sloop |
| Fishing smack | 300 | 35.6 | 4 | 0 | 1 | nets, 2.5 times the gold | slow, no guns | 5.5 s behind a skiff |
| Cog | 400 | 39.6 | 4 | 1 | 2 | trades | slow | loses to an explorer, which keeps 33% of its hull |
| Sloop | 450 | 25.7 | 2 | 0 | 1 | quickest on deep water | two hits sink her | beats a catamaran by 0.7 s on the deep |
| Harpoon longboat | 700 | 28.9 | 3 | 0 | 1 | her own harpoon | three hits, no guns | beats a skiff by 1.2 s |
| Fire ship | 800 | 30.8 | 2 | 0 | 0 | half an enemy's hits in one go | gone after it | 0.7 s behind a skiff |
| Catamaran | 900 | 26.4 | 3 | 0 | 2 | quickest over shallows (21.9), turns quickest | no guns | beats a sloop by 3.8 s in the shallows |
| Tug | 1,100 | 35.3 | 8 | 0 | 1 | tows and mends | slow, no guns | 1.0 s ahead of a submersible; an explorer's one gun sinks her |
| Paddle steamer | 1,400 | 32.9 | 7 | 2 | 2 | no wind needed, steady in rough water | turns slowly | beats an explorer, 14% of her hull left |
| Explorer | 1,600 | 35.2 | 6 | 1 | 2 | sees twice as far, mends at sea | slow, one gun | beats a cog, 33% left |
| Pathfinder | 1,800 | 32.0 | 4 | 2 | 2 | quickest ship with guns | four hits | beats a steamer by 0.9 s, loses to it in a fight |
| Salvage barge | 2,200 | 44.0 | 6 | 0 | 2 | raises sunken ships | the slowest boat | 8.7 s behind a tug |
| Frigate | 2,400 | 36.5 | 10 | 8 | 3 | quick reload, quick for a warship | dear, no trade | beats a galleon, 10% left |
| Submersible | 4,000 | 36.3 | 5 | 0 | 1 | unseen, 6 hits under each keel | no guns when up | 1 s behind a tug |
| Galleon | 5,000 | 46.2 | 10 | 12 | 4 | four slots, trades | slowest of all | loses to a frigate side by side |
| Ironclad | 12,000 | 44.0 | 30 | 16 | 5 | wins every fight | the dearest, turns slowest | beats a frigate, 72% left |

Changed because of it: the catamaran beat the sloop on deep water too (24.8 to 25.7 s), so her speed there is 3.0, not 3.3; and the Heron's third pace is 94% of a sloop's, so that a catamaran can beat her as well.

### The new things
Races are a frigate's (36.5 s with nothing fitted). Fights are her side against a Grey Court frigate of 80 hits (84 s with nothing fitted), worked out the same way. The older things are there to compare.

| Thing | Unlock / each | Best at | Bad at | Against its nearest neighbour |
|---|---|---|---|---|
| Copper (older) | 60 / 35 | always on | small | 33.4 s |
| Topsails (older) | 260 / 130 | always on | turns 10% slower | 32.7 s |
| Rudder (older) | 90 / 50 | every bend | no faster straight | 34.3 s |
| Kite sail | 380 / 180 | the straights | 6 s in 24 | 31.7 s: beats topsails by 1.0 s |
| Drag anchor | 140 / 70 | a hairpin | loses way | 33.2 s: beats the rudder by 1.1 s |
| Oars | 80 / 45 | turns lying still: right about in 5.0 s, not 6.7 | nothing in a race (36.5 s) | loses to the rudder under way |
| Storm keel | 320 / 160 | rough water, whirlpools | nothing in a calm | no race: storms only |
| Diving bell | 280 / 140 | 30 gold and 1.5 a hit from each sunken ship | she must lie still | the net earns anywhere, the bell only over a wreck |
| Heavy shot (older) | 400 / 180 | every hit counts 1.5 | guns only | 56 s |
| Swivels (older) | 500 / 220 | loads in 0.7 of the time | guns only | 59 s |
| Mines | 350 / 160 | 7 hits; needs no guns | only astern, and may be missed | 12 to sink her: the ram needs 14 |
| Iron ram | 200 / 100 | 6 hits; needs no guns | bow on, at speed, under their guns | 14 to sink her |
| Grapnel | 420 / 200 | ends it at 40% of its hits, and pays | only a weak ship; not the giants | 50 s: beats heavy shot by 6 s |
| Smoke | 260 / 130 | 8 s unseen by all | ends when she fires; 32 s to load | the raft lasts longer |
| Decoy raft | 450 / 200 | 18 s, and she may fire | 10 hits sink it | twice smoke's time, dearer |
| Signal rocket | 350 / 150 | calls every ship within 140 columns | nothing if she is alone | no neighbour |
| Figurehead | 900 / 400 | the last hit leaves her half whole | once in 300 s, dear | plating (220 / 110) gives 4 hits every time and costs 10% speed |
| Sail colours, lanterns | 150, 200 / 0 | looks; no slot | do nothing else | |

**Checks.** Typecheck and lint clean; targeted tests pass, `free-graph` and the nine languages with them, not the whole suite. Free digest unchanged. `starts.mjs`: no page errors in all four.
Frames at 2560 x 1440 under sail, median / 95th percentile, ms: `race` 16.6 / 19.2; `shop-new` 16.6 / 18.4. A whole race was sailed by a script in the real page, start to win, no page errors.

**Found on the way, fixed.** The Shop's sail colours did not show on the Boatyard's boats: their sails are cut their own way and took no dye (`parts/actors/ships/sail.part.ts`, with a test).

**Shared files changed.** The Shop: `empire/lights/home/middle.ts`, `empire/lights/sea/gear.ts`, `empire/voyage/sailing.ts` (oars, ram); in `life/lights`: `fighting/duel/duel.rules.ts` (`spareShips`), `sea/hostile/carry.ts`,
`sea/start.ts`, `sea/treasure/worn.ts`, `ships/dress.ts`; `parts/actors/ships/empire/canvas.ts`; `ui/lights/{dock.ts,dock.css,gear-icons.ts}`. The races: `sea/start.ts` (the race mounted, her pace held at the line, the Heron
among the hulls), `sea/touch/{controls,pictures,touch.lines}.ts`, `parts/actors/ships/{sail.part,ships.test}.ts`. `sea/yard.ts` and `jobs/helm.ts` are untouched.

**Not done.** Nobody has played a whole game through these prices. The fights in the table are worked out, not played. The figurehead saving her is tested, not pictured. The Shop's phone buttons were seen, not tapped.
