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
