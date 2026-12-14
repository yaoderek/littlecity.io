# 09b the stalls, second            (fix, by measure)
Model: Opus   Branch: studio/platform/09b-the-stalls-second   From: lights/main with 09 merged
Starts: when a browser is free. Browser: yes (short measured runs only). About 100 turns: stop at 130.

## What the player gets
The same as 09: no frame she can feel when a ship sets out, a scene opens, the first dawn comes or a hulk sinks.

## Done when
Read 09's Result first: what is mended, the numbers, the Traps. On seed 7 in the built game with `--vsync`, each
measured three times, the numbers in the Result. A commit after each line.
1. **A ship setting out under one frame** (no frame over 33 ms; 09 left 50, 33.3, 33.3): her way out planned over
   frames while she waits alongside (`src/life/ships/visit.ts`), or a search that stops once the nearest edge points
   are settled. Same answers: Free build's ship tests and the Free line hold.
2. **A scene opening**: the meshes in view built while the scene loads, not in its first frame (09: 250 to 333 ms).
   Say the first frame before and after; the loading may take longer.
3. **The first dawn and a hulk sinking**: a way to reach each quickly (a debug key, a scene, or `__lc`), then the
   measure; mend what is found, or name the cause and what would mend it.
4. **The helm checks**: `src/app/main.ts`'s two askers (`announce`, towns' `atHelm`) to `atHelm()`; the opening film
   still draws no horizon.
5. An edit with chains: what the 0.8 ms of the chains' dressing is spent on, in the Result; mend it if it is cheap.
6. Targeted tests for what you touch, typecheck and eslint on your files, the Free line unchanged.

## Yours to touch
As 09, and `src/life/ships/visit.ts`, the render's first build of a scene's meshes, the two askers in
`src/app/main.ts`, and whatever a scene for the dawn or the sinking needs in `src/app/ready/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. 09's Result and after-merge note.

## Not in this order
New drawing, new rules, any number the player meets.

## Result   (the builder fills this in, then stops)

### Done
All measured in the built game (`vite build --sourcemap`, `vite preview` on 5341), headless Chromium on Metal with
vsync, 1440×900 at 1x, seed 7, three runs each; the watcher is `.context/stalls/watch.mjs` (untracked).
- **A ship setting out (line 1):** her way out is planned while she waits alongside. `planDeparture` is now
  `runToEnd(departureSteps(...))`, a generator that yields after each graph search and each failed edge way
  (`src/rules/life/ship-routes.ts`); `visit.ts` keeps the steps on the ship (`wayOut`), one step a frame once
  her stay is over, and at the decision takes the plan worked ahead (or runs the rest at once if the field,
  mooring, visit or `cameFrom` changed; `setPhase` drops it on leaving `moored`). Same answers: a new test
  compares stepped plans (0, 1, 3, 100 steps) with `planDeparture` on 48 and 96 maps. `ready=trader`, a deal
  done: 3 runs, no frame of 30 ms or more after the opening (09: 50, 33.3, 33.3 ms). The decision took 0.0–0.1
  ms; the steps are 6–18 ms each, about 100 ms apart (the first the largest, 17.7 / 12.1 ms).
- **A scene opening (line 2):** `src/render/index.ts` builds the meshes in view under the loader: on a big map
  `started()` holds the loader until the first dressing has come (at most 2 s) and `drawSeen` builds it in 8 ms
  slices meanwhile. `ready=trader` first frame: before 283.3, 266.6, 283.3 ms; after 116.7, 116.7, 116.7 ms (the
  loader stays about 0.5 s longer). `empire=new` (the film) first frame after: 116.7 ms. The rest is life's
  first sync and update (people about 34 ms, dogs' mesh about 20, the town board's step about 21, harbour about
  14): what would mend it is those systems building their meshes a few a frame behind the held loader.
- **The first dawn (line 3):** `?empire=new&ready=first-dawn` (`src/app/ready/first-dawn.scene.ts`, from
  `night`: five spars fed, played on to 8 s before first light; test `first-dawn.test.ts`). 3 runs (100, 55, 55
  s): no frame of 30 ms or more after the opening; two cogs set out at about 31 s and 46 s, each on the plan
  worked ahead. One 50 ms frame at 100.5 s in the profiled run only, at the profile's stop (the measuring).
  Home 05d's 97 ms harbour step did not come back: it was the departure plan.
- **A hulk sinking (line 3):** `?empire=new&ready=hulk-sinks` (`src/app/ready/hulk-sinks.scene.ts`: the gun
  scene, the helm taken, the gun fired whenever it may, as a player's clicks). 3 runs: four shots, she sinks at
  15.6, 15.7, 15.3 s; no frame of 30 ms or more from the first shot to the end (24–30 s). Nothing to mend; the
  47–84 ms reported earlier did not come back (the first ball and splash now fall after the opening, whose
  frames are 233, 183 and 200 ms in these runs).
- **The helm checks (line 4):** `src/app/main.ts`'s towns' `announce` and towns' `atHelm` now ask `atHelm()`.
  The sea's own drawing still reads the job, so the film (which sets `atHelm()` with no helm job) draws no
  horizon: `pictures/09b-film-no-horizon.png`, 9 s into `empire=new&seed=7`. Nobody calls towns' `announce`
  today; during the film its line would go to a helm caption that is not up.
- **The chains' dressing (line 5):** `npm run perf:edit` (12 edits): `dressed` town 2.89 / 4.32, chains 3.79 /
  6.02 ms (median / worst), 0.9 ms over. Profiled over 40 edits (`--prof`), the rules' `see()` in `dressed`:
  chains 379 ms against the town's 121. The extra is three whole-town walks the Home rules make again at each
  dressing: `eaten` (src/empire/lights/home/goods.ts, a walk from every home's door; +76 ms), `playerContents`
  (home/discover.ts; +52) and `findLinks` (home/chains.ts, a walk from every source; +44). It grows with the
  houses (chains median 6.37 ms at 40 edits). Not cheap and not mine (Home's rules): what would mend it is
  keeping each walk's answer until the nav or the found places change.
- The Free line holds: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, after every change.

### Not done
- The opening's remaining 116.7 ms (life's first sync and update), see line 2.
- The chains' dressing, see line 5 (Home's files).

### Tests run
`src/rules/life/sea-graph.test.ts` (7, with the new stepped-plan test); `src/life/ships` with ship-routes,
berths, L32.stranded, waterway and sea-field (11 files, 87 passed, 1 skipped); `src/app/ready/scene.test.ts`
and `first-dawn.test.ts` (4); `src/ui/lights/towns.test.ts` and `src/life/lights/at-helm` (3 files, 12).
`tsc --noEmit` clean; eslint clean on every changed file.

### Traps
- The Empire loader went in frame 1, before the first dressing came (frame 2): a first-build budget keyed on
  "not shown yet" never applied. `started()` now waits for the first dressing on big maps (at most 2 s).
- A CPU profile swells frames (the opening 183 ms profiled, 116.7 plain): take the numbers from plain runs.
- The watcher resolves names through `dist/*.map`: build with `--sourcemap`.
- `ready=trader`: `towns.here()` is null for about 7 s after the page is up.
- In the gun scene the first shot or two may miss (`taken` stays 0): the sinking comes at the fourth shot.

### Asks
- Home: `eaten`, `playerContents` and `findLinks` walk the whole town at each dressing (line 5).
- Life: the first sync and update after the loader (people, dogs, the town board, harbour) is the opening's
  remaining frame; building those meshes a few a frame behind the held loader would mend it.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; Free's ship tests with `src/app/ready` (every-scene
included) and `src/render`: 66 files, 325 passed. Seen on the preview: `.context/director/d-first-dawn.png` (the
fire at dawn, no error). Cards written on the board: Home caches the town's three walks; Life builds systems' first
meshes a few a frame.
