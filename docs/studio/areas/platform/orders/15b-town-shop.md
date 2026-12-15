# 15b Two red tests on lights/main      (fix card)
Model: Opus   Branch: studio/platform/15b-town-shop   From: lights/main 8b81a541
Browser: port 5396, the built game only. About 60 turns.

## The order
1. `src/app/lights-ready.test.ts` "town: all of Round A in one place": `e.producers()` has no `shop`. Find the commit
   that broke it (bisect, the test alone as the check). Fix the game if it no longer makes a shop where a house opens
   on a market plaza. If shops were cut or renamed on purpose, update the scene and test. Never drop the check.
2. `src/app/ready/pieces5.test.ts` "a span of five to the islet" times out at 60 s. Find where the time goes. Make the
   game faster if the cost is real; otherwise make the test work its world out by district (as Platform 15 did for
   ships.test). Keep every check.

Free digest stays `78d81893…`. Run eslint on the changed files and the typecheck. Write a short Result.

## Result

Done. Both pass. There are two code commits on `studio/platform/15b-town-shop`.

| # | Cause | Broken by | Fix |
|---|---|---|---|
| 1 town shop | **The scene was broken, not the game.** The game still makes a shop of a house that opens on a plaza. But L23 gives a shop a baker on a third of shops: `hash(seed, 'baker', id) % 3`, where the id is the number of the shop's first block. A shop with a baker is a `bakery` producer (`gold.ts bakeriesOf`). The world's own pieces are numbered first, so the roll moves whenever the world gains pieces. Since World 07's places, both plaza shops roll a baker, so the market had two bakeries and no shop. The built game showed the same: `stall, stall, bakery, bakery`, no shop. | `cbac8fc8` (Merge World 07, the places stamped after the wonders; `nextSeq` moved on). Bisected on first-parent merges with the test alone: it passes on `ca142ad5`, `3b2e5ccb`, `bd0b2fb9`, `afb98466` and `de6aeb98`, and fails on `cbac8fc8`. | Scene: `shop-2` is marked `keeper`. Before it is built, `Stage.put` skips numbers until the next one rolls a shopkeeper, as happens when a player takes a piece back up. With one shop sure to keep its shopkeeper, the market always has a shop beside its bakery (L51 makes one shop the bakery if neither rolls a baker). L23's roll is exported as `bakesAt(seed, id)` and used by the rule itself, so it lives in one place. The check is unchanged. |
| 2 span of five | **The test was slow, not the game.** The test resolved the whole world: `resolveShape` of the 1024 chart on each of 21 edits, and `resolveDressing` of the whole world three times. Measured at load 24: dressing 58 to 70 s each, shape 4.2 s each, about 300 s in all. The game works the world out district by district, so this cost was the test's own. | The world grew under a whole-world test. The test was written at `640fd0a6` (Pieces 5a). Its time, measured: 6 s just before World 01 (`86ca8fe7^`), 19 s at World 01 (`86ca8fe7`, the 512 chart), and 90 s at World 06 (`bd0b2fb9`, the 1024 chart) at low load. It crossed 60 s between those two. I did not narrow it further: times on the shared Mac swing two to three times with load. | Test: `open()` uses `createDistrictResolver` as `src/app/game.ts` and ships.test do. The walking graph is taken from the districts' joined dressing (`o.nav()`), which throws if it is not for the world as it is. The span of five now takes about 27 s at load 24 (boot 12 s, first dressing 6 s, 21 edits 7 s). The span of nine takes 20 s. Every check is unchanged. |

**Seen in the built game** (`vite build`, `vite preview` on 5396, `tools/turn.sh gpu`, 1440 × 900, script
`.context/platform-15b/see.mjs`):
- `ready=town` on this branch: `stall, stall, shop, bakery, shop, shop, pier, wheat-field, windmill, orchard, hives, hives`, with no page errors. The picture is `.context/platform-15b/town.png`. The market with its fountain, stalls and shops sits in front of the camera. The town reads well at the usual zoom.
- `ready=town` on lights/main `8b81a541`: `stall, stall, bakery, bakery, …`, no shop.

(The picture is in `wt-studio-platform15b/.context/platform-15b/`, not in git.)

**Checks**:
- Passing: the town test, and the voyage, beacon, away, another-seed, town-is-lit, trader and raid-cannon tests in `lights-ready.test.ts`. Also all of `pieces5.test.ts` (4), `crowd.test.ts`, `ready/town.test.ts`, `ready/work.test.ts`, `ready/ships.test.ts` and `ready/pieces.test.ts`.
- `tsc` is clean, and eslint is clean on the three changed files.
- The Free digest is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps**:
- Any ready scene that needs a particular L23 roll, or any other roll on a structure id, breaks again whenever the world gains pieces before the player's. `keeper` is the pattern to copy.
- `lights-ready.test.ts` still resolves the whole world in its `open()` (the town test takes about 67 s, the voyage test 57 s). The page does it by district. On lights/main both listed the same ten producers, so there is no sign the two read the town differently. Only the speed is at stake. That is outside this order. It would be the next test to move to districts.

**Asks**
1. Platform: move `lights-ready.test.ts`'s `open()` to the district resolver, as ships.test and pieces5.test now do. Its scenes would then take seconds, not about a minute.
