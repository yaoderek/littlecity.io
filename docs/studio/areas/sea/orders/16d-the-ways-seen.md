# 16d the ways seen, and seed 12's Home            (fix card, by eye)
Model: Opus   Branch: studio/sea/16d-the-ways-seen   From: lights/main at 9540cf1c or later
Starts: now. Browser: yes (one of two; Fighting 03b runs beside on 5338). About 80 turns: stop at 100.

## Why
19c merged two things nobody has seen in the game: the ship's card saying her way is walled off, and an idle
ship saved lying in a quay moved clear when the save opens. Sea 21 left seed 12 short: Home has no pier head
near her berth, so the take-on does not move her and the cog's plank lands on sand, and "Sail there" does not
reach Home or Saltash. On the map, Haverstock (seed 7) sits in a dark plum ring: the explored sea's dark water
drawn on the map.

## What the player gets
A ship that cannot get through says so on her card; a ship that was in a quay is in open water when she comes
back; on seed 12 the take-on and "Sail there" work as they do on seed 7; the map's sea round a town is the
map's own sea colour.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16d/`. A commit after each line.
1. **Look first** (ten turns at most): `ready=route` on seed 7; `ready=join` on seed 12, take-on and "Sail there"
   to Home and to Saltash; the map (M) in `ready=red-sails-heard` on seed 7. `before-*.png`, a line each.
2. **The walled line seen.** A scene `ready=walled` (in `src/app/ready/ships.ts`, beside `route`) where one ship's
   lane is closed by the player's own piers; her card open on it. `walled.png`. If the line is wrong or hidden,
   fix it in `src/ui/lights/shipyard.ts` or `ships/way.lines.ts`.
3. **The quay seen.** A scene `ready=quay`: an idle ship saved inside a quay, opened; she is drawn in open water
   from the first frame (or glides there in under 2 s), never through the pier. `quay.png` at 0.5 s and 3 s.
4. **Seed 12's Home.** The take-on finds a pier head she can lie alongside at Home (the pier search of 19f to 19i;
   build one in the scene if the world has none in reach, the way 16b does), the plank on her deck, not on sand;
   "Sail there" reaches Home and Saltash. `take-on-12.png`, `sail-home-12.png`, `sail-saltash-12.png`.
5. **The map's sea.** No dark plum ring round a town on the map; the explored sea on the map in the map's colours,
   the helm's dark water untouched. `map-7.png`.
6. Targeted tests (`src/life/lights/ships`, `src/life/lights/sea` with `solid-check.test.ts` whole, `src/empire/voyage`,
   `src/app/ready/ships.test.ts`, `src/render/mapmarks.test.ts`), typecheck, eslint on your files, the Free build
   line unchanged. Old saves load; worlds already made stay the same (never re-take the world fingerprint tests).

## Yours to touch
`src/app/ready/ships.ts` and its test, `src/ui/lights/shipyard.ts`, `src/life/lights/ships/**`,
`src/life/lights/sea/**` (the pier search and the take-on), the map's drawing of explored sea
(`src/render/mapmarks.ts` and what draws the map's water, Empire only). `src/empire/voyage/**` only for a fix the
pictures prove, named in the Result.

## Read
`docs/studio/HOW-TO-WORK.md`. `19c-every-lane-gets-there.md` (the second builder's Result), `21-alongside-any-pier.md`
(the Result and the after-merge note), `19i-the-pier-search-in-slices.md` (Result).

## Not in this order
The seed 7 give behind rock pillars, the salvage boat's oars (later cards). Fleet orders.

## Result   (the builder fills this in, then stops)
