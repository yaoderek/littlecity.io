# Fighting 19 The shot feels good: a reticle that reloads, big hits, big splashes, shoot anything      (core)
Branch: `studio/fighting/19-shot`   Worktree: `prague/.context/wt-studio-fighting19`   From: lights/main (latest)   Port 5399.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Fighting 18 (the kraken rebuilt in
`src/life/lights/fighting/kraken/`: stay out of that folder; make your hit and splash effects a shared piece the kraken
can use, and say its name in the Result) and Platform 25 (garbage and uploads: keep your per-frame work allocation-free).
Never touch their worktrees.

## Derek, 2026-12-16 (his words)
"The cannonballs' visual landing area should be more obvious. Where it lands on a ship, it should be a big hit effect.
There should [always] be a hit effect. The landing area shouldn't just be a black circle; it should be a crosshair, an
area of impact. When it's reloading, it should show [segmented] lines, a line that's cut up, and it reloads: a cool
reload animation where the lines tick up, like tank games have on their crosshairs. Also make it so you can shoot all
ships, including other cogs, even friendly ones. You should be able to shoot anything. … First make these shooting
effects better, make hits landing better, make the splashes in the water bigger: more obvious, almost cartoon-like, the
fights." (On the new free-cursor movement of Fighting 17 he is undecided; leave it as it is.)

## What the player gets
1. **An impact reticle** where her ball will land, replacing the plain black ring: a crosshair (four ticks pointing inward
   round a small centre, the game's ink with a pale halo so it reads on water and land), sized to the shot's spread.
   When her gun is reloading, the reticle's ring is a **segmented ring that fills tick by tick** clockwise as the reload
   runs (tank-game style); full, it pulses once and the centre lights: ready. Out of range it greys and clamps (Fighting
   17's clamp stays).
2. **Big, cartoon hits**: every ball that strikes anything (a ship, a tower, the kraken, a wall, the land) shows a hit:
   a bright burst (star-shaped flash in the game's warm palette), flying splinters or chips, a puff of smoke, a short
   shake of the struck ship, and a hit pop (a small "!" or star over it). A hit on a ship always shows; never a silent
   hit. Kills bigger still.
3. **Big splashes**: a miss into water throws a tall, chunky, cartoon column of water with a white crown and rings that
   spread; visible from the helm at full range.
4. **Shoot anything**: her guns (and her fleet when she targets with T) can hit any ship: other towns' cogs and traders,
   friendly or not, her own fleet's ships not excepted if her ball lands on them (your call whether her fleet's own fire
   avoids friends: say it). Hitting a friendly town's ship has a consequence the player can understand (e.g. the town turns
   unfriendly for a while, a line says so); sinking one leaves wreckage like any ship.
5. Sound is not in Empire yet; nothing to add there.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `FIRST-PRINCIPLES.md` (the one blast), the Results of Fighting 14–17; the
gun and its aim (`src/life/lights/fighting/guns/`, `src/life/lights/sea/` helm aim, `src/empire/jobs/helm.ts`), the blast
(`src/life/lights/fighting/blast/`), the splashes and wakes (`src/life/boats/afloat.ts`), the towns' ships and traders.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Lines in nine languages. Scenes: `ready=reticle`
(her armed ship, a target in range, the reload visible) and `ready=shoot-trader` (a friendly town's cog in range). Pictures
and a short frame sequence (8–12 frames over ~1.5 s) from the built game at 1440 × 900 in `.context/fighting-19/`: the
reticle reloading, a hit on a ship, a big splash, a friendly cog hit; open each and judge by them. Frames and memory no
worse during a fight. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no
attribution. Write the Result.
