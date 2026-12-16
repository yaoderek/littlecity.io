# Fighting 15 The Grey Court navy: enemies worth a fleet      (core)
Branch: `studio/fighting/15-navy`   Worktree: `prague/.context/wt-studio-fighting15`   From: lights/main (latest)   Port 5398.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Platform 21 (terrain streaming) and
World 11 (lookout towers, which call the nearest enemy ship: give them a clean way to call your patrols). Never touch
their worktrees.

## Derek, 2026-12-16 (his words)
"The enemy ships aren't actually very formidable right now. The longship is kind of a joke; this is the lowest tier of
enemy in my mind. I envision enemies having craft similar to yours, the big multi-sailed craft … There should be an enemy
fleet that actually requires a lot of effort to defeat, that you have to chisel down over time, and that requires you to
bring your own fleet." "You should always be on edge, fighting and exploring." And the early game's progression
everywhere: Missions, tuckable hints, the hand, unlock moments, gold and blocks.

## The ladder (the director's design; this order builds tier 3, and gives tier 2 its teeth if cheap)
1. Raiders' longships: the weakest (exist).
2. Red Sails pirates: fast two-masted sloops/brigs hunting in pairs (sloops exist: `foes/sloop`).
3. **The Grey Court navy (this order)**: three-masted warships (frigates and a ship of the line), many guns a side in
   broadsides, patrolling the sea lanes and their own waters (the Grey Court region, World 10's fjord island) in fleets:
   a ship of the line with two or three frigate escorts. Damage they take stays between fights (a ship limps home,
   repairs slowly), so a fleet is chiselled down over several sorties.
4. The Iron Fleet's city: later, its own order.

## What the player gets
1. **Grey Court warships drawn like hers** (the Free/Empire ship kit, `src/parts/actors/ships/`, at warship size: three
   masts, square sails that fill (Look 01's billow), gun ports in rows, the Grey Court's grey and white livery), clearly
   bigger and more dangerous than her early ships.
2. **They fight as fleets**: they sail in formation, turn to bring a broadside to bear (the guns' "!" and turning of
   World 08), fire volleys with longer range than hers, and focus her weakest ship; escorts screen the big ship. A lone
   first boat must flee; a fleet of upgraded ships can win, ship by ship, over more than one fight.
3. **Persistent damage**: each enemy ship's hull (and lost masts) is saved; a beaten ship sinks for good; a damaged one
   withdraws to its harbour and mends over minutes of play. Their fleet strength is visible (a small card when one is in
   sight: ships and their hull bars).
4. **Progression**: first sight of a Grey Court patrol brings a Mission ("The Grey Court's patrol: sink its frigates")
   with its hint; **fight missions show at the helm** (today the Missions and the guide are hidden at the helm, so the
   kraken's row is never seen: make the current fight's mission show as a small line at the helm, tuckable, the same
   manner as the Missions card); sinking the first frigate is an unlock moment (e.g. "New: Grey Court gunnery, +1 Guns
   level cap" or the frigate in her yard if her yard is tier 4: your design with Sea 24's tiers); wreckage pays gold and
   Blocks.
5. Lookout towers (World 11, running) can call the nearest patrol: expose a function they can call.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `FIRST-PRINCIPLES.md`; the Results of Fighting 11–14, Sea 24, Look 01,
World 10; `src/life/lights/fighting/foes/` (warship, sloop), `fleet/`, `guns/`, `wonder-guns/`.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes:
`ready=grey-patrol` (her fleet of three upgraded ships meeting a patrol), `ready=grey-patrol-lone` (her first boat alone),
`ready=grey-limping` (a damaged frigate withdrawing). Pictures from the built game at 1440 × 900 in `.context/fighting-15/`,
opened. Memory and sailing frames no worse with a patrol in sight. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result.
