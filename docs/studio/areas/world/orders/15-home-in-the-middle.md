# World 15 Home nearer the middle; the chart rearranged so every way out finds something      (core)
Branch: the Conductor workspace's own branch, reset to `studio/world/15-middle` (from lights/main).
Model: Opus. No turn cap; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
"Maybe we could rearrange the map so that the spawn is closer to the middle, because right now it's in the corner, which is
okay, but if you go in the wrong direction you just end up finding nothing when you explore, and that's really
unacceptable. Move the C-shaped harbour a little closer into the middle and then rearrange it like a Rubik's Cube: it's
grid-like anyway."

## What the player gets
1. **Home (World 12's harbour landing, landing 6) sits near the chart's middle** instead of its corner (`src/world/big/`: the
   near sea is the chart's 0..256 corner today; move it, or move the chart's blocks round it, as the design is cleanest).
2. **The 4×4 blocks of the chart rearranged round it** so that in every direction from home, within a short sail, there is
   something: an ordinary place, a tower, a friendly town or a fight within ~60–100 columns; the wonders and the harder
   regions further out in rings (easy near, hard far: the Red Sails nearer, the Grey Court and the Iron City at the edges,
   the Great Lighthouse far). The geography (World 10/10b ranges, the Stacks, rivers) moves with its blocks or is re-laid
   to fit; coasts across block seams stay natural.
3. **Everything still works**: every place and wonder reachable by water, every tower hittable, the whirlpools (Sea 30)
   clear of everything, the patrols' and pairs' waters, the Iron City's siege, the scenes that open at a place (update their
   starts), the start's guided steps on seeds 1, 7, 12. Raise the world version; old Empire saves need not be kept (must
   open without throwing).
4. A picture from above (`tools/chart-look.mjs`) before and after with home marked and a ring at 100 columns, so the
   "something in every direction" is visible.

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`),
`tools/free-graph.test.ts` passes. The near-sea fingerprints and landing prints will move: re-take them deliberately and
say so. Start time and memory no worse. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Sea 33
(sail anywhere) runs beside you: keep out of the voyage/turn-back code. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3,
World 09–14's and World 12's Results first. Never push, never deploy. Write the Result at the end of this file.
