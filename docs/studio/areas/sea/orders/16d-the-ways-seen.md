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

**Done.**
- Look first: `before-route.png` (seed 7, route scene as it was), `before-sail-home-12.png` ("Sail there" Home on seed 12
  held for ever nose to `foe:hulk-1` at 104.5,113.7), `before-sail-saltash-12.png`.
- Walled (`ready=walled`, `src/app/ready/walled.scene.ts`, helpers `plying` / `wallRoute` in `src/app/ready/ships.ts`):
  the route scene, then a ring of Docks five columns round the plying cog's far town's berth, one side column left open
  (the trader's way still finds it, no hull fits it). Her card opens on her and reads "Something you built blocks her
  way. She waits at her berth." The line was right and shown; no change to `shipyard.ts` or `way.lines.ts` needed.
  `walled.png`.
- Quay (`ready=quay`, `src/app/ready/quay.scene.ts`, helper `quayPlace`): the route scene, then Docks laid over the place
  the idle cog lies at the quay. In the built game her masthead stood at 56.25,97.5 from the first sample to 3 s (never
  moved), clear of the new Dock at 57,97: drawn in open water from the first frame. `quay-0.5s.png`, `quay-3s.png`.
- Seed 12 "Sail there": fixed in `src/empire/voyage/voyage.ts` (`roundHulls`, `COURSE_HULL_PAD`): the course step
  steers round the other hulls near her, not only land (her way is laid round land only, and the hulk lay on it).
  Home reached in 67 s (`sail-home-12.png`), Saltash in 53 s with "Ask Saltash to join" offered (`sail-saltash-12.png`).
- Seed 12 take-on (`ready=take-on`, `src/life/lights/sea/take-on.scene.ts`): from the trader scene, the first town
  hailed and asking for apples, Home's orchard holding three loads, her pier built by `herPier` when no Dock stands
  within 8 columns of Home's berth (seed 12: none; built at 70,64–66), the boat five columns off its head. The voyage
  berth follows the pier (69.2,65.5, heading 180) and the pier wears "Take on 10 apples". `take-on-12.png`.

**Not done.**
- The take-on on seed 12 does not finish alongside: on E, `comeAlongside` (cells 70,64–66) answers true, then
  `alongside` fires with ok false at 67.4,63.5; her people carry the crates to the pier head and the crate hangs at her
  yard, four columns off (`take-on-12-e.png`). The guide's run lies in a narrow creek; her berth between the pier and
  the creek's west bank looks too tight to come into. Next: either `herRuns` should skip a run whose berth she cannot
  come alongside, or the come-alongside path needs a look in that creek. Not in the voyage code without a picture
  proving the fix.
- The map (item 5): not looked at, no `before-map` or `map-7.png`, `src/render/mapmarks.ts` untouched.
- No unit test for `ready=take-on` (seen in the browser only).

**Pictures** (`.context/sea-16d/`): before-route, before-sail-home-12, before-sail-saltash-12, walled, quay-0.5s,
quay-3s, take-on-12, take-on-12-e, sail-home-12, sail-saltash-12. Scripts there: `look.mjs` (modes route, map, join,
take-on, walled, quay).

**Tests run.** `src/life/lights/ships`, `src/life/lights/sea` (with `solid-check.test.ts`), `src/empire/voyage` (new:
"Sail there" steers round a hulk across her way, seeds 3 and 7; fails without the fix), `src/app/ready/ships.test.ts`
(new: walled, quay): 38 files, 339 tests passed. Typecheck clean, eslint clean on the changed files, Free build line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged. `src/render/mapmarks.test.ts` not run (untouched).

**Traps.** `st.e.boat.pier` is true on seed 12 at chapter 4 with no Dock near Home, and `pierBerth()` is null on the
Stage (the rules are not told the sea there): check for Docks near `homeBerth`, not for those. The ships' card
(`__lc.ships.card`) comes up after a scene's `up`: `walled.scene.ts` retries for ten seconds. A ring of Docks only
three columns round a berth does not wall: her berth is moved to the nearest clear water outside it.

**Asks.** The map's sea (item 5) and the creek take-on want a fresh order.

## After the merge (director, 2026-12-14)
Merged at `4f47adcc`. The Free line unchanged, typecheck and eslint clean; voyage, ready/ships, towns and ships: 22
files, 124 passed. `roundHulls` leaves her own hull and the towed one out (`hulls()` does). Seen on the preview:
`.context/director/d-walled.png`, the cog's card reads "Something you built blocks her way. She waits at her berth."
Seen there too: the goal card in `ready=route` says "make them happy" (no happiness on an Empire's bar: a fix card);
the "Gun · 250 gold" price tag sits over her ship's sail. Left for 16e: the creek take-on on seed 12, the map's sea.
