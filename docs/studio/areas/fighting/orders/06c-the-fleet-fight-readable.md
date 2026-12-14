# 06c the fleet fight readable            (core)
Model: Opus   Branch: studio/fighting/06c-the-fleet-fight-readable   From: lights/main at the 06b merge or later
Starts: now. Browser: yes, port 5350 (Home 08b runs beside on 5349). About 110 turns: stop at 140, Result written.

## Why
06b drew fleet command (read its Result and after-merge note). Picking and "Fire at her" read well in `ready=fleet`.
But ships are drawn into one another: the rules' hulls are smaller than the models, so in `fleet` two cogs overlap
while firing, and in `fleet-fort` her three ships heap into one at the mist's edge while the four longships close to
within 1 of each other, under the mist, drawn as faint ghosts. Nobody can tell what is happening.

## What the player gets
A sea fight you can read from above: her ships apart, each on its own ring, the longships apart and solid in clear
water, smoke and fall of shot plain at that zoom, a sinking seen.

## Done when
Seen at 1440 × 900, every picture opened, in `.context/fighting-06c/`. A commit after each line.
1. Look first: `ready=fleet` and `ready=fleet-fort`, at 0, 6, 12 and 20 s. `before-*.png`.
2. **Hulls as drawn.** Each craft's keep-off size in the rules matches its model (cog, galleon, longship, sloop, the
   first boat): measure the models, set the sizes where Sea 13 put them (`hullOf(kind)`), and keep ships of either
   side at least a hull apart while sailing, holding station and firing. A test: no two hulls overlap over 30 s of
   `fleet-fort`. Free must not change; Sea's own scenes (`harbour`, `trader`) still pass and look the same or better.
3. **The fight in clear water.** `fleet-fort`'s longships come out of the mist and fight where the mist is lifted;
   the camera opens framing both sides. Longships solid, never faded, once out of the mist.
4. **Smoke and shot** big enough to read at the fleet zoom (02b's code, scaled by camera height if need be).
5. **Odds and ends from 06b:** the old sea fight deleted (`src/life/lights/battle/fight.ts`, "Click the water to fire
   the guns that bear", the "Send the fleet" pill, scene `seafight`), Free untouched; a click within 24 px of a ship
   picks her; "All ships" by its pill only, the A key left to the camera; a ship with no lit berth laid at a clear
   spot by the rules (`fleet.system.ts`), not at (0,0).
6. After: `fleet-0.png`, `fleet-firing.png`, `fort-6.png`, `fort-12.png`, `fort-20.png`, `fort-won.png`. Targeted
   tests, typecheck, eslint on your files, every-scene for your scenes by seed, the Free line unchanged.

## Yours to touch
`src/life/lights/fighting/`, `src/life/lights/ships/`, the hull sizes in Sea 13's place, `src/life/lights/battle/`
to delete, the scenes `fleet`, `fleet-fort`, `seafight`.

## Not in this order
The yard's price tags over the tray's tabs (a Sea card). New foes or orders.

## Result   (the builder fills this in, then stops)

**Changes.**
- Hulls as drawn. `sailing.ts` keeps `hullOf` as the rig hull (Sea's lanes and berths stand on it) and adds
  `drawnHullOf`, rudder to beak; the drawings are centred on that hull (`hullMiddleOf`). The duel and the fleet's
  fights use the drawn hull; the fleet's rules use it only for a ship under a fire order, and keep `FLEET.room`
  (1.5) round foes always and between her own ships when either is fighting. Fire stations are spread on a ring
  round the foe. The longship is drawn at 0.615 (was 0.72, its posts half a column past its rules' length) and the
  sloop laid on her middle, both measured in `fleet/hulls.test.ts`. Free unchanged; Sea's harbour and trader pass.
- The fight in clear water. fleet-fort explores the water from her pier to a column short of the longships, so
  they lie just in the mist, come out to her and are fought in the clear; their home water now holds every
  longship and every ship of hers (a longship laid outside it never left the shore). The camera sits between,
  a little toward her ships.
- Smoke and shot. `fleet/readable.ts` `ZoomedFx` grows Sea's puffs, splashes and falls about where they start by
  `readScale()` (1 at zoom 3.6 and nearer, at most 2.2); the ball grows with it. Fleet and duel shows use it.
- Odds and ends. A click within 24 px of a ship's drawn hull picks her (and is hers, never an order, when ships are
  picked); "All ships" is its pill only (the A key gone); a ship with no lit berth is moored where the fleet's rules
  moor her (`fleet.system.ts`), not at (0,0), and the show's own workaround for it is gone. The longship's reach is
  8.5 and lay 1.5 (the sizing's three cogs vs five, galleon plus three cogs vs five, still hold with drawn hulls).

**Pictures** (`.context/fighting-06c/`, 1440x900 at 1x, built game on 5350).
- Before: `before-fleet-0/6/12/20.png`, `before-fort-0/6/12/20.png`.
- After: `fleet-0.png` (ready=fleet), `fleet-firing.png` (fleet-fort at 6 s: smoke on the galleon and a longship,
  five balls in the air, all readable), `fort-6.png`, `fort-12.png` (two longships sunk, wreck and splash),
  `fort-20.png` (one left by the galleon), `fort-40.png`, `fort-won.png` (all five sunk at 36 s; the fifth needed one
  click, see below). Played by `won.mjs`; the timed shots by `shoot.mjs`.

**Scenes.** `?empire=new&ready=fleet-fort` (the fight) and `ready=fleet`.

**Tests.** `src/life/lights/fighting` all (46 files with the four every-scene parts below, 180 tests),
`fleet/fort-hulls.test.ts` new (no two hulls of either side overlap over 30 s of fleet-fort under one Fire order
after another), `fleet/hulls.test.ts` new (drawings inside their hulls), `src/empire/voyage` and Sea's solid-check
(fleet orders pass at 167 got there; its floor is 176 counting walled, right at the baseline). every-scene seeds 1,
7, 12, 23 part 1 (fleet, fleet-fort), and seeds 7 and 23 parts 3 and 4 (trader, harbour): pass. tsc clean, eslint
clean on my files.

**Free line.** `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.

**Left, and Asks.**
- Not done: deleting the old sea fight (fight.ts, "Click the water to fire the guns that bear", the "Send the fleet"
  pill, scene `seafight`). main.ts, lights-ready.ts, app/ready/battle.ts and empire/jobs/flagship.ts import or
  route to it, and those are shared files. Ask: a short order with leave to touch them.
- fleet-fort's fifth longship is laid about 28 columns from her ships (`abreast` found no unexplored water nearer on
  that side, seed 1), past DUEL.apart (20), so she holds her water until clicked; the other four come out at once.
  Clicking her ("Fire at her") brings the fight to her and it is won. Worth a look if Derek wants all five to come.
- Sea's solid-check fleet-orders floor sits at its baseline; any wider spacing in the fleet's rules will trip it.
- In the 4 s after a Fire order whose target sinks, her ships hold with no order while longships out of her reach
  wait just beyond it; one more click carries on. As 06b had it, not changed here.

## After the merge (director, 2026-12-14)

Merged into lights/main. The Free line held. Typecheck and eslint clean; fighting, sea and towns tests pass but the berth seeds 27 and 37, which timed out in the batch and pass alone (checked at the merge and before it). Every-scene seeds pass. Seen: `fort-12.png` (the fight in open water, hulls apart, smoke visible), `fleet-0.png`. Left: the old fight's deletion (an order after Fighting 10d, which touches `src/empire/jobs/`), the fifth longship out of notice range in `fleet-fort`, the fleet idle after its target sinks (a card: fire on at the nearest).
