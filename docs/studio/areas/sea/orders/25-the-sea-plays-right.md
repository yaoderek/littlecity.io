# Sea 25 The sea plays right: hulls, the longship, the explored map, the birds      (core)
Branch: `studio/sea/25-sea-right`   Worktree: `prague/.context/wt-studio-sea25`   From: lights/main (`54e1a8aa` or later)   Port 5394.

## Derek, 2026-12-16 (his words)
1. "Fix the boat hitboxes. It's genuinely so annoying when it gets stuck on some nonexistent thing." (Sailing at the helm,
   her boat stops against nothing visible.)
2. "Move the burned longship way further away. You shouldn't be able to see it from the start; it's a later thing."
3. "In undiscovered towns, or unlit towns, the birds are frozen, which is weird because windmills turn just fine."
   (`.context/sea-25/derek-birds-frozen-unlit-town.png`: gulls hanging still over a town in the mist.)
4. "Exploring an area via boat should light it up somewhat on the map, clear the haze a bit. It's not buildable, nor in
   your kingdom yet, but it should still be shown: you should be able to kind of explore the map and see progress through
   your sailing."

## What the player gets
1. **She stops only against what is drawn.** Find every invisible blocker at the helm (hull rectangles too big, the solid
   map's stale or coarse cells, keep-off rings round hulls not drawn, piers' old cells, the edge of the mist, shallows
   counted solid): make a tool that sails her round seed 7's home waters and the first region and logs each stop with
   what stopped her, fix each at its cause, and keep the stops-against-nothing count at 0 in a test.
2. The burned longship (find it: the wreck she sees from the start) is placed far out, beyond sight of home, where it
   is a later find; nothing of it visible from the home harbour or the first sail out.
3. Birds over towns in the mist or unlit fly as birds do everywhere (whatever freezes them: life asleep under the mist
   while windmills, a shader, keep turning; make them fly, or not draw them, never frozen in the air).
4. **Explored water shows.** Where she has sailed, the haze over the sea and land within sight of her track thins on
   the map and in the world (a third state between mist and lit: seen, not hers; never buildable), so her voyages leave a
   visible trail of explored chart. Saved. Look: warm, Sky's (`docs/studio` look rules), not grey.

## Yours to touch
`src/empire/voyage/*`, `src/life/lights/sea/*`, `src/fly/solid.ts` if it is the helm's, the mist field and its drawing
(`src/empire/light.ts` / mist rules, `src/render/mist.ts`, `src/render/worldmap*.ts` for the map's haze), the finds'
placement, the birds' system. Not the boat's look (Look 01).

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
