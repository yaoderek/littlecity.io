# Platform 18 Never crash: the start's memory spike, and the Free game free of Empire code      (core)
Branch: `studio/platform/18-never-crash`   Worktree: `prague/.context/wt-studio-platform18`   From: lights/main (`1de33fd8` or later)
Model: Opus 5.5. Browser: yes, one, port 5393, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.

## Why
Derek, 2026-12-15: the Empire "instantly crashed my laptop just trying to play the game … the speed and performance
pass is pretty critical." And: "even when we go live on this, it can't crash the main Little City performance."
Platform 17b (read its Result, `17b-speed-the-rest.md`) cut graphics memory 835 → 575 MB on a ×2 screen. Left, measured
by the director on `1de33fd8` at ×2: JS heap peaking at 616 MB in the first seconds (garbage made at about 1 GB a
second by the start: `MeshBuilder.emit` in `src/gen/mesh.ts`, `see` in `src/empire/lights/shared/look.ts`,
`createGround`, `joinNavs`), the page as a whole about 1.3 to 1.4 GB resident then. And the Free game (no `?empire`)
fetches 189 scripts, 108 of them carrying Empire code (the app entry holds `src/ui/lights/town.ts` and the sea acts).

## The work (the director's calls)
1. **The start's heap spike.** Bring the JS heap peak of a fresh `?empire=new&seed=7` at ×2 under 300 MB and the page's
   resident peak under 900 MB. You may open `src/gen/mesh.ts` (the director lifts its freeze for this order) to stop
   its per-triangle arrays (typed buffers grown by doubling, reused between builds), as long as every mesh it builds
   is byte-identical (the full digest `node tools/digest.mjs | shasum` must stay what it is before your change, and
   the Free line `78d81893…`). Then `see`, `createGround`, `joinNavs`, and spreading the start's dressing over frames
   so garbage is collected as it goes, not piled up.
2. **The Free game loads no Empire code.** Open the Free game (no `?empire`) in the built game and list what it fetches
   (`tools/page-memory.mjs --chunks`). Make every Empire module load only when `?empire` is in the address: find what
   pulls them into the entry (static imports from `src/app/main.ts`, `src/ui/interface.ts`, the content globbing of
   systems and actions) and turn those into dynamic imports behind the Empire's boot. Free build's behaviour and its
   digest unchanged; its first download smaller. Add a test (or a tool check run by a test) that fails if a Free
   entry chunk carries `src/empire`, `src/life/lights`, `src/world/big` or `src/ui/lights` code.
3. **A low-memory check.** Run the Empire at ×2 in a browser started with a JS heap cap (`--js-flags=--max-old-space-size=512`)
   for 2 minutes of the start, sailing and building: it must not crash. Record the result.

## Hard requirements
1. Free build unchanged: digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; its memory and speed not worse.
2. Nothing looks different: before and after pictures of home and open-sea and the Free game's opening, in
   `.context/platform-18/`. Open them.
3. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, the Results of Platform 17 and 17b, `tools/page-memory.mjs`.

## Result (write it at the end of this file)
Before and after: heap peak, resident peak, graphics, Free chunks fetched (count, Empire-carrying count, first
download size), the capped-heap run; what changed; pictures; what is left; tests; Asks.
