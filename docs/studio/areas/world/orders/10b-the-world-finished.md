# World 10b The world, finished: natural rock, snow, rivers, straits, towers that read      (core)
Branch: `studio/world/10b-finish`   Worktree: `prague/.context/wt-studio-world10b`   From: lights/main (`738bebed` or later)   Port 5396.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Fighting 15 (the Grey Court navy) and
Platform 22 (the highlands' memory: terrain drawing and streaming; keep your edits to the land's generation and colour,
not its drawing code, or say exactly what). Never touch their worktrees.

## Why
Derek's main criticism of the sea was that the world "doesn't feel like a world … small pimples"; World 10 (read its
Result) made real ranges, fjords, shelves and depth shades. The director's look at the merged game found what still
breaks the illusion:
1. **The Stacks look man-made**: karst towers drawn as stacked square boxes, one big square stepped block with pools of
   water on its flat top (`.context/world-11/tower-firing.png`, `tower-helm.png` in `prague/.context/world-11/`). Real karst
   towers are steep, rounded, irregular, green-topped, of many sizes, close-packed in drowned valleys (Ha Long Bay, Guilin):
   no square plans, no flat lakes on top.
2. **No snow** on the highest tops in 3D (the map paints them pale; at the helm they are bare rock).
3. **Valleys without rivers**: cut valleys run to the sea dry.
4. **Straight straits** where a landmass crosses a block line (the Crag Sound's north end most).
5. **Lookout towers too small** at the helm's usual zoom (World 11: "sits near the top of the frame and is small, the
   brazier's flames only a few pixels"): they must read from the helm at the distance they start firing (18 columns):
   taller tower, bigger brazier fire, a banner that reads (`src/life/lights/places/lookout/lookout.place.ts`).
Also look for anything else that reads as artificial from above or at the helm (perfectly flat plateaus, square islands,
repeated shapes), and fix it at the generator.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. The near sea and every wonder and place unchanged
in position; every place and wonder reachable (`geography/reach.test.ts`), every tower hittable (`towers.test.ts`). Raise
the geography version. Pictures before/after in `docs/studio/areas/world/pictures/10b-*.png`: the whole chart, the Stacks
up close and at the helm, a snowy range at the helm, a river valley, a tower at 18 columns from the helm; open each, judge
by them. Speed and memory at ×2 no worse (`tools/empire-speed.mjs`, `tools/page-memory.mjs`). Targeted tests; typecheck
via `tools/turn.sh heavy npm run -s typecheck`. Write the Result.
