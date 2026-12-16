# Sea 23 Her boat lies still at her dock; the little visiting ship fixed or gone      (core)
Branch: `studio/sea/23-moor-and-visitor`   Worktree: `prague/.context/wt-studio-sea23`   From: lights/main (`2dd0efb4`)
Model: Opus 5.5. Browser: yes, one, port 5394, only through `tools/turn.sh gpu`. About 120 turns, stop at 150.
Beside you: Slice 04b (the start's steps, the build bar) in `wt-studio-slice04b`, Slice 05b (upgrade moment, ship
dressing, hover a ship for its helm) in `wt-studio-slice05b`, Platform 17 (speed) in `wt-studio-platform17`. Never
touch their worktrees; if your fix needs their files, keep the edit small and say exactly what in the Result.

## Derek, 2026-12-15, playing the guided start on the dev site (`1c6275ee`), his words
1. "Weird glitch with the boat physics where it's jittering and getting stuck in the dock." His picture:
   `.context/sea-23/derek-stuck-in-dock.png` (at night: her mended first boat jammed into the end of the dock she just
   built, hull overlapping the planks). This came with Slice 04's step "Build a dock for your boat": once the dock
   stands, she sails round to it by herself (`src/ui/lights/guide/`, `src/life/lights/sea/boat.system.ts`, the
   berth search of Sea 19g/19h, `homeBerth`).
2. "There's this little … I think it's like the gift ship, it's ugly as shit and it comes in and phases through docks
   and everything and looks wildly out of place. Fix that."

## What the player gets
1. **Her boat comes to her new dock and lies still alongside it**, never in it, never jittering: whatever dock she
   builds, of any length or shape the guide allows, on seed 7 and others. If no berth alongside fits, she lies off it
   at anchor, still. Find the cause (likely: a berth chosen inside or against the new dock's cells, the hull push-out
   of Sea 14/18 fighting the mooring pull every frame) and fix it at the cause.
2. **The little visiting ship.** First find what it is: a small ship of the world's (not hers) that sails into her
   harbour in the first half hour (candidates: the trader, a lighthouse's gift, settlers' skiffs, a find's boat;
   `grep -rn "trader\|gift\|skiff" src/life/lights --include=*.system.ts`; watch a fresh `?empire=new&seed=7` from the
   start). Then, by first principles (`docs/studio/FIRST-PRINCIPLES.md`: plain mechanics, nothing confusing): if it
   does nothing the player needs in the new start, **remove it**; if it does, draw it with the game's own ship (a cog
   or skiff from `src/life/ships/body`, as her fleet is drawn) and make it keep off every pier and hull like her
   ships do. Say which, and why, in the Result.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3; the Results of Sea 14, 18, 19g, 19h and Slice 04, 05 (in
`docs/studio/areas/sea/orders/` and `docs/studio/areas/slice/orders/`).

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
2. A test that builds a dock as the guide asks (seeds 7 and 12, and a dock of the shortest and the longest the guide
   allows) and checks her boat comes to rest alongside, outside the dock's cells, and stays put (no position change
   over 20 s once moored).
3. Pictures from the built game at 1440 × 900, 1x, in `.context/sea-23/`: her boat moored at a fresh dock (day), and
   the harbour after the visitor's fix. Open each.
4. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Player text, if any, in nine languages.

## Result (write it at the end of this file)
The cause and the fix, what the visitor was and what you did, the pictures' paths, scenes, tests run, Asks.

### Result (builder, 2026-12-15, branch `studio/sea/23-moor-and-visitor`)

Commits: 46d89e76 (the berth), af3ac416 (the mend's hands), 43657c13 and the commit after it (the skiff), 38341d00
(scenes), e5167912 (a dock built across her launch), and this Result.

**1. Her boat at her new dock: the cause and the fix.** Reproduced in Node first (`ready=dock-guide`, seed 7, the
guide's three Docks laid). When her pier stood, `followPier` (src/empire/voyage/voyage.ts) sent her round by the
beach launch's way (`launchPath` + `stepLaunch`). That way ends only once her bow has turned to the berth's heading.
She came up alongside the pier bow-in, and a hand's width off the pier she cannot swing round. Each frame she turned
4°, her hull no longer fitted, and the "narrow cove" rule set her heading back to the way's. So the launch never
ended: her heading went 5°, 9°, 13°, 17°, 5° for ever, her hull 0.09 to 0.28 deep in the planks, and `launching`
stayed true, so the push-out of Sea 19 never ran either. That is the jitter and the jam in Derek's picture. Fixes:
- `followPier` now brings her round by Sea 21's way alongside (`intoBerth(berth, true)` → `wayInTo` / `coming`): abreast
  of the berth, then sideways in, her bow along the pier either way. If there is no way in, she stays where she lies,
  at anchor.
- `stepLaunch` also ends when her bow cannot swing (it no longer loops), and stops at its own way's end. If her berth
  moved meanwhile, she comes round from there.
- The pier berth is judged by her whole rectangle (`depthIn`), as each step of her way in is. The sampled `hullFits`
  refused a berth on seed 12's longer pier down a creek, so she never moved.
- `wayInTo` (alongside.ts) can now come in end on along the pier's line when there is no room abreast (a pier in a
  narrow creek).
- A dock built across her launch's way: before, she was carried on through it, drawn in its planks. Seen in the
  built game, the guide's pale squares lie on her way out from the mend, so this is the likely way Derek met it. Now
  she is moved out of the dock, her way is laid again round it, and a step that would lay her deeper in a dock hands
  her over to the way alongside.

**2. The little visiting ship.** It is the settlers' skiff (`src/life/lights/settlers.system.ts`, `skiffMesh`). It
came in on a straight line from 30 columns out, at a fixed yaw, through anything on the water. Derek (through the
director): keep it, fix only how it moves. Done; its look is unchanged:
- Her way in is laid round whatever is solid on the water by the trader's `SeaRoute.round` (Sea 19b). The Keeper
  (Sea 18) takes her round, or holds her clear of, every hull in `voyage.afloat()`, and of the first boat lying idle
  at her berth (that hull is drawn but was not in the list).
- Her bow comes round at a boat's rate (Keeper turn 1.4/s). She eases in over the last columns, as before (the
  timing test still holds). She heels to her sail and out of a turn (eased), her bow lifts a little with her way, and
  she leaves wake rings.
- Going out, she backs off the sand stern first, comes about as she gathers way (0.6 col/s²), and sails out along
  her way.
- `findLandfall` counts no dock or pier column as water, so she never lands beside a dock nor comes in through one.
  New test in `settlers.test.ts`.
She lands at a beach, not alongside a pier; the skiff's people still step over the bow onto the sand as before.

**3. The mend's people (the director's second item).** `boat.system.ts` used to create three walkers 4 to 6 columns
up the beach, and they vanished 7 columns up again. Now they are the town's own people. They come out of the doors of
the nearest houses one after another (from the fire's side if no house stands), walk down by the town's ways
(`Paths`), mend, push her down the sand, then walk back to their own doors and go in. The mend waits for them (at
most 8 s), and so does her launch, through a new optional `Voyage.holdLaunch(dt)`. The middle one steps aboard as her
helmsman, as before. The mend at a pier (old saves) works the same way.
- Not checked: the other moments in the start that create people. Shipyard crew, fleet crew and lend all have their
  own `new Walker`s. Lend already comes out of a door; the yard and fleet crews were not looked at.

**Scenes** (both tested as the shell opens them, `src/life/lights/sea/moor/scenes.test.ts`):
- `?empire=new&ready=moor-dock`: her pier of three Docks built, by day, her boat lying still alongside it.
- `?empire=new&ready=skiff-harbour`: her pier and boat, plus an empty house. The skiff's sail shows within the first
  seconds, she sails in, lands, and leaves.

**Pictures** (built game, 1440 × 900, 1x, in `.context/sea-23/` of this worktree; I opened each one):
- Dock: `dock-before.png` (dock-guide: the squares and the boat at the landing berth), `coming-1.png` and
  `coming-2.png` (the three Docks laid through `__lc.edit`; she comes round), `moored-fresh-dock.png` (alongside,
  bow-in). Her pose read the same at +31 s and +36 s: 57.225, 93.450, 0.0, still. From this camera her hull covers
  part of the pier's near edge, but she lies a hand's width off it, not in it.
- Skiff: `skiff-1.png` to `skiff-5.png`: in, at the sand, people ashore, coming about and out with a wake ring. On
  seed 7 her way does not pass the pier, so going round a dock is shown by the test only.
- Mend: `mend-0.png` to `mend-5.png`: hands out of the doors by the red and purple houses, at the wreck, the mended
  boat on her way out. `mend-5` shows her sailing over the guide's pale squares, which is what led to the last fix.
- These pictures were taken before e5167912 (the launch's way laid again round a new dock). That change was not
  seen in a browser; it is tested only.

**Tests.**
- New: `moor/moor.test.ts`, 10 tests. Seeds 7 and 12, the guide's 3-Dock pier and the longest straight run (seed 7: 11
  Docks; seed 12: 4), from where the scene has her and from the landing berth. In each, she comes round, is never in
  a dock on the way, ends at the berth alongside, and does not move over 20 s. Two more: the pier built while she is
  still launching.
- Also new: `moor/scenes.test.ts` (2) and the dock test in `settlers.test.ts`.
- Updated: `src/empire/lights/sea/alongside.test.ts` (16b: she now comes round by `coming`).
- Passing: `src/empire/voyage`, `settlers.test.ts`, `src/app/ready/scene.test.ts`.
- Already failing on the trunk before this branch, compared on a stash of the base:
  - `founder.test.ts` "no oil aboard" (Slice 04 put the oil in with the mend).
  - `berth/*`, `scenes.test.ts` fitout, boat-pier and boat-oil.
  - `her-pier.test.ts` timing.
- Typecheck clean, eslint clean on every changed file. Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`,
  unchanged. No save field and no player line changed. World generation was not touched. `perf:edit` not run.

**Not done / traps.**
- Seed 12, pier built mid-launch: her way alongside is held up at the pier's corner. She lies at anchor about three
  columns off the berth, clear and still. The test holds that case to 3.5 columns.
- The skiff's hull rectangle is a guess (2.0 × 0.8). Other craft do not yet keep off the skiff: it is not in
  `voyage.hulls()`.
- `holdLaunch` is optional on `Voyage`; fakes need not have it.

**Asks.**
1. Sea (start.ts) or Ships: list the settlers' skiff in `hullsAfloat` so her ships and the trader keep off it too
   (`settlersOn(stage).skiffs` gives x and z; the heading would need adding).
2. Voyage: list the idle first boat in `voyage.hulls()`/`afloat()`. It is drawn at her berth now (Slice 05), but
   other craft still pass through it.
3. Slice: the yard and fleet crews (`ships/yard.system.ts`, `fleet.system.ts`) for people who appear from nowhere,
   as the mend's hands did.
