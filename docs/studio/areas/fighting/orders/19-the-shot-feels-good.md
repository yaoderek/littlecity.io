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

## Result (2026-12-16, branch `studio/fighting/19-shot`, from 021f3132)

**Done.** Everything below was seen in the built game: `vite build`, preview on 5399, `tools/turn.sh gpu`, 1440 × 900
at 1x, seed 7. The scripts aim by moving the mouse and fire by clicking (`.context/fighting-19/shoot.mjs`, and
`reticle.mjs`, `trader.mjs`, `command.mjs`, `perf.mjs`). I opened every picture listed here.

**The shared effect pieces** (`src/life/lights/fighting/blast/hit.ts`, drawings in `hit.art.ts`). The kraken can use
these; they take the same `Fx` as `gun.show.ts`.
- `hitAt(fx, stage, x, y, z, { kill?, flesh?, ship? })` is the hit. It draws:
  - a cartoon star of light, eight uneven points in the lamp's yellow with a warm orange rim, square to the eye;
  - splinters (none with `flesh`);
  - a puff of powder smoke;
  - a shake of the struck ship;
  - a warm red "!" that pops up over the ship and drops away.

  With `kill`, everything is bigger, there is a second star, and three splashes go up round her.
- `splashAt(fx, stage, x, z, size)` is the big splash. A chunky column of white water jumps up, thin, then fattens and
  slumps. Its head is lumpy, fat drops fly off it, a round of foam spreads at its foot, and two rings run out from it.
- `thudAt(fx, x, y, z)` is a ball on land or on blocks: a small star, clods of earth and a puff of dust.
- `joltShip(stage, x, z, amp)` and `joltOf(stage, x, z, seconds, swell)` make the shake. A ship drawing adds `joltOf`
  to its swell. Today these drawings do it: the Grey Court, the Red Sails, the warship, the sloop, the hulk, her fleet
  (`ships/fleet.system.ts`), her first boat (`sea/boat.system.ts`) and the trader (`towns/towns.system.ts`).
- `warmHits(fx)` makes the drawings ready before the first shot.

**Where the hit, the splash and the thud are used.**
- Her gun's falls (`gun.show.ts`): the hit is drawn on the hull's side nearest where the ball fell. The rules now mark
  a fall `sank`.
- Her fleet's falls (`fleet.show.ts`). Its old pale flash is removed, because a foe's ball on her ships is now the
  duel's hit.
- A foe's falls on her ships (`duel.show.ts`). The ball that sinks her is a kill.

**The reticle** (`sea/start.ts` `drawAim`, `sea.css`).
- Where her aim lands there is a ring of 12 ticks round the shot's circle. Four ticks point in at a small centre ring.
  It is drawn in the game's ink over a pale halo.
- While the crew loads, the ticks fill one by one, clockwise from the far side. The newest tick is warm orange and bold
  for a moment, and the ticks still to load are faint.
- When it is loaded, one warm ring swells out once and the centre fills with the lamp's yellow.
- Past her reach it greys and is held at the reach (Fighting 17's hold stays).
- It is drawn wherever the aim lands, whatever moves the aim, so it works with Sea 27's plain mouse-look.

**Shoot anything.**
- **Her hand's balls hit any hull they touch.** That includes a town's trader. It also includes her own fleet's ships
  (`gun.rules.ts`, the duel's `hurtShip`), and the line "You hit your own ship!" is said.
- **Her fleet's own fire avoids friends.** This was my call. Her ships fire by themselves only at enemies. They never
  fire on her own ships, and they fire on a town's ship only when she picks it with T.
  - A foe claim may now say `town` (`foes.ts`, with `enemy(f)`).
  - A town's ship gets no act ring or "Fire", and no red dot on the chart. Her fleet's red rings show on it only when
    it is picked.
- **The trader** (`fighting/town-ships/`, its rules, drawing, lines, scene and test). Her drawing's place is told to the
  rules each frame (`traderAt`), and the rules claim her as a town's foe.
  - The first hit turns her town wary at once: its standing drops under 25, and "Haverstock turns wary of you: you
    fired on its ship" is said. It drifts back by itself, as standing does.
  - Three hits sink her. She lists and settles like any ship, wreckage floats, and her town's standing drops 20 more.
    "You sank Haverstock's ship. Its trader will not call for a long while" is said.
  - Her call is off and she is gone for 600 s of play.
- **A loaded gun's click fires first** (`start.ts` `helmClick`). Before, a click with the crosshair on the trader went
  to the town's tap and never fired. An unloaded gun's click goes to the tap as before.

**Command passes** (the director's addition; `duel.rules.ts`, `fighting/command/`).
- When her ship at the helm takes its last hit and a ship of hers is out with her within 40 columns, the nearest
  whole one takes command (`pass`). I picked nearest over strongest: it is the shortest move, and the same fight.
- The ship she left goes down where it was, as a ship of her fleet does, with wreckage. The fleet lays it out there
  (`fleet.rules.ts`). If it was the first boat, `boat.system.ts` draws it going down.
- The shell takes the pass the same frame: `voyage.takeHelm(ship, at)` takes the helm where that ship lies and keeps
  her way (a new optional `at` argument in `voyage.ts`).
- The line is "The Thunder sinks. You take the Golden Crown's helm". All nine languages are in `command.lines.ts`.
- Her fleet then follows the new ship. These were seen following the craft at the helm with no change: her T target,
  the mini-map, the keys line and the patrol card.
- Only when no ship is with her does today's rule apply: she sinks and is carried home. A pass the shell never takes
  sends her home after 2 s.

**Scenes** (each tested as the shell opens it)
- `?empire=new&ready=reticle`: the hulk 7 columns off her starboard bow. One ball is fired a little short as the page
  comes up, so the reload shows.
- `?empire=new&ready=shoot-trader`: her first boat at the helm off her pier with her gun fitted. Her town is written as
  friendly, and its cog comes in across her bow.
- `?empire=new&ready=command-passes`: the Grey Court patrol, with her frigate one hit from its last and a galleon and a
  frigate of hers with her.

**Pictures and sequences** (all in `.context/fighting-19/` of this worktree; `*-crop.png` is a sheet of each sequence)
- The reticle reloading: `reticle-reloading.png`, `reload-00…09.png` (about 3 s), `reload-crop.png`.
- Loaded: `reticle-loaded.png`, `ready-*.png`.
- A hit on a ship: `hit-00…11.png` (about 2.3 s), `hit-crop.png`. The ball flies, the star bursts on the hulk, the "!"
  stands over it, splinters fly and smoke rolls up.
- The big splash: `splash-00…11.png` (about 2.4 s), `splash-crop.png`, `splash-zoom.png`.
- A friendly cog hit: `trader-laid.png` (the reticle on the cog), `trader-shot-1-*.png` and `trader-shot-1-crop.png` (the
  hit and "Haverstock turns wary of you"), `trader-sunk-*.png` and `trader-sunk-crop.png` (the kill, the cog listing and
  under, wreckage).
- Command passes: `command-start.png`, `command-00…11.png`, `command-crop.png` and `command-05.png` (the line, the
  frigate going down, the galleon at the helm).
- Judged honestly:
  - The hit and the kill read well and are properly cartoon.
  - The reticle is clear on blue water but small at the gun's 1-column circle.
  - The splash is white on the mist's cream near the light's edge, so it reads less there than on blue water.

**Checks**
- vitest passed on these groups:
  - `fighting/duel`, `sea/acts`, `fighting/guns`, `fighting/target`, `fighting/town-ships`, `fighting/command`,
    `fighting/blast`: 16 files, 92 tests.
  - The fleet tests except the scene and sizing ones: 8 files, 39 tests. One of them, `fleet-hits`'s Red Sails test,
    is updated. It now asks that the pair fought: with command passing, nobody takes her cog's helm in that rules-only
    test, so the pair fights on to the cog's end.
  - `fighting/kraken`, `wreckage`, `foes-same`.
  - `fighting/foes`, `app/ready/scene.test.ts`, `src/i18n`, `tools/free-graph.test.ts`.
  - `src/empire/voyage`, `ui/lights/debug.test.ts`, `sea/fight-view`, `sea/her-pier`.
  - `towns/friendly.scene`, `towns/trader-home-berth`. The towns scene tests time out when run together under load;
    each passes alone.
- **Fails on the base as well:**
  - `towns/hail.test.ts` seed 1 ("expected 2 to be 4", the chapter). I checked it with the base sources.
  - `fleet.scene.test.ts` `fleet-fort` (Fighting 16's Ask 3).
- Typecheck is clean. eslint is clean on every changed file.
- The Free digest is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` after the work.
- **Frames and memory in a fight** (`grey-patrol` at the helm, 8 s sampled, two runs each):
  - This branch: median 16.7 ms, p95 33.4 ms, 417–418 frames; heap 1.9–2.6 GB.
  - Base: median 16.7 ms, p95 33.3–33.4 ms, 419–451 frames; heap 2.3–2.6 GB.
  - No worse. The heap swings with the Empire itself.
  - No new per-frame allocation in the shake or the town ships' telling. The reticle builds its path strings as the
    old circle did, with about twice the points.

**Not done, and judgement calls**
- **The view jumps when command passes.** Per the director's note, I did not touch the helm camera. The view snaps to
  the new ship, and Sea 27's glide must cover the moment `voyage.boat` changes craft.
- Other towns have no ships at sea in the Empire today besides the trader, so the trader is the only town ship. Her
  pier-side fishing boats are not targets.
- No sound (as ordered).
- The "!" pops on every hit, the kraken included, but splinters are left off its flesh. The kraken agent may want to
  call `hitAt` with `{ flesh: true }` from its own drawing, or `ship: false` to drop the "!".

**Files outside Fighting's folders** (small; owners named)
- Sea:
  - `sea/start.ts`: the reticle, the loaded click before the town's tap, and no town foe in the hull list.
  - `sea.css`.
  - `sea/acts/gun.rules.ts`: her own ships hit, and `sank` and `own` on a fall.
  - `gun.show.ts`: the hit, splash and thud at her falls, and the Fx cap from 48 to 96.
  - `gun.act.ts`: no ring on a town's ship.
  - `sea/boat.system.ts`: the shake, and the first boat going down after a pass.
  - `sea/chart/source.ts`: no red dot for a town's ship.
- Voyage: `empire/voyage/voyage.ts` (`takeHelm(on, at?)`).
- Ships: `ships/fleet.system.ts` (the shake).
- Towns: `towns/towns.system.ts` (`traderAt`, the shake, the trader sinking and hidden while gone).

**Asks**
1. **Sea 27:** when the craft at the helm changes mid-voyage (a command pass), glide the view from the old ship to the
   new one. It snaps today.
2. **Fighting 18 (kraken):** the hit is shared as `hitAt` in `fighting/blast/hit.ts`, and the big splash as `splashAt`
   there. The old small `splashAt` and `splintersAt` in `gun.show.ts` are unchanged.
3. **Director, for Derek:**
   - Is nearest the right heir, or should it be the strongest?
   - Should her fleet fire on a town's ship by itself once that town is wary? Today it does so only when she picks
     the ship with T.
   - The reticle's ring is the gun's 1-column circle; it could be drawn larger than the true spread if he wants it
     bolder.
