# Fighting 21 The sea serpent      (core)
Branch: `studio/fighting/21-serpent`   Worktree: `prague/.context/wt-studio-fighting21`   From: lights/main (latest)   Port 5399.
Model: Fable 5.2.

## Derek, 2026-12-17: "add the sea serpent". (Sea 30's second horror of the deep; the hostile sea.)

## What the player gets
A great sea serpent of the deep water and storms, rarer than the kraken, a different fight:
1. It is seen first as a long wake and a line of humps breaking the surface far off, circling closer.
2. It surfaces: a long, smooth, scaled body in loops rising and sinking through the water (a smooth tube driven by a
   travelling wave, like Fighting 20's arms), a fierce head with fins and a frill, jaws that open.
3. Its attacks, each warned: it **coils round a ship** (the coil tightens, hull hits each squeeze, until the head or the
   coil is shot enough), it **strikes** from below (a shadow then the head bursting up), it **dives and resurfaces** on
   another side so she must turn to find it. Shooting the head hurts most; the body flinches.
4. Driven off it dives with a great splash; a hoard floats (gold and Blocks); the first one gives an unlock (your call).
   Mission "Drive off the sea serpent", the hand on its head the first time.
Reuse the kraken's rules shapes (Fighting 18/20: `src/life/lights/fighting/kraken/`) and Fighting 19's hit pieces; its own
folder. Scenes `ready=serpent`, `serpent-coil`.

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
