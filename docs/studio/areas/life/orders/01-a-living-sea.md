# Life 01 A living sea: life by biome, fishing spots      (core)
Branch: `studio/life/01-living-sea`   Worktree: `prague/.context/wt-studio-life01`   From: lights/main (latest)   Port 5400.

## Derek (2026-12-16, his words)
"Infuse life really into the world. Right now you have biomes, but there's not much biome-specific stuff that really
happens. Maybe if you have a shallow water reef, in the shallower waters there are dolphins that swim alongside your ship.
They jump out of the water; it's just kind of nice." And: "fishing … you go fishing at the various fishing spots to get
gold" (the nets are bought: that is Sea 29's shop; this order makes the spots and the fishing).

## What the player gets
1. **Life by biome and depth** (World 10's waters: cold / mild / warm, deep / shelf / shoal), seen from the helm, each kind
   simple and charming in the game's ink-and-flat-colour manner, animated, cheap (instanced, only near her):
   - warm shallows and reefs: dolphins that come to ride her bow wave and leap alongside, turtles, bright fish flashing
     under the surface;
   - deep water: a whale's back and spout far off, now and then a breach; flying fish;
   - cold north: seals on rocks, puffins, ice floes near the snowy ranges;
   - every coast: seabirds by biome (gulls, terns diving), crabs on beaches;
   - land by biome: deer or goats on high ground, sheep on green islands (the Free game's critters where they exist).
2. **Fishing spots**: marked shoals of jumping fish and circling birds (more on shelves and reefs), each biome its own
   catch. With a net fitted (Sea 29's shop: until it lands, a placeholder `hasNet(ship)` that the shop will answer), she
   sails slowly through a spot and the catch comes up as gold (a visible net haul and the coin), the spot thins and
   returns later. Without a net: a line "You need a fishing net: buy one at the shipyard's shop".
3. A Mission the first time she sees dolphins (a delight, no task) and the first fishing spot ("Fish here: sail slowly
   through the shoal").

## Scenes
`ready=dolphins`, `ready=fishing-spot`, `ready=cold-north`, `ready=deep-whale`. A frame sequence of dolphins riding her bow.

## Every order of this batch
Model: Opus 5.5. No hard turn cap; the highest quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900 (the Mac is shared by up to six agents: keep browser runs short). Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Every player line through `t()` / `*.lines.ts` in nine languages, same change. The early
game's progression carries through (a Mission and its tuckable hint, the tutorial hand on what to click, an unlock moment,
gold and Blocks). Empire old saves need not be kept (must open without throwing). Memory at ×2 and frames no worse
(`tools/page-memory.mjs`, `tools/empire-speed.mjs`): everything far away sleeps and streams. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes; pictures and short frame sequences from the built
game in `.context/<order>/`, opened before saying a thing is in. Other agents work beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; keep edits to shared files small and say them in the Result.
Write the Result at the end of the order: what changed, tuning as played, scenes, pictures, what is not done, tests, Asks.
