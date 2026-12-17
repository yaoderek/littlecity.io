# Sea 32 The ironclad in her own yard      (core)
Branch: `studio/sea/32-ironclad`   Worktree: `prague/.context/wt-studio-sea32`   From: lights/main (latest)   Port 5394.
Model: Opus 5.5.

## Derek, 2026-12-17: "add ironclads in your own shipyard".

## What the player gets
Lighting the Iron Light (World 13's siege) unlocks **the ironclad** in her shipyard ("New ship: the ironclad"), and a
sixth yard tier (Sea 24/28's ladder: e.g. "An iron works beside the yard": a forge house and a crane) needed to build it.
Her ironclad is World 13b's ironclad in **her livery** (blue and cream over iron, her flags; Look 02's style), steam and
sail: faster than her galleon, the hardest hull, turret guns with longer reach; priced high (gold and Blocks). It sails,
follows, fights, upgrades (the ship card, Sea 29: its own slots) and sinks like her other ships. Scenes `ready=her-ironclad`
(her ironclad at her quay) and `ready=ironclad-fleet` (it leading her fleet).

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
