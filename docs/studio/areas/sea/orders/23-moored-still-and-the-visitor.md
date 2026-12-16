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
