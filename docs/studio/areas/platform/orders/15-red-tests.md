# 15 Five red tests on lights/main      (core)
Model: Opus   Branch: studio/platform/15-red-tests   From: lights/main afb98466
Browser: port 5396, the built game only. About 80 turns.

## The order
Five tests fail on lights/main. For each one, find out whether the game is broken or the test is out of date, and
fix whichever is wrong. Never delete a check or loosen one just to make it pass.
1. `src/app/ready/ships.test.ts` "launch: a cog on the slip, launched between 5 and 15 seconds after the page opens"
2. `src/app/ready/ships.test.ts` "route: one cog plying to a friendly town, a second idle at the quay…"
3. `src/app/ready/ships.test.ts` "walled (Sea 16d): her route to the far town is ringed by Docks but for one column…"
4. `src/empire/lights/own.test.ts` "an allied town (the player's Flag dropped on its light later)…"
5. `src/empire/lights/home/staffing.test.ts` "a new town's places pay, with nobody living there yet…"

Free digest stays `78d81893…`. Run eslint on the changed files and the typecheck. Write a short Result.

## Result

Done. All five pass. There are three commits on `studio/platform/15-red-tests`.

| # | Cause | Broken by | Fix |
|---|---|---|---|
| 1 launch | **The scene was broken.** It played `4 * 60 - 10` seconds so the page would open ten seconds before the launch, but Derek's "build way faster" change cut a cog's time on the slip to 30 s. The cog was launched long before the page opened, and it opened on an idle cog. | `a616d631` (shipyard faster, 2026-12-14). The test passes on its parent and fails on it. | Game: `ships.ts` now plays `SHIPS.cog.minutes * 60 - 10`. Test: the old `progress > 0.9` was a share of four minutes. It now checks that 5 to 15 seconds of her time on the slip are left. That is the same promise, read from the tuning. |
| 2 route | **The scene was broken.** With cogs that fast, `seeOffNextRaid` waited much longer for the next raid, and that wait came after `befriend`. Over the wait the first town's standing fell from 58 to 49 (empty deals, quiet days). The page then opened with only the plied town still friendly, so there was no town to send the idle cog to. | `a616d631` (same check as test 1). | Game: the route scene now waits out the raid first and befriends both towns after it. Both are friendly at 58 when the scene opens. |
| 3 walled | **The test was too slow, not the game.** The test's `open()` resolved the whole world at once (`resolveShape` and `resolveDressing`). With the far town's berth ringed by Docks, the harbour fact ran many whole-map Dijkstra searches through the one-column gap (one for each lineup and swing it tried) (`ship-routes.ts searchFrom`, 55 s of a 62 s profile). On the 1024 chart that took 41 s on a quiet machine, 87 s on a busy one, against a 60 s timeout. So the test failed or passed depending on load. Nothing gets through the wall. | `bd0b2fb9` (World 06, the 1024 chart): `walled` went from 24 s on `3b2e5ccb` to 42 s. | Test: `open()` now works the world out as the game does (`src/app/game.ts`): a district resolver over `boot.terrain`. It takes the districts the scene handed on (Platform 14c), so each harbour is searched within its own district's box. Every ships test now runs in 7 s, not 25 to 41 s. Every check is unchanged. |
| 4 own, allied town | **The test was out of date.** It made an ally by placing a Flag, which Slice 03b cut. A town now becomes the player's ally by joining the empire: asked and paid for (`askToJoin`, Neighbours 02). | `ca142ad5` (Slice 03b). Passes on `a1a330ec`, fails on it. | Test: a friendly town, Kin, at the town's centre with the join price in gold. Its 4 homes and stall are not hers before she asks and are hers after. |
| 5 staffing, new town | **The test was out of date.** A planted Flag used to found her second home town. Since Slice 03b, the only second home town is one that joined more than `FLAG_TOWN.apart` (40) columns from the landing (`look.ts`). | `ca142ad5` (Slice 03b). | Test: Kin is placed at (42, 42) and joins. There is one home town before and two after. The new one has 0 people and 0 homes, its stall pays, and its worker stands at the stall. |

**Seen in the built game** (`vite build`, preview on 5396, `tools/turn.sh gpu`, 1440 × 900, seed 7, script
`.context/platform-15/see.mjs`):
- `ready=launch`: when the rules come up 6.3 s after loading starts, the cog is on the slip at 0.88 built. She is launched at 10.8 s and lies off the yard. The pictures are `.context/platform-15/launch-before.png` and `launch-after.png`.
- `ready=route`: cog 1 plies to town-2, cog 2 is idle at the quay, and town-1 and town-2 are both friendly. The picture is `.context/platform-15/route.png`.
- No page errors.

(The pictures are in `wt-studio-platform15/.context/platform-15/`, not in git.)

**Checks**:
- Passing: `ships.test.ts` (6), `own.test.ts` (4) and `staffing.test.ts` (9).
- `tsc` is clean, and eslint is clean on the four changed files.
- The Free digest is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps**:
- In `ready=launch`, the ten seconds count from when the boot is made. The page takes about 6 s to come up, so a player sees about 4 s of the cog on the slip before she goes. That was already so with the 4-minute cog.
- A whole-world `resolveDressing` on the 1024 chart costs 17 s in the route scene alone. Any other test that resolves a whole Empire world at once pays that too.

**Asks**
1. Platform: the harbour fact (`berths.fact.ts` `planBerth` → `planArrival`/`planDeparture`) runs a fresh Dijkstra over its whole scan box for each lineup it tries. A berth walled off but for a gap a disc fits through, but no hull does, explores the whole box every time. In the game the box is one district, so it is bounded. Still, one search per field and radius, kept and reused, would cut it to a few. It is shared with the Free build, so any change needs a digest check.
