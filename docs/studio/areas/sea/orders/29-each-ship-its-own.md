# Sea 29 Each ship its own: hover stats, a ship card, an equipment shop      (core)
Branch: `studio/sea/29-ship-card`   Worktree: `prague/.context/wt-studio-sea29`   From: lights/main (latest)   Port 5401.

## Derek (2026-12-16, his words)
"The shipyard is doing too much. Shipyards should be only for building boats; upgrading boats should be done from
clicking on a boat … it would pull up its attributes and then you can upgrade all of them; or right-clicking a boat or
hovering a boat would bring up its attributes. Individual boat management should be its own thing, separate from the
shipyard." "Upgrades should be very obvious, clear and satisfying, really intuitive." And the shop: "you shouldn't just
start with fishing nets, you should have to buy them … buy a stronger light that lets you see further, cannons with
longer range, more damage or special effects … for a lot of gold, unlock more weapons on one ship, e.g. a mortar that
fires a [smaller] nuke with a long recharge … as you get more gold you unlock new upgrades, and once unlocked you can buy
more of them and put them on your boats." "Your fleets are probably going to get sunk … you need to keep buying new boats."

## What the player gets (the director's design within his words)
1. **Left-click a ship = take her helm** (Sea 27; keep). **Hover a ship** (builder's view, Sea 27's glow): a small stats
   card beside her: name, kind, hull bar, speed, guns, lamp reach, fitted equipment icons. **Right-click a ship** (or the
   stats card's button): **the ship's card**, her own management, replacing the dock card (Slice 05: fold its Upgrades and
   Fleet tabs in; the dock no longer opens a card):
   - her stats as plain bars; Hull / Guns / Sails upgrades as now (gold + Blocks, the 05b moment);
   - **equipment slots** (by kind: a skiff 1, cog 2, frigate 3, galleon 4): fit or remove items she owns.
2. **The equipment shop**: a Shop tab on the ship's card (or a chandler's building on her quay, your call: one place), each
   item **unlocked once** (a gold price, an unlock moment) then **bought per piece** and fitted per ship:
   - Fishing net (fishing at spots: Life 01's `hasNet`), cheap, early;
   - Bright lamp (lamp reach +50%: she sees further through the mist);
   - Long guns (+range), Heavy shot (+damage), Chain shot (tears sails: slows a target), Fire shot (burns over time):
     a steampunk-tinged fusion is fine;
   - **The mortar**: a long-recharge (60–90 s) arcing shot that lands a smaller version of the Free game's nuke (a blast
     clearly weaker than the nuke: a ring of the world's blocks broken, ships in it badly hurt), its own big reticle;
     unlock price high, one per ship, a frigate or bigger.
   Each fitted item shows on the ship (a net on the rail, a lamp, longer barrels, a mortar on the deck).
3. **The shipyard only builds** (Sea 28 owns its card: its "Your fleet" link opens the fleet list of ship cards).
4. Missions: "Buy a fishing net" after the first fishing spot is seen; "Unlock the mortar" once gold allows.

## Scenes
`ready=ship-card`, `ready=ship-shop`, `ready=mortar` (a frigate with the mortar before an enemy fort). Frame sequences of an
item fitted and of the mortar's shot.

## Every order of this batch
Model: Opus 5.5. No hard turn cap; the highest quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900 (the Mac is shared by up to six agents: keep browser runs short). Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Every player line through `t()` / `*.lines.ts` in nine languages, same change. The early
game's progression carries through (a Mission and its tuckable hint, the tutorial hand on what to click, an unlock moment,
gold and Blocks). Empire old saves need not be kept (must open without throwing). Memory at ×2 and frames no worse
(`tools/page-memory.mjs`, `tools/empire-speed.mjs`): everything far away sleeps and streams. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes; pictures and short frame sequences from the built
game in `.context/<order>/`, opened before saying a thing is in. Other agents work beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; keep edits to shared files small and say them in the Result.
Write the Result at the end of the order: what changed, tuning as played, scenes, pictures, what is not done, tests, Asks.
