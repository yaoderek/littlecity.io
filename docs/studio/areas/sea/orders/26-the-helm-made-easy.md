# Sea 26 The helm made easy: a mini-map, S to leave      (core)
Branch: `studio/sea/26-helm`   Worktree: `prague/.context/wt-studio-sea26`   From: lights/main (latest)   Port 5394.

## Derek, 2026-12-16 (his words)
"You should have a mini-map when sailing, and delete [the Leave button]: just make pressing S instant leave."

## What the player gets
1. **A mini-map at the helm**: a small round chart in a corner (bottom left or top left: clear of the Missions card at top
   right, the patrol card at top left, and the keys line), drawn from the world map's own painting (`src/render/worldmap*`,
   its mist and explored haze), her ship at the centre pointing her way, her fleet as dots, foes in sight as red dots,
   towers, places and wonders she has seen as small marks, home marked; it turns with her or keeps north up (your call:
   say which reads better). Cheap: painted a few times a second from the already-painted map, no new full-screen target.
2. **S leaves the helm at once** (as Leave does now), and the Leave button goes. Check what S did before (slowing,
   backing): with W released she should coast to a stop by herself; if backing off a pier needs a key, keep it on another
   key and say which. The keys line at the bottom says "S leave".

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
