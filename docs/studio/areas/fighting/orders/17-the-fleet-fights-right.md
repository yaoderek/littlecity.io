# Fighting 17 The fleet fights right: her ships take damage, a free aim, T to pick a target      (core)
Branch: `studio/fighting/17-fleet`   Worktree: `prague/.context/wt-studio-fighting17`   From: lights/main (latest)   Port 5398.

## Derek, 2026-12-16 (his words)
1. "I think there's a glitch where my ships in my fleet genuinely can't be sunk or damaged."
2. "For fleet combat, make it so that you can move your cursor out of the aiming circle, but the aiming circle stays
   restricted within that range."
3. "Add maybe press T to target specific ships, to direct your fleet a bit more."

## What the player gets
1. **Every ship of hers takes hits and can sink**, followers as well as the one at the helm, from every enemy (Grey Court
   broadsides, Red Sails brigs, tower guns, the kraken's slam, sloops, raiders): find why they don't (Fighting 15 added
   mending ashore and hull upgrades; the foes may aim only at the helm's craft, or followers' hulls may not be in the hit
   test, or damage may be applied to an id that is never the follower's), fix it at the cause, with a test that a
   follower takes a broadside and sinks when its hits run out. Sunk is gone for good (Fighting 12).
2. **A free cursor, a clamped aim**: at the helm the pointer moves anywhere on the screen (the system cursor or a small
   crosshair); the aiming circle follows it but stops at the edge of her guns' reach (along the line to the pointer), so
   aiming past range never jams the view or the circle.
3. **T picks a target**: T targets the enemy ship nearest the pointer (or cycles to the next in sight on a second
   press): a clear mark on it (a ring and a small flag over it), and her whole fleet focuses fire on it and steers to
   bring guns to bear; T with nothing near clears it. A key-cap on the helm's keys line says "T target". The fight's
   mission/hint teaches it once ("Press T over a ship: your fleet fires on it").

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
