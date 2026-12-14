# 12c every home lived in the moment it stands            (fix card, rules; no browser)
Model: Opus   Branch: studio/home/12c-every-home-lived-in   From: lights/main at f31f9cec or later
Starts: now. Browser: no (tests only; Sea 16h has the browser on 5343). About 50 turns: stop at 70, Result written.

## Why
Derek, 2026-12-13: "If I build a mill, I should just start getting money." No place waits for people (Home 12,
12b). Home 03b's reach rule (`src/empire/lights/home/reach.ts`) still leaves a home that no walk reaches from the
first town's pier empty: its people wait at the pier, "with no home", until a boat carries them (`embark`,
`land`). Nothing on screen says so; the island's cottages in `ready=over-the-water` smoke as if lived in. That is
the hidden gate Derek threw out. The director's ruling: a home is lived in the moment it stands, wherever it
stands. Sea 09 (settlers ferried) is retired with this card.

## What the player gets
A home built anywhere fills in the order built, as any home does; its wishes and what it eats count from the
first second. Nothing changes for a home a walk reaches.

## Done when
1. `reached(home)` is true for every home; `lived()` and `filled()` fill every home in the order built, by the
   town's people. `unreached()` returns `[]`. `embark`, `land` and `carrying` stay on the API so nothing breaks,
   as calls that change nothing that matters: `embark` takes nobody (returns 0), `carrying()` is 0. Keep the
   save's `reach` bag readable: an old save with people `carried` has them back in the town (not lost), and the
   bag is never written again with anyone carried.
2. Remove the code no longer needed (the walk from the pier, the landed places as a gate) where nothing else
   reads it; `LANDED_REACH` and `LANDING_NEAR` go only if nothing else uses them (grep; Sea's landfall may).
   `walkOut` from `hands.ts` stays if anything else uses it.
3. Tests: the reach tests changed to say the new rule (a home on an island, no bridge, is lived in at once; an
   old save with 3 carried keeps its people and fills its homes). `src/empire/lights/home`, `src/app/ready`
   (every-scene included), `src/life/lights/sea`, `src/empire/lights` targeted runs pass; typecheck; eslint on
   your files; the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.
4. In `docs/studio/areas/sea/orders/09-settlers-aboard-and-ashore.md`, add one line under its title: "Retired
   2026-12-14 by Home 12c: every home is lived in the moment it stands."

## Yours to touch
`src/empire/lights/home/**`, `src/empire/lights-api.ts` (the reach calls' comments only), `src/app/ready/work.ts`
and `src/app/lights-ready.ts` only where they call `unreached`/`embark`/`land`, their tests, the Sea 09 order's
one line.

## Read
`docs/studio/HOW-TO-WORK.md`. `src/empire/lights/home/reach.ts` whole. Home 12's Result
(`docs/studio/areas/home/orders/12-no-workers.md`).

## Not in this order
Anything drawn. The ferry. Who walks where (the crowd).

## Result   (the builder fills this in, then stops)

Built on `studio/home/12c-every-home-lived-in` from `267dd312`: `c72b7456` (line 1), `4c245ed9` (line 2),
`02b59c2e` (line 3), `88eb2df2` (line 4), then this note. No browser, as ordered.

**1. Every home is reached: done.** `home/reach.ts` is rewritten. `reached()` is always true, and `filled()` fills
`ctx.homeList` in the order built with `min(people, beds)`, cached on the list, the people and the beds.
`lived()` is the homes that `filled()` fills. `homeless()` is what is left over, and so 0 while there are beds.
`unreached()` is `[]`, and `carrying()`, `embark()` and `land()` are 0 and do nothing. The reach bag is still
read without throwing. At construction, an old save's `reach` with people `carried` is set to `carried: 0` and
its `keep` is dropped. Those people were always counted in `s.people`, so they come back to the town and are
never written as carried again. A save with no bag is left untouched. `rules.ts` and `lights-api.ts` change only
in comments, and the API keeps its shape (`Unreached`, `embark`, `land`, `carrying`).

**2. Dead code removed: done.** `LANDED_REACH` and `LANDING_NEAR` are gone from `home/tuning.ts`, since only
`reach.ts` used them. `walkOut` stays, because `lend.ts` uses it. The ready scenes no longer test for an
unreached home and give the place back. That removed `cut` in `lights-ready.ts` `nudge`, the `was`/`before`
check in `ready/work.ts` `addHome`, and the `UNREACHED` allowance map in `ready/every-scene/check.ts`, whose
check is now `unreached === 0`.

**3. Tests: done.** `src/empire/lights/reach.test.ts` now follows the new rule (4 tests):
- island homes with no bridge are lived in at once;
- the boat carries nobody;
- an old save with `carried: 3, keep: true` loads, keeps its people, carries 0 and houses everyone;
- every Home 03b fixture save loads with nothing unreached.

Two other tests change:
- `home/hands.test.ts` no longer embarks people to reach the far home.
- `life/lights/home/scenes/over-the-water.test.ts` checks the four homes across the channel are lived in with
  no bridge, and that nobody waits.

**4. Sea 09 retired: done.** Its line is under the title.

**Not done:** nothing in the order.

**Tests run** (all through `tools/turn.sh heavy`, all passed):
- reach, `src/empire/lights/home` and over-the-water: 13 files, 68 tests.
- `src/empire/lights`: 48 files, 425 tests.
- `src/life/lights/sea` with `src/app/ready` work, town, scene and first-dawn: 33 files, 271 tests.
- `src/app/ready` battle, guide-kept, nations, pieces, pieces5 and ships: 6 files, 24 tests.
- `src/app/ready/every-scene`, all 25 files (seeds 1, 7, 12, 23 and 23-night): 25 tests.
- `tsc --noEmit` is clean, and eslint is clean on the ten changed files.
- The Free line prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Traps:**
- The ready scenes used to skip any home that came out unreached. Now every home they place stands, including
  one on a strand or behind a wall on some seed. The every-scene runs pass, but a scene's house may now sit
  somewhere odd.
- The old-save mend runs when `reachOf` is built, not on save. So a carried save is mended in memory at once,
  and its next snapshot carries 0.
- `ready/every-scene/check.ts` was not on the order's list. I touched only its `unreached` allowance, which was
  the scenes' gate.

**Asks:**
- `src/life/lights/home/scenes/over-the-water.scene.ts` (not mine) still says people wait at the pier for a boat.
  Its header, its `sees` text and `WAITING = 8` describe the retired rule. Its test now checks the new rule.
- The scene-testing and raid tests that read `o.unreached` now always see 0. They could drop that check.
- `Unreached`, `embark`, `land` and `carrying` could leave the Empire API once nothing calls them. They are kept
  for its shape.
- The crowd still walks to homes over water as if by land. That is out of this order.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; empire/lights, life/lights/home, app/ready (every-scene
included) and life/lights/sea: 125 files, 805 passed; the landing sweep timed out in the batch and passes alone.
Seen on the preview: `.context/director/d-otw.png` and `d-otw60.png` (`ready=over-the-water`: the island's four
homes smoke, wish for apples, and their people walk the island, none on the water). The Asks go to a card: the
over-the-water scene's words and `WAITING`, the dead `unreached` checks and the unused boat calls.
