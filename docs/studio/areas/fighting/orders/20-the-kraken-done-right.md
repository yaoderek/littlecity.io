# Fighting 20 The kraken done right      (core)
Branch: `studio/fighting/20-kraken`   Worktree: `prague/.context/wt-studio-fighting20`   From: lights/main (latest)   Port 5398.
Model: Fable 5.2.

## Derek, 2026-12-17 (his words)
"The kraken is still really low quality. The textures are very jank. The ideas are good, but it's really janky in
execution. It doesn't look smooth. It doesn't look like an actual thing. It looks very stiff and non-dynamic, very low
quality."

## What the player gets
Keep Fighting 18's rules (the five warned attacks, every part shootable, the parts card, tuning) and rebuild **how it looks
and moves**:
1. **Arms as continuous, smoothly tapering tentacles**: a smooth tube (many rings, normals smoothed, no visible joints or
   facets), thick at the root, fine at the tip, curling; suckers as neat pale discs in two rows along the underside; the
   skin shaded smoothly (darker on top, paler under, a soft sheen), in the game's ink: one clean outline, no stray lines.
2. **Motion that is alive**: driven continuously (a spring/verlet chain or layered sine waves travelling root to tip with
   damping), so every arm writhes, coils, reaches, recoils with follow-through and overshoot; nothing snaps between poses;
   tips lead, roots lag; attacks wind up with anticipation and land with weight; water reacts where an arm meets it
   (rings, foam, drip from a lifted arm). Hit flinches ripple along the arm.
3. **The head**: a real creature: a smooth mantle that swells and contracts (breathing), big expressive eyes with lids
   and pupils that track her, a beak in a mouth ringed by the arm roots, skin with soft spots and texture; it rises and
   sinks with the swell, rolls, glares. Menacing but in the game's warm hand.
4. Damage reads on the new skin (wounds, torn suckers), a severed arm writhes as it sinks.
Judge by real-speed sequences side by side with the Free game's best animated things (its people, gulls, boats).
Scenes `ready=kraken`, `kraken-head`, `kraken-grab`, `kraken-fleet`, `kraken-won` keep opening.

## Every order of this batch
No turn cap; the highest quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu` (keep runs short: Platform 28 is
measuring speed beside you). Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` →
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`), `tools/free-graph.test.ts` passes. Player lines in nine languages. The early
game's progression carries through (Missions, hints, the hand, unlocks, gold and Blocks). **Visuals are judged by full-size
frames and real-speed sequences beside the Free game's own art; Derek's bar: smooth, alive, never stiff or janky**
(`little-city-quality-bar-visuals`). No per-frame allocation, cheap to draw, far things sleep; frames and memory at ×2 no
worse. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Other agents beside you in
`prague/.context/wt-studio-*`: never touch their worktrees. Write the Result: what changed, scenes, pictures and sequences,
not done, Asks.
