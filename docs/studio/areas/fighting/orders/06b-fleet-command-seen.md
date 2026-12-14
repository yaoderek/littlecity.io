# 06b fleet command, seen            (core)
Model: Opus   Branch: studio/fighting/06b-fleet-command-seen   From: lights/main with 05b and 06a merged
Starts: when 05b and 06a have merged. Browser: yes (one of the studio's two).

## What the player gets
From the view above her town and sea she clicks a ship and a ring lights under it; she clicks the water and
a small flag stands there and the ship sails to it; she clicks a longship and all her picked ships turn
their sides and fire until it goes down. No panel, no list of ships.

## Done when
- **`fleet.show.ts`** draws and listens, from 06a's rules only:
  - A click on a ship of hers picks her: a soft ring on the water under her. A click on another adds her.
    The flag pill at the home pier, "All ships" (the shared pill; also the A key), picks all afloat. Esc, or
    a click on her own town's ground, drops them.
  - With ships picked, the pointer over water shows a small flag and "Sail here"; over a foe, the ring of
    02b on it and "Fire at her"; over a foe's shore with a squad aboard any picked ship, a landing mark
    and "Land here". A click gives the order; a planted flag stands at the point until they arrive.
  - A click with nothing picked does what it did before: building, tools and Sea's acts are untouched.
    A click within 24 px of a ship never builds.
  - Every ship firing by herself is seen to (02b's smoke, ball and fall of shot, the same code); a
    crippled ship is 05b's, oars out, going home.
- **One helm may still be taken** while the others keep their orders; taking it does not drop the rest.
- **The old sea fight is deleted**: `src/life/lights/battle/fight.ts`, "Click the water to fire the guns
  that bear", the "Send the fleet" pill, and scene `seafight`. `landing.ts` and scene `landing` stay until
  09b. Nothing in Free build changes.
- **`longship.show.ts`**: the armed longship (the raiders' hull, a gun at her bow, its crew), her hits shown.
- **Scene `fleet`** as 06a made it. **Pictures** (1440 × 900, 1x) in `.context/06b/`: (1) the pier, three
  cogs apart, no pill over a ship; (2) two cogs picked, rings under them; (3) the flag planted, the two
  under way and the third still moored; (4) "Fire at her" on the hulk; (5) all three firing at it; (6) "Land
  here" and the squad on the beach; (7) scene `fleet-fort` mid-fight from above: who is who is plain.
  Play `fleet-fort` twice with orders only and say how each went and how long. Look at each picture first.
- `holdRaids('fight', …)` from the first shot of a fleet's fight to its end.
- Targeted tests pass (`src/life/lights/fighting`, `src/life/lights/ships`, `src/app` scenes), typecheck
  and eslint clean on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/fleet/fleet.show.ts`, `foes/longship/longship.show.ts`. Deleted:
`src/life/lights/battle/fight.ts` with its test, its part of `battle.system.ts`, `show.ts` and `start.ts`,
and the old `fleet` and `seafight` scenes in `src/app/lights-ready.ts` (lines only).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 05b's and 06a's Results.

## Not in this order
Squads ashore (09). Formations, stances, groups with numbers, a list of ships: none, ever.

## Result   (the builder fills this in, then stops)

## Director, before the start (2026-12-14)
Since this was written: her ships lie at berths from `berths()` and cast off in turn by lanes (Sea 06b, `laneClear`);
hulls are solid (`voyage.hulls()`, Sea 14) and every craft keeps off piers and hulls (Sea 18, 19); "Sail there" steers
round a hull (Sea 16d) and comes alongside any pier from its open side (Sea 21). Use those, never a straight line. The
first boat's helm is taken with E and aimed by the cursor with a click-aimed crosshair (Fighting 10a to 10c); a lost
fight is mended at her pier (05g). The trader's cog (Neighbours 04) and the yard's price tags (Sea 16j) are at the
pier: a click on the trader is still the trader's, and a picked ring never sits under a tag. Browser: yes, port 5350;
Home 08 runs beside on 5349. About 130 turns: stop at 150, Result written.
