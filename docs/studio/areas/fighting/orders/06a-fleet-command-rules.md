# 06a fleet command, by the rules            (core)
Model: Opus   Branch: studio/fighting/06a-fleet-command-rules   From: lights/main with 05a merged
Starts: when 05a has merged. May run beside 04a, 04b, 05b. Browser: no. Its seen half is 06b.

## What the player gets
She picks ships and clicks: on water and they sail there, on a foe and they all close and fire at it until
it is beaten, on a foe's shore and the squads aboard land. Ships she gives no order fire at what comes in
reach. That is all of it.

## Done when
- **`fleet.rules.ts`** (`defineRules`, pure, numbers at its top as `FLEET`) in a new folder
  `src/life/lights/fighting/fleet/`, which makes true:
  - **Picked.** `pick(ship)`, `add(ship)`, `all()`, `drop()`; what is picked is kept in the bag. The first
    boat and every shipyard ship afloat and not crippled can be picked; a ship whose helm she holds too.
  - **Three orders**, given to what is picked: `sailTo(x, z)`; `fireAt(foe)`; `landAt(x, z)` (a point on a
    shore within 3 columns of water). An order stands until it is done or another is given.
  - **Sailing.** Each ship makes for her point at her kind's speed over water only, round land (take the
    way-finding from `src/life/lights/battle/passage.ts`); ships of one order stop 2 columns apart, never
    hull in hull. A ship in her hand is hers to steer: orders skip her.
  - **Firing.** A ship under `fireAt` closes to 2 columns inside her gun's reach and turns a side to the
    foe. Every ship not in her hand fires by herself by 02a's `own` (one ball in two) each reload: at her
    order's foe if it is in reach, else at the nearest foe in reach. A ship with no gun keeps out of the
    nearest foe's reach.
  - **Foes** fire back by 05a's rule at the nearest of her ships in reach, and those that hunt hunt the
    nearest. Many against many is nothing new: it is these rules for every pair.
  - **Beaten.** A ship of hers at her last hit is crippled (05a): she leaves the order and makes for the
    home pier by herself. With every ship crippled the foes hold their water; nothing follows her home.
  - **Landing.** A ship under `landAt` runs in, and each squad aboard is set down on that shore, 4 s a
    squad; `landed` tells the squads' rules (09a). An empty ship then stands 4 columns off.
  - The old "Send the fleet" (`sendFleet`, `expedition`) still answers for old saves and starts nothing.
- **One foe to try it on**, a new folder `src/life/lights/fighting/foes/longship/` (rules, lines, test;
  no drawing): an armed longship, 3 hits, one gun, reach 8, `hunt`, does not board, sinks when beaten.
  `placeLongships(id, n, home, radius)` and `beaten(id)`: Lighthouse 6 asks it of five, Lighthouse 8 of
  fourteen with two sloops.
- **Sized by test.** 300 seeds each, nobody at a helm: three cogs under one `fireAt` after another beat
  three longships and lose at most one cog in four fights of five; three cogs lose to five longships in
  four of five; a galleon and three cogs beat five in four of five. Change only the longship's reload
  (start at 5.0 s) to get there, and say the number. So the Red Fort wants a galleon or her own hand: with
  a route that is the shipyard's galleon, about a quarter of an hour of gold.
- **Scenes.** `fleet`: three cogs moored 3 columns apart at the home pier, each with a gun, one with a
  squad aboard; a hulk 15 columns out; two longships holding 30 columns out. `fleet-fort`: a galleon and
  three cogs 25 columns from five longships.
- **Lines** in nine languages: "All ships", "Sail here", "Fire at her", "Land here", "{n} ships".
- **Tests**: each order; orders never take a ship over land (a map with an islet); two ships never share a
  column; a ship in her hand is skipped; crippled ships go home; landing sets down each squad once; the bag
  survives a save mid-order and a broken bag.
- Targeted tests pass (`src/life/lights/fighting`, `src/empire/lights/fighting`), typecheck and eslint
  clean on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/fleet/**` (no `.show.ts`), `src/life/lights/fighting/foes/longship/**` (no
`.show.ts`). `src/empire/lights/fighting/foes.ts`. `src/empire/lights/fighting/rules.ts` for the old
`sendFleet` only.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 02a's and 05a's
Results. `src/life/lights/battle/passage.ts`.

## Not in this order
Anything drawn or clicked (06b). What squads do ashore (09a). The Red Fort and the Anchorage themselves
(Lighthouses). The Great Lighthouse.

## Result   (the builder fills this in, then stops)
Say first: the orders' exact names and shapes, `landed`, and the lines Lighthouses 6 and 8 write.

**The orders** (`contentOf(e, fleet)`, `src/life/lights/fighting/fleet/fleet.rules.ts`; a ship is `'first'` or a
shipyard ship's id): `sailTo(x, z): number`, `fireAt(foe: string): number`, `landAt(x, z): number`, each given to
the picked but the one in her hand and answering how many were ordered (0: none, the point is land, no such foe, or
not a shore within 3 columns of water). `canLand(x, z): boolean` says a shore may be clicked. `order(ship)` reads a
ship's standing order: `{ kind: 'sail', x, z } | { kind: 'fire', foe } | { kind: 'land', x, z, wx, wz, since } |
{ kind: 'home' } | null`. Picking: `pick(ship)`, `add(ship)`, `all(): number`, `drop()`, `pickable(ship)`, `picked`.

**`landed(ctx, fn)`** (exported beside the rules): `fn({ squad, ship, x, z, at })` once for each squad set down; the
squad is `state: 'ashore'`, `ship: null`, and `fleet.ashore[id] = { x, z, at }`.

**Lighthouses write:** Lighthouse 6 (Red Fort): `placeLongships(ctx, 'red-fort', 5, { x, z }, radius)` and asks
`beaten(ctx, 'red-fort')` in its claim's `ready()`. Lighthouse 8 (Anchorage): `placeLongships(ctx, 'anchorage', 14,
{ x, z }, radius)`, `placeSloop(ctx, 'anchorage-1', …)`, `placeSloop(ctx, 'anchorage-2', …)`, and is beaten when
`beaten(ctx, 'anchorage')` and both sloops' `beaten`. Both from `src/life/lights/fighting/foes/longship/longship.rules.ts`
and `…/sloop/sloop.rules.ts`; foe ids are `longship-<band>-<i>`.

**What 06b draws and clicks.** `fleet.ships()`: each of her ships `{ ship, key, kind, x, z, heading, out, order,
picked, helm, crippled, guns, squads }` (moored ones too). `fleet.balls` (`{ ship, foe, fromX, fromZ, x, z, fired,
lands }`), `fleet.falls` (`{ ship, foe, x, z, at, hit }`, 8 s), `fleet.told` (`{ what: 'landed' | 'home' | 'done',
at, ship, squad? }`, 8 s). The shell must call `fleet.moor(berth.x, berth.z)` once the berth is known (the first
boat's berth, `berthOf`): without it moored ships have no place (x, z NaN) and orders from harbour do nothing. A
prepared scene lays a ship out with `fleet.lay(ship, x, z, heading)`. Foes: the duel's `ring(id)`, `balls`, `falls`
as before; each longship band in `contentOf(e, longship).bands`. Lines: `fleet.all` "All ships", `fleet.sail` "Sail
here", `fleet.fire` "Fire at her", `fleet.land` "Land here", `fleet.ships` "{n} ships" (plural), `longship.name`.

**Who a foe sees** (`src/empire/lights/fighting/foes.ts`): `claimShips(ctx, name, list)` adds ships for foes to see;
`shipsSeen(ctx)` is the helm ship (told within 0.5 s, `atHelmOf`) first, then each claimed ship once by `craftKey`.
The duel fights the nearest whole seen ship. The fleet claims every ship given an order, and a moored one only if a
foe's home water holds her mooring, so 05a's "a ship in harbour nobody sails is left alone" still holds.

**Numbers.** `FLEET` at the head of fleet.rules.ts (apart 2, hull 1.5, moor 3, inside 2, keepOut 2, shore 3,
setDown 4, standOff 4). Her gun is copied as `FLEET_GUN` (a rules file may not import 02a's life file); a test holds
it equal to `GUN` and `own`. Sizing (fleet.sizing.test.ts, 300 seeds, step 0.2 s, 240 s at most, each test about
15 s): the longship's reload ended at **6.0 s** (from 5.0). At 6.0: three cogs beat three losing at most one in 266
of 300 (won in 282), three cogs lose to five in 298, a galleon and three cogs beat five in 300. At 5.0: 232 of 300
cheap wins (fails), 299 losses to five, 300 galleon wins. At 5.5: 239 cheap wins (fails). Fights last 22 to 29 s.

**Scenes:** `?empire=new&ready=fleet-command` (the order's `fleet`: the old Battle scene still holds that id in
src/app/ready/battle.ts) and `?empire=new&ready=fleet-fort`. Both start from the old `fleet` scene; the squad aboard
and the galleon are WRITTEN.

**Not done.** The old `sendFleet` still starts an expedition: making it start nothing breaks the old `seafight`,
`landing` and `relight` scenes and their tests (src/app/ready/battle.ts, battle.test.ts), expedition.test.ts,
war.test.ts and the sim's chapter 6 (src/empire/lights/sim.ts line 705), none of them this order's to touch.

**Asks.** Shell (06b): call `fleet.moor` with the berth; mend a crippled fleet ship at the pier with the duel's
`mendHull(craft)`. Battle/Director: retire the old `fleet` scene (and seafight, landing, relight) so `sendFleet` may
start nothing and `fleet-command` may take the name `fleet`. README contracts: add `claimShips`, `shipsSeen`,
`atHelmOf`, `landed`, `placeLongships`.

## Director's notes (2026-12-13, after 05a and 04a2 merged)
- 05a's foe fires and moves **only while she is at a helm**: it reads where she is from what the gun's act
  reports, stale after 0.5 s. This order's fights happen with nobody at a helm, so the first thing to settle
  is who a foe sees: every ship of hers afloat, wherever she is, by one function the duel and the fleet
  both ask. Keep 05a's own tests green as they are (a foe still does nothing to a ship in harbour with no
  order while she is ashore in her town: a fleet ship is seen once it has been given an order or a foe's
  home holds it).
- 05a's armed foe is `armed: { reach, lay, wait, reload }`, `boards`, `moves`, `home`, `speed`, and the
  fourth argument to `claimFoes` (`{ moved, whole, prizes, taken }`): the longship is one of these, placed
  the way `placeSloop` is (`src/life/lights/fighting/foes/sloop/sloop.rules.ts`). Copy its shape.
- Crippled is 05a's (`craftPace`, "No gun", `mendHull`): use them, do not write a second crippling.
- Keep out of `src/life/lights/sea/**`, `src/life/lights/lighthouses/**`, `src/ui/lights/**`, `src/app/**`.
  Add `'fleet'` scenes by file name only. Run `src/empire/lights/sim.test.ts` once at the end.
- Worktree `wt-studio-fleet`. If at turn 110 the sizing by test is not reached, stop there and say the
  numbers at each size; do not widen the tests to fit.

## Director's notes (2026-12-13, after the merge)
- Merged as it stands. The longship's reload at 6.0 s is taken: three cogs beat three longships nine times in
  ten, lose to five, and a galleon with three cogs beats five every time. That is the reason to build the
  galleon before the fort, which is what Lighthouse 6 wants.
- A foe fights the nearest ship it sees (the change in `duel.rules.ts`) is what was asked.
- **Two fleets in one game is not kept, but the old one is not pulled out yet.** The old "Send the fleet"
  expedition is what ends the Red Sails' war in chapter 6 today (the sim's chapter 6 sails it). It is retired
  whole, with its seafight, landing and relight scenes, when the new war can end that chapter: after 06b,
  09a and Lighthouse 6 (the fort). Until then 06b hides the old "Send the fleet" wherever the new command
  shows, and its scene keeps the id `fleet-command`. A save mid-expedition must always load.
- 06b: call `fleet.moor(x, z)` with the first boat's berth (after Sea 03d, which moves it), and mend a
  crippled fleet ship at the pier with `mendHull`.
- The README's contracts get `claimShips`, `shipsSeen`, `atHelmOf`, `landed`, `placeLongships` in order 02c.
