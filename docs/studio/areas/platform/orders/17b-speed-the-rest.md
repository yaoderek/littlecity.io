# Platform 17b Speed, the rest: the world map, the home sea, the spikes      (core)
Branch: `studio/platform/17b-speed`   Worktree: `prague/.context/wt-studio-platform17b`   From: lights/main (`ffd26975` or later)
Model: Opus 5.5. Browser: yes, one, port 5393, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.
Beside you: Slice 04b (`wt-studio-slice04b`: the start's steps, Missions, the Almanac, the build bar) and Sea 23
(`wt-studio-sea23`: mooring, the settlers' boat). Never touch their worktrees; keep out of the start's steps.

## Why
Derek, 2026-12-15: "try to find ways to make the game faster, because right now it's not really in a playable state."
Platform 17 (read its Result first: `17-playable-speed.md`) took the start from about 4 s to 2.1 s of main thread
and smoothed moving. What it left, biggest first, is this order.

## The work (the director's calls)
1. **The world map on the big chart.** It is 8192 × 8192 (a 268 MB buffer, about 2 s of JS per full painting, a
   54 ms upload). Paint it at a quarter of that area (4096 × 4096, or less if it still reads), and/or in a worker; a
   map that is softer up close is fine. Memory matters on Derek's Mac (other things share it).
2. **Making the home sea, 0.75 to 1 s on every load** (island generation 0.39 s, growing the survivor towns 0.21 s),
   new games and saved ones alike. Cache the made world by seed and world version (IndexedDB), or make it faster, or
   both; a changed generator must never read a stale cache.
3. **Spikes while moving** (20 to 46 ms: ship berths sync, a far district's rule step, the reef's mesh build) and the
   50 to 70 ms garbage collections: find what allocates per frame while sailing and moving the camera, and stop it.
4. **The smaller start costs** if time is left (first stream step 0.26 s, mist field 0.12 to 0.15 s, first district
   shapes 0.15 s, far silhouettes 0.12 s, first life update 0.15 s).
Measure with `tools/empire-speed.mjs`, `tools/profile-tree.mjs`, `tools/p17-start.mjs` on built games, before and after,
back to back.

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, and no slower.
2. Nothing looks different, but the map up close may be softer: before and after pictures of home, open-sea, colossus,
   the survey start and the map (M) in `.context/platform-17b/`. Open them.
3. Empire old saves need not be kept; an old one must open without throwing.
4. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`.

## Result (write it at the end of this file)
Before and after numbers (start, moving, memory), what changed, pictures, what is left with its cost, tests, Asks.
