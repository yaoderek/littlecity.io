# Home 15 The opening shot from right behind her      (core)
Branch: `studio/home/15-behind`   Worktree: `prague/.context/wt-studio-home15`   From: lights/main (latest)   Port 5391.
Model: Fable 5.2.

## Derek, 2026-12-16 (his words, after Home 14)
"I like the opening shot, but it would be better from a different perspective, like maybe right behind the ship. It looks
good though, visually, it looks really great."

## What the player gets
The same opening (Home 14: the swell, the float, the wave and landfall, the lightning, 14 s) seen **from right behind her**:
a low chase view astern of the boat, looking past her stern and sail at the shore she is driven toward, riding with her
(the camera on its own soft spring so it follows her pitch and heave gently, never shaking or snapping), the swells
rising behind and lifting her, the great wave seen lifting her from behind and carrying her in; at the landfall it eases
up and round to a view of her grounded on the beach, then hands over to the builder's view as now. The game's view may be
orthographic: if a chase view needs the perspective eye (the helm's camera, `src/render` eye pose), use the eye for the
film and hand back smoothly; check the mist and the ink look right through it. Judge every frame full size and real-speed
sequences; keep Home 14's look.

## Every order of this batch
No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, 1440 × 900. Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Player lines in nine languages. Visual changes judged by full-size frames beside the
Free game's own (`little-city-quality-bar-visuals`). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Other agents beside you in `prague/.context/wt-studio-*`: never touch their worktrees; small edits to shared
files said in the Result. Write the Result at the end of the order: what changed, numbers, scenes, pictures, not done, Asks.
