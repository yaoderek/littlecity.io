# 19c every lane gets there            (fix, rules with a headless check; the director looks after the merge)
Model: Opus   Branch: studio/sea/19c-every-lane-gets-there   From: lights/main at c7ca6f28 or later
Starts: now. Browser: no. About 80 turns: stop at 95 whatever is left, with the Result written.

## Why
Sea 19 and 19b made everything built on the water solid to every craft: 0 runs through. But 20 of 56 lane runs
now wait for ever (6 of her ships', 14 of the trader's), and an idle ship saved in a quay stays there. A ship
that never arrives is as broken to the player as one through a pier.

## What the player gets
Every ship and the trader reach the far end of their lane, going round whatever she has built; if she has
walled a lane off entirely, the ship stays at her berth and its card says so.

## Done when
A commit after each line.
1. **Look first.** Name each of the 20 waiting runs from 19b's check and why it waits (the strait on seed 12,
   the narrow gap on `boat-mend`, the trader's corner halfway along a 116-column lane on `goods`, `voyage`,
   `duel`). In the Result before any code.
2. **The trader's corner.** She gets past the corner her own ship gets past (the trader's turn or her hull test
   differs: find it, make them one).
3. **The whole sea.** A lane with no way round within 18 columns is searched over the whole sea (cached; the
   search must not stall a frame: say the time on seed 12). Only when no way exists does she stay at her berth;
   her ship's card says the way is built across (a new line in nine languages, through `t()`).
4. **Gaps a cog fits.** Where 19b's check left too narrow a gap (`boat-mend`), find whether the test's pier or
   the lane is at fault; a real player's pier layout must leave the lane a way or say so (line 3).
5. **Saved in a quay.** An idle ship saved lying in a quay or a pier is moved clear when the save opens (as
   Sea 19 does for her helm). A test.
6. **The check counts arrival.** `solid-check.test.ts` fails when a lane run neither arrives nor is walled off
   with the card's line. Numbers before and after. Old saves load. Targeted tests, typecheck, eslint, the
   Free build line unchanged.

## Yours to touch
`src/empire/voyage/**`, `src/life/lights/{ships,towns}/**`, `src/life/lights/sea/solid-check.test.ts`, the
ship's card's line (say where it lives).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Results and Director's notes of
`19-nothing-through-a-pier.md` and `19b-every-mover-sees-the-pier.md`.

## Not in this order
Where the first boat lies at her pier (16b). The salvage (17). Speed and handling.

## Result   (the builder fills this in, then stops)


Paused by the coordinator (the Mac going to sleep) after line 1. No code changed. Branch
`studio/sea/19c-every-lane-gets-there`, from d62becad.

### Line 1: the 20 waiting runs, and why (read from the check on d62becad, before any code)

The check on d62becad: 0 runs through anywhere; ship lanes 22 of 28 arrive, trader lanes 14 of 28.

- **The check drives the two differently; the game does not.** `solid-check.test.ts` steps the "ship" with turn
  Infinity and the trader with 1.6. In the game both turn at 1.6 under way and 0.6 slow
  (`ships/fleet.system.ts` `keptOn` from the route, `towns/towns.system.ts` `stepBoat`). So in the game her ship
  waits wherever the trader waits. The check should drive both at the game's rate.
- **Why a slow turn waits for ever (keepoff.ts `Keeper.step`).** When a part turn would put her hull into
  something, the next try is `[this.s, off1, this.heading]`. With no hull near, `off1 === this.off`, so that
  try is the pose she already has, it always fits, and she stands still. The two "bow brought round at once"
  tries come after it and are never reached. Fix: try the turn the long way round, then the turn at once, and
  only then standing still.
- **Trader on `goods`, `voyage` and `duel`, lane 1, out and home (6 runs; held at 58.0 and 60.1 of 115.6, near
  73.8,128.5).** `layRound` takes the lane round an island and reaches its goal (`pts[j]`, 73.3,127.7) from the
  far side. The kept way then runs back along itself: a 172° hairpin (lane heading 42 to 214 within half a column).
  The Ship with turn Infinity snaps round (a rectangle looks the same turned 180°). The trader's part turn hits the
  island and the try order above holds her. Fix in `round`: stop at the first point of the way the search reaches,
  any point from `j` on, not only `pts[j]`, and go on from there. Then the hairpin is never laid.
- **Trader on seed 12, lane 0 (2 runs).** Out: held at 78.8 of 88.0 (129.2,72.2) at a laid corner from 29° to 241°.
  Home: held at 2.5 (135.6,73.8) at an 85° corner by her berth. Both have the same cause: the Keeper's try order.
- **Seed 12, lane 1, ship and trader (4 runs; out held at 10.3, home at 95.0 of 119.2).** The lane crosses a strait
  (about 103,66 to 112,77). The check's ring runs and lane piers are built across it. `round` finds no way within
  LAY_PAD (18), so the stretch is kept as it was and she waits clear of it. This needs line 3, the search over the
  whole sea.
- **`boat-mend`, both lanes, ship and trader (8 runs).**
  - Lane 0: out held at 6.5 of 37.7 (58.2,109.9), home held at 7.6 (62.1,133.0).
  - Lane 1: out held at 7.4 of 87.6 (60.6,110.0), home held at 57.6 (73.7,128.3).
  - The out runs meet the lane's pier at s 10: rows 112 and 113, x 57 to 64. The home runs meet the piers at rows
    120 and 121, and 128 to 130.
  - The map shows open water beside each pier, inside the 18-column box, so a way exists. Yet the stretch was not
    laid round: `SeaRoute.round` gave the lane back with only its berth end moved (38.0 to 37.7 columns).
  - Not yet found why. A debug line on `round`'s result printed nothing for `boat-mend`. So it may be that `round`
    is never called for that stretch: the check's points are tested at `long`/`beam`, but the pull and the search
    use `L`/`B`, and the stretch's points may not count as `bad`. Look at that first.

### Not done
Lines 2 to 6.

### Exact next step
1. In `keepoff.ts`:
   - Reorder `Keeper.step`'s tries: the part turn the other way, then the turn at once, before standing still.
   - Make `round` end at the first way point the search meets, any point from `j` on.
2. Drive both lane craft in the check at the game's turn (1.6). That is line 2. Rerun
   `SEA19_ONLY=… SEA19_OUT=…` per place (each run about 22 s).
3. Then line 3: a search over the whole sea when the local box fails.
   - Use a half-column grid over the map, cached per `Solid` (a WeakMap), with A*.
   - Pass `size` to `layRound` and `SeaRoute.round`.
   - Return a `walled` flag on the SeaRoute when no way exists. The ship then lies at her quay, and the trader at
     home.
   - The card's line: a `ships/way.lines.ts`, read by `src/ui/lights/shipyard.ts` through a small registry in
     `src/life/lights/ships/`, because `main.ts` builds the card's source.

### Asks
- `src/app/main.ts` (owner): the shipyard card's source could carry the ship's "way built across" state. The
  registry above would then not be needed.

## Director's notes (after the pause, 2026-12-14)
Line 1 is good. A fresh agent carries on from this Result on the same branch (lights/main merged in first).
Decided: at a corner where a slow turn would touch, she brings her bow round in place before she stays put
(never wait for ever where turning works); the search never lays a hairpin (a lane doubling back on itself
is laid again); the strait is line 3. Ask: yes, `src/app/main.ts` may hand the shipyard card each ship's
"way built across" state, a few lines only; `src/ui/lights/shipyard.ts` and `ships/way.lines.ts` are yours.

## Result: second builder (lines 2 to 6)
Branch `studio/sea/19c-every-lane-gets-there`. Commits: 7f202a3f (lines 2 and 3, the rules), 42e9ed2c (line 3, the
walled route and the card's line), 184e6e69 (line 4), b97cc9ee (line 5), ccd219b8 (line 6). Free build line
78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 at every commit. No save format changed.

### Numbers (solid-check.test.ts, both halves summed)
- Before, on 8ff7997c (this branch's merge of lights/main): her ship's lane runs 22 of 28 arrive, the trader's 14
  of 28; 0 runs through anywhere.
- After, on ccd219b8: her ship's 28 of 28, the trader's 28 of 28; 0 of 692 runs through; no lane walled off.
- The check now fails when a lane run neither arrives nor is walled off with the card's line.

### What was done
- **Line 2, the trader's corner.** The check now drives both at the game's turn (1.6 under way, 0.6 when held). The
  Keeper (`keepoff.ts`) now tries, in order: the part turn the long way round (only when the swing is over 120
  degrees), the bow brought round in place, the turn at once while making way, and only then standing still.
- **Line 3, the whole sea.** In `layRound`, when the near search (18 columns) finds no way, an A* search runs over
  the whole sea on a half-column grid. The grid's cells are cached per Solid (a WeakMap). Any clear point of the
  way past the obstacle is a goal, and a pass afterwards cuts any bend over 100 degrees, so no hairpin is laid.
  - The way is laid once per build and cached in `SeaRoute.round`.
  - Seed 12, the strait (lane 1): the near search gives up in 1.0 ms, and the whole-sea search takes 8.1 ms. The
    lane is laid in 19 to 21 ms, once after each build, never per frame.
  - A route with no way at all is `walled`. Her ship (`ply.ts`) and the trader (`trader.ts`) then stay at their
    berths, or come about if they were already out.
- **The card's line:** `src/life/lights/ships/way.lines.ts` (`way.walled`, nine languages). It is said by
  `Ships.way` in `src/life/lights/ships/start.ts`, handed to the card in `src/app/main.ts` (one line), and shown
  under "Trading with ..." in `src/ui/lights/shipyard.ts`.
- **Line 4, boat-mend.** Neither the check's piers nor the lane are at fault: the piers leave a gap a cog fits. The
  way round them runs south to row 157, 4 to 8 columns outside the near search's box, so the old code kept the lane
  as it was and she waited. The whole-sea search finds the way. The note is in the check.
- **Line 5, saved in a quay.** `clearMooring` in `fleet.system.ts` moves an idle ship's mooring to the nearest open
  water her whole hull fits. It runs when the save opens and again whenever the voyage's solid is laid again
  (something built). If she is already drawn, she glides there. Tested in `ships/way.test.ts`.

### Tests run
- vitest: `src/empire/voyage/`, `src/life/lights/ships/`, `src/life/lights/towns/` and `src/i18n/content.test.ts`
  (13 files, 145 tests).
- The check, in its two `SEA19_ONLY` halves.
- tsc, and eslint on the changed files.

### Traps
- The `walled` flag is worked out at run time and is not saved.
- The trader stays moored on a walled way; if she was already out, she comes about.
- The fleet order in the check still arrives 73 of 200, the same as before. That is outside this order.
- Line 5's test checks `clearMooring` on its own. Its wiring in `stepShip` has no test.

### Asks
- Nobody has seen the card's line, or a moved mooring, in the game (no browser in this order).
- The fleet order's 73 of 200 arrivals may want an order of their own.

## Director's notes (after the merge, 2026-12-14)
Merged at f3199022: ship and trader lanes 28 of 28, 0 of 692 through; Free build line, typecheck, eslint clean;
79 test files pass on the trunk. The fleet order's 73 of 200, the hulk's 13 of 37 and the sloop's 27 of 35 are
19d. The card's line and a moved ship are to be seen in 16b's browser run (it is in those files).
