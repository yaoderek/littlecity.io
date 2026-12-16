# Fighting 16 The Red Sails' teeth, sturdier towers, and home after a sinking      (core)
Branch: `studio/fighting/16-red-sails`   Worktree: `prague/.context/wt-studio-fighting16`   From: lights/main (latest)   Port 5398.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Platform 22 (highlands memory) and
World 10b (the world finished: it also enlarges the lookout towers' look in `lookout.place.ts`; keep out of that file).
Never touch their worktrees.

## Why
Derek, 2026-12-16: enemies must be formidable ("the longship is kind of a joke"), "you should always be on edge, fighting
and exploring", and the early game's progression everywhere. Fighting 15 (read its Result) built the Grey Court navy (tier
3) and left: the Red Sails (tier 2) "got no extra teeth"; a blank home view once after her helm ship sank; the patrol
mission sitting fourth and faint in the Missions ashore. World 11 (towers) found a two-gun tower fell to three ships in
about 6 s.

## What the player gets
1. **Red Sails raiders with teeth (tier 2)**: fast two-masted brigs in the Red Sails' red and stripes (the ship kit, Look
   01's billowing sails), hunting in pairs in the west and south waters and the lanes near home once she has a shipyard:
   they close fast, rake her stern, run when hurt, and come back; quicker than her early ships, weaker than the Grey
   Court. Damage stays (Fighting 15's persistence). First sight: a Mission and its hint (the helm's mission line), the
   pins' "!", a reward the first time a pair is beaten (your design: gold, Blocks, an upgrade). A Red Sails tower that sees
   her calls the nearest pair (`answerTowerCalls`, as the Grey Court towers call patrols).
2. **Sturdier towers**: far towers take clearly longer than near ones; a two-gun tower should take a fleet a real fight
   (tune by playing: aim for 30–60 s against three upgraded ships, a near one-gun tower quick for a first boat with guns).
3. **Home after a sinking**: find and fix the blank home view Fighting 15 saw once after her helm ship sank (reproduce:
   `ready=grey-patrol-lone`, let her sink).
4. **Fight missions lead ashore** while a patrol, pair or tower is in sight (Fighting 15's Ask 3): the Missions card's
   first line is the fight, not fourth and faint.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes:
`ready=red-pair`, `ready=red-pair-lone`, `ready=tower-strong`. Pictures from the built game at 1440 × 900 in
`.context/fighting-16/`, opened. Memory and frames no worse. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result with the tuning as
played.
