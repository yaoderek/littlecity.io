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

## Result (2026-12-16, branch `studio/sea/29-ship-card`, lights/main merged in at `c2f3cf43` with Life 01)

**Done.** Each ship has her own card; the dock opens nothing any more; a Shop of equipment (unlock once, buy a piece,
fit it per ship) with seven items, all of them working in the fight, the lamp or the fishing, and seen on the ship.
Seen in the built game (`vite build`, preview on 5401, `tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7). Free digest
`78d81893…` before and after; `tools/free-graph.test.ts` passes.

**1. Hover, click, right-click** (`src/ui/lights/dock.ts`, the card's file, rewritten as the ship's card)
- Hover a ship of hers in the builder's view (Sea 27's glow): a small card stands beside her: name and kind, Hull
  (hits left / of), Speed, Guns, Lamp as plain bars, her slots with what is fitted, and two lines "Click: take the helm"
  / "Right-click: her card", and a "Her card" link (the card stays a moment as the pointer leaves her, and while it is
  on the card). Left click still takes her helm.
- Right-click her: her card. It goes through the interface's right click (`src/ui/lights/index.ts` `fell`: a ship
  glowing under the pointer is asked first, so nothing is felled or erased). `pier-helm.ts` now says who glows
  (`hoveredShip(stage)`).
- The dock taps are gone (`src/life/lights/ships/dock.ts`, `ships/start.ts`). The shipyard's "Your fleet" link
  (`openFleet`) still opens the Fleet tab.

**2. The ship's card**: three tabs, the shipyard card's frame, fonts and 264 px width.
- **Ship**: her hull drawn, name, kind; Hull / Guns / Sails with pips and the gold + Blocks button as before (05b's
  moment unchanged), and under each her number as a bar with the next level's stretch pale on it ("6 hits → 8",
  "2 a side → 3", "100% → 112%"); Lamp as a bar ("+50%" with the bright lamp); **Equipment · n of m**: a row a slot,
  each with its picture, name and "Take off", empty ones dashed; "In store" chips with "Fit"; with nothing in store and
  a slot free, "Buy in the Shop".
- **Shop**: "Unlock an item once, then buy one for each ship." and "Bought here, it goes straight onto the Gull." A row an
  item: its picture (grey with a padlock until unlocked), name, one button ("Unlock ● 150" / "Buy ● 80"), what it does,
  "Frigate or galleon only" for the mortar, "n in store". Unlocking: the row glows warm, the picture pops in colour,
  "New in the Shop / Bright lamp" floats over her mast. Buying from her card fits it to her at once when it fits (else
  "Kept in store"). Short of gold: the price and the gold count shake.
- **Fleet**: as before; "Upgrade" is now "Her card".
- Fitting a piece is a moment on the ship (`src/life/lights/ships/dress.ts`): the 05b knocks of sawdust where it goes,
  then it pops in with the overshoot, sparkles, her hull kicked; "Fitted to the Gull / Long guns" over her mast.

**3. The items** (`src/empire/lights/sea/gear.ts`, pure; rules `src/life/lights/sea/shop/shop.rules.ts`, bag
`state.content.shop`; slots: first boat 1, skiff 1, cog 2, pathfinder 2, frigate 3, galleon 4; one of each a ship)

| Item | Unlock | A piece | Does | On the ship |
|---|---|---|---|---|
| Fishing net | 40 | 25 | Life 01's fishing works (`answerHasNet`) | a net over both rails, cork floats |
| Bright lamp | 150 | 80 | lamp reach and sight through the mist ×1.5 | a lantern on her mast |
| Long guns | 300 | 150 | +4 columns reach, her hand's and her fleet's guns | a long chaser over her stem |
| Heavy shot | 400 | 180 | each hit counts 1.5 (parts add up) | a rack of great balls |
| Chain shot | 450 | 200 | a hit: the foe sails at 50% for 8 s | a pair of balls on a bar |
| Fire shot | 600 | 250 | a hit: the foe burns, a hit more every 3 s for 9 s | balls glowing in a brazier |
| Mortar | 2,500 | 1,000 | see below; frigate or galleon | squat mortar on its round bed |

Gold only (the upgrades stay gold + Blocks). Chain and fire are kept in `foes.ts` (`slowFoe`/`paceOf`,
`burnFoe`/`burnFoes`); the duel's steer and the foes' helmsman (grey navy, red pair) read the slowed pace; the gun's
rules burn. Burning foes show flames and smoke, torn ones shed canvas scraps (`shop/shot.show.ts`). Sunk, what was
fitted goes with her (beside `dropUpgrades`).

**4. The mortar** (`src/life/lights/sea/mortar/`): at the helm of a frigate or galleon with one fitted, a big red circle
(the blast's own size, 4.5 columns) lies where the view's middle meets what stands there (a tower on its stack too);
its ring fills clockwise over the 75 s reload; loaded, rays in at a lit centre, the shell's arc pencilled, "Mortar ·
right-click" under it. Right-click or R fires (R reaches it through a new `keyFirst` hook on the job's frame). The shell
lobs high (2.2 s + 0.04 s a column, reach 6–30), then a small nuke drawn from the Free nuke's own meshes (flash, ring,
fireball, cap of fire, smoke; on water a big splash), the Free blast at power 3.5 on what stood there (nuke 7, ball 1.5),
every hull in the circle loses a quarter of its hits (at least 5), her own ships in it 3. A gun ashore is hurt only by a
shell come down on its land, not one into the sea below. Seen taking the Needle's lookout tower in one shell
("Tower taken"). The keys line adds "Right-click or R: the mortar".

**5. Missions** (`shop/shop.show.ts`): "Buy a fishing net" (hint "Right-click your ship, then Shop") once Life 01's first
fishing spot is seen and no ship has a net; "Unlock the mortar" once she has a frigate or galleon and 2,500 gold.

**One way to fish (director's note).** The old near-home shoal act (E to cast, `sea/acts/net.*`) is **retired**: fishing
is Life 01's alone, at its spots, with a net from the Shop. The shoal finds stay as scenery. Life 01's no-net line now
says "You need a fishing net: right-click your ship, then Shop" (nine languages), and its `fishing-spot` scene fits a net.

**Scenes** (tested as the shell opens them, `shop/scenes.test.ts`): `ready=ship-card` (by day, the Gull's card on Ship:
hull and guns level 1, net and lamp fitted, long guns in store), `ready=ship-shop` (the Shop on the Gull, the net
unlocked), `ready=mortar` (her galleon 15 columns off the Needle, mortar loaded), `ready=fire-shot` (the hulk struck
and burning).

**Pictures** (in this worktree's `.context/sea-29/`, script `shoot.mjs`): `ship-card.png`, `hover.png`,
`hover-crop.png`, `right-click.png`, `took-off.png`, `fitted.png`, `fit-long/` + `fit-long-sheet.png` (a piece fitted,
frame by frame), `close-gull.png`, `close-gull-turned.png`, `close-pair.png` (net, long chaser, guns close),
`shop.png`, `unlock-lamp/` + `unlock-lamp-sheet.png`, `buy-lamp/` + `buy-lamp-sheet.png` (bought and fitted: the lantern
arrives on her mast), `shop-unlocked.png`, `shop-then-ship.png`, `mortar-aim.png`, `mortar-aim-tower.png`,
`mortar-shot/` + `mortar-tower-sheet.png` (the shell onto the tower), `mortar-mid.png` (a shell into the sea:
fireball and cap), `fire-shot/` + `fire-shot-sheet.png`. Judged: the card is tall (about 470 px on Ship with two
slots) but reads cleanly; the hover card is clear; the net and lamp read at the usual zoom, the shot racks and mortar
are small on a cog; the small nuke reads as one, smaller than the Free nuke.

**Not done / judgement calls**
- Her fleet never fires a mortar by itself (only her hand at the helm). Fleet ships do use long guns, heavy, chain, fire.
- Chain shot slows ships moved by the duel or the foes' helmsman; the kraken, longships and wonders' guns are unslowed.
- No hover card or right-click on a phone (no hover there); the mortar is not drawn on touch.
- The dinghy counts as the first boat for `hasNet`.
- Old `acts.net` / `acts.net-done` lines are left in `acts.lines.ts`, unused; an old save's `content.net` bag is left.
- No sound.

**Tests run** (targeted, `tools/turn.sh heavy`): `sea/shop/` (shop, effects, Missions, scenes: 18), `sea/mortar/`,
`sea/acts/` (incl. `acts.test.ts` updated: no net act), `sea/fishing/`, `fighting/guns/`, `fighting/fleet` (fleet,
fleet-hits), `fighting/duel`, grey-navy, red-pair, `ships/dock.test.ts`, `ships/dress.test.ts`, `pier-helm.test.ts`,
`ui/lights/shipyard.test.ts`, `src/empire/jobs`, `src/i18n`, `src/app/ready/scene.test.ts`, `tools/free-graph.test.ts`.
Typecheck clean; eslint clean on every changed file. Failing, not mine: `fleet.scene.test.ts` `fleet-fort` (fails on the
base, Fighting 16 Ask 3) and the kraken scenes test timing out at 60 s with the Mac at load 18–24. No world-making file
touched; nothing new runs on an edit.

**Files outside Sea's folders** (kept small): `src/empire/lights/fighting/foes.ts` (slow and burn registries),
`fighting/duel/duel.rules.ts` (slowed pace; `dropGear`), `fighting/foes/helmsman.ts` + grey-navy / red-pair (foe ids for
the slow), `fighting/fleet/fleet.rules.ts` (equipment on fleet ships), `fighting/fleet/pier-helm.ts` (`hoveredShip`),
`src/empire/lights/fighting/rules.ts` (`dropGear`), `src/empire/jobs/frame.ts` (`keyFirst`), `src/ui/lights/index.ts`
(right click), `src/app/main.ts` (two lines: `hovered` source, helm flag to the card's frame), Life 01's
`fishing.lines.ts` (no-net line), `fishing.show.ts` (comment), `fishing-spot.scene.ts` (a net fitted).

**Asks**
1. Director, for Derek: prices and effects as in the table, the mortar at 2,500 + 1,000 with a 75 s reload; one shell
   takes a lookout tower. Too strong or right?
2. Fighting: a fleet ship with a mortar could lob it at her target by itself; the kraken and longships could read
   `paceOf` for chain shot.
3. Interface: the card on Ship is long with three or four slots (a galleon); a second column or tucking the bars could
   come later if Derek finds it tall.
