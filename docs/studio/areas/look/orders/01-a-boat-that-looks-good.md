# Look 01 A boat that looks good, sails that fill      (core)
Branch: `studio/look/01-boat`   Worktree: `prague/.context/wt-studio-look01`   From: lights/main (`54e1a8aa` or later)   Port 5395.

## Derek, 2026-12-16 (his words)
"Sailing is a bit unsatisfying: the sail doesn't really billow when you're sailing in it, and overall the quality of the
boat, even the base boat, just looks really really bad. I understand that's the basic boat, but you can still make it,
not detailed, but good. A lot of the old Little City textures are very simple but they look good; this one just does not
look good, it looks like slop."

## What the player gets
1. **Her first boat redrawn** (the mended wreck she sails first, the *Hope*, and the skiff family it shares): simple, in the
   Free game's own manner (look at its boats: `src/parts/actors/ships/`, the harbour boats, the Free shipyard's ships;
   flat warm colours, clean ink outlines, chunky readable shapes), with a proper hull shape (sheer, a bow and a stern that
   read), a mast and yard, a sail with a little shape, a few honest details (a rudder, a bench, a lantern). Judge it at
   1x from the builder's view and at the helm, side by side with the Free game's boats: it must look like it belongs.
   The wreck on the sand (before the mend) matches it, broken.
2. **Sails that fill.** Under way the sail bellies out with the wind (a curve, not a flat plane), flutters a little, and
   luffs (goes slack, flaps) when she slows or turns into the wind; furled at rest as now. Same for every ship of hers.
3. Keep every upgrade's look from Slice 05b working on the new hull (bands, guns, the bigger sail).

## Yours to touch
The boat's and ships' meshes and drawing (`src/life/lights/sea/meshes.ts`, `src/life/lights/ships/*` drawing, `src/parts/
actors/ships/*` only for Empire kinds), the sail motion. Not how she moves (Sea 25).

## Every order of this batch
Model: Opus 5.5. About 150 turns, stop at 180. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first. Browser only
through `tools/turn.sh gpu` (two at a time across agents: wait your turn), one short run at 1440 × 900. Free build
unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`,
and `tools/free-graph.test.ts` passes (no Empire code in the Free game). Every player line through `t()` / `*.lines.ts`
in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted tests only;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change, pictures from the
built game in `.context/<order>/`, opened before saying a thing is in. Commit after each unit, no attribution lines.
Four other agents run beside you (Slice 04d, Sea 24, Sea 25, Look 01, Platform 19, each in `prague/.context/wt-studio-*`);
never touch their worktrees. If you must edit a file the order gives another, keep it small and say so in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.
