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
