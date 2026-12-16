# Platform 24 No spike switching views      (core)
Branch: `studio/platform/24-views`   Worktree: `prague/.context/wt-studio-platform24`   From: lights/main (latest)   Port 5393.

## Derek, 2026-12-16 (his words)
"Performance-wise, when changing between views: pressing Escape to go back to the original view, zooming out on the map,
going to boat mode, and sailing into unfamiliar areas. There are massive lag spikes, so you just need to fix this." And:
"is the digging fix merged in?" (Platforms 19 and 19b are merged: check the dig still holds on today's lights/main, and
say its numbers.)

## The work
1. Measure each switch on the built game at ×1 and ×2 (`tools/empire-speed.mjs` may need new steps; make them): taking the
   helm (Fighting 23's Result: 67–117 ms), leaving the helm with Escape back to the builder's view, opening the map (M) and
   zooming it out to the whole chart, fly/survey mode on and off, sailing at full speed into waters never seen (fresh
   chunks, districts, dressing, the explored haze). Profile each (`tools/profile-tree.mjs`, `tools/profile-frames.mjs`).
2. Fix the causes: shader/material compiles on first use (warm them at an idle moment after the start), render targets
   made or resized on a switch, the whole layout or dressing rebuilt when the camera changes, the map's repaint, streaming
   bringing many chunks in at once after a jump (spread them), GC bursts.
3. Goal: no frame over 50 ms on any switch after the first of the session, none over 100 ms ever; sailing into new
   waters as smooth as sailing known ones.
4. Platform 23's leftovers if they show on these paths (`see` 10–18 ms, generator steps, terrain rows).

## Every order of this batch
Model: Opus 5.5. No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; `tools/free-graph.test.ts` passes. Every player line through `t()` /
`*.lines.ts` in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted
tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change; pictures
from the built game in `.context/<order>/`, opened before saying a thing is in. Other agents run beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; small edits to their files only when needed, said in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.
