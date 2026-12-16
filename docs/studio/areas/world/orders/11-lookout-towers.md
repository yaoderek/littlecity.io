# World 11 Lookout towers on the peaks      (core)
Branch: `studio/world/11-towers`   Worktree: `prague/.context/wt-studio-world11`   From: lights/main (latest)   Port 5396.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Fighting 14 (the kraken: sea fight
code) and Platform 21 (terrain streaming). Never touch their worktrees; keep shared fight code edits small and say them.

## Derek, 2026-12-16 (his words)
"Even just small things, like small lookout towers in the mountains that you have to go defeat. You should always be on
edge, fighting and exploring … always having fun." And: "the same progression mechanics we refined in the early game"
throughout exploration (Missions and their tuckable hints, the tutorial hand, unlock moments, gold and blocks).

## What the player gets
1. **Lookout towers** on World 10's named peaks and passes (`PEAKS`, `PASSES` in `src/world/big/geography/chains.ts`) and
   on a few headlands over the sea lanes: small stone watchtowers in the game's block manner (built with the same pieces
   as the wonders and places, so the one blast breaks them), each with a beacon brazier and one or two guns, held by the
   region's people (the Red Sails' red, the Grey Court's grey; your design per region). Many, so the sea is never empty:
   a tower in sight of most routes between regions.
2. **They watch**: when her ship comes within their sight, the brazier flares and a "!" shows (the guns' one-time "!" of
   World 08), their guns turn and fire at her (the wonder guns' rules: `src/life/lights/fighting/wonder-guns/`), and a
   tower that has seen her may call the nearest enemy ship (if any exists: today's sloops; the Grey Court navy is a later
   order: leave a clean hook).
3. **She takes them**: cannon fire breaks the tower (the blast); its guns silenced and its brazier out, it is hers:
   "Tower taken", its light clears the mist round it a little (a small lit circle: a foothold, not buildable unless your
   reading of the rules says otherwise), its stores float out as pickups (gold and Blocks). The map marks taken towers.
4. **Progression**: the first tower she sees brings a Mission "Take the lookout tower" with its tuckable hint and the hand
   on the tower the first time; taking towers counts toward something she wants (your design: e.g. every third tower
   taken a reward, or each region's towers taken opens its wonder's approach). Rewards in gold and Blocks.
5. Old saves need not be kept; must open without throwing. Speed: the towers stream like any district; no frame cost
   when far.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `FIRST-PRINCIPLES.md`; World 10's Result; the wonder guns and places
(`src/life/lights/fighting/wonder-guns/`, `src/world/big/regions/`, `src/world/big/places.ts`); Fighting 13's pins and
conquest; the Missions (`src/ui/lights/guide/todo.ts`).

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes:
`ready=tower` (her armed ship in sight of a tower on a peak) and `ready=tower-taken`. Pictures from the built game at
1440 × 900 in `.context/world-11/`: the chart with towers marked, a tower on its peak from the helm, firing, broken, taken.
Open each. Memory and sailing frames no worse (`tools/page-memory.mjs`, `tools/empire-speed.mjs`). Targeted tests;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result.

---

## Result (2026-12-16, branch `studio/world/11-towers`)

### What the game now does
- **34 lookout towers** (`src/world/big/towers.ts` TOWERS, set by hand): 13 on the seaward shoulders of the named peaks and
  passes (Greycrown, the Hangman, Babel Horn, the Thorn, Iron Head, Strand Fell, the Strand Pass, Wing Peak, the Court
  Tower, Wreckwatch, Wreck Neck, Oakcrown, the Needle; the Crag Gap, the Reach Saddle, the Iron Gate and the Court Pass
  share a neighbour's tower), 21 on headlands over the sea lanes, every region but the near sea. 18 the Grey Court's
  (north and east, cold stone, slate banner with a white tower), 16 the Red Sails' (west and south, warm stone, their
  striped banner). The near regions' (Greenwood, Drowned Reach, West Shallows: 7) have one gun, the rest two. Foot heights
  3 to 11 levels. `stampTowers` lays each on its ground after the places (pad levelled, pieces lifted, numbered on); they
  are places of the chart (kind `lookout`, region `lookout`), so the relay lays a taken one without guns and moves its
  light. `outerHash` folds the table in.
- **The look** (`src/life/lights/places/lookout/lookout.place.ts`): a tall round tower of 5 storeys with a stretch of
  wall either side of its foot (so the game draws it as a crenellated castle turret), and 1 or 2 two-storey gun bastions
  on its seaward side, each with a cannon of blocks. Blasts break it like any block.
- **Hittable from the water**: siting was searched against the real arc (`shotOf`) on the laid world: from at least 4
  (most 10-48) open-water spots within her reach, her ball comes down on the tower or the rock under it. Tower guns'
  hull is 1.4 (a tower is three columns across), not a wonder gun's 0.6.
- **The watch** (`src/life/lights/fighting/towers/towers.rules.ts`): a standing tower sees her within 36 columns (its
  guns' sight; a wonder gun's is 22): it is `seen` for good, its brazier flares (eased, twice as tall, a warm glow), its
  guns turn to her and the pins show their one-time "!" at that distance, and it **calls**. Its guns fire at 18 (hers
  reach 15: she must close under fire).
- **She takes them**: guns found and none standing → "Tower taken" (the helm's caption), brazier out, their banner comes
  down and hers goes up, its place done, its water lit (sea light `place:<id>`, 18 columns, a wider one kept), its stores
  float out (60 gold, 8 Blocks) beside each gun's wreckage (50 + 6 each). **Every third tower** taken, the watch's pay
  chest floats out too (300 gold, 24 Blocks) with "Three towers taken: the watch's pay chest floats out."
- **Progression**: the first sighting says the hint once on the passing line ("A lookout tower has seen you! Blast its
  guns to take it."), the guide's hand points at the tower for 14 s (from below when it is near the screen's top), and
  the Missions get "Take the lookout tower", then "Take lookout towers (n of 3 for a pay chest)", at the nearest tower
  that has seen her (through Platform 13's `addTodos`; a show's row now keeps the last line of the Missions, as the
  town in sight's does). Her map marks a tower once it has seen her: red dot and its people's name, gold once taken.
- **Speed**: towers' beacons and banners are drawn only within 140 columns of the view; a far tower's guns are not foes
  at all (no claim) till a ship of hers is within its sight + 12.

### Scenes (`src/life/lights/fighting/towers/`)
- `?empire=new&ready=tower`: her galleon and two cogs 24 columns off the Needle's tower (Red Sails, two guns, foot 11
  levels up the tallest stack), inside its sight: brazier flared, pins with "!", hint, hand, mission.
- `?empire=new&ready=tower-taken`: the same tower already hers (no guns, her flag, water lit, gold dot on the map).
Both tested as the shell opens them (`towers.test.ts`).

### Pictures (built game, 1440 × 900, `prague/.context/world-11/`)
`chart-towers.png` (the whole chart, towers as red and slate diamonds; `node tools/chart-look.mjs --quick` now marks
them), `tower-helm.png` (the tower on its peak from the helm: hint, hand, pins), `tower-firing.png` (closer: its two
guns' rings on her ship, smoke on the bastions), `tower-broken.png` (bastions in rubble, her banner going up, wreckage at
its foot), `tower-taken-said.png` ("Tower taken"), `tower-taken-live.png`, `tower-map.png` (gold dot, "Red Sails
lookout"), `tower-taken-helm.png`, `tower-taken-map.png`, `tower-missions.png` (the Missions' row). Honest reading: the
tower reads well up close (crenellated turret, tripod brazier, banner, bastions); at the helm's usual zoom it sits near
the top of the frame and is small, and the brazier's flames are only a few pixels: the flare reads mostly as its warm
glow. With a galleon and two cogs a two-gun tower fell in about 6 s at 12 columns: perhaps easy (Asks 5).

### Numbers (built, `--quality 0`, same machine back to back; base = `a4d56c34` from `git archive`)
| | open-sea first frame | js life | heap | colossus first frame | js life | heap |
|---|---|---|---|---|---|---|
| base | 3.87 s | 2.8 ms | 249 MB | 4.18 s | 2.1 ms | 301 MB |
| towers (before the far guns slept) | 5.03 / 4.28 s | 3.7 / 3.7 ms | 249 MB | 4.37 / 4.54 s | 2.3 / 3.6 ms | 304 MB |
| towers (final) | 4.39 s | 2.9 ms | 250 MB | 4.30 s | 1.7 ms | 304 MB |
Steady median 16.7 ms everywhere. The first version's +0.9 ms of life a frame was 62 more armed foes listed every
tick; claiming a tower's guns only near her took it back. First-frame times swing ±0.6 s between runs on the shared Mac;
start does a little more (34 stamps, 4 recipes). `tools/page-memory.mjs` not run (empire-speed's `--memory` taken
instead: heap within 3 MB). Free digest `78d81893…` unchanged.

### Tests run (pass)
`src/life/lights/fighting/towers` (laid with guns, hittable, spacing, watch/call/take/stores/light/place done, chest,
broken bag, nine languages, both scenes), `wonder-guns`, `pins`, `conquest`, `places/places.test.ts`,
`places/scenes.test.ts`, `world/big/regions`, `save-before-09`, `save-shape5`, `no-throw/001-010`,
`opening/before`, `near-keep`, `empire-world`, `ui/lights/guide/todo.test.ts`, `towns-todo.test.ts`,
`tools/free-graph.test.ts`; typecheck; eslint on every changed file. No fingerprint re-taken.

### Not done
- **The call is a hook only**: `answerTowerCalls(ctx, fn)` hands every call (tower, people, where she is) to whoever
  answers; nothing answers yet. Today's sloops cannot be sent: their home water is fixed when they are placed.
- **The hint is not the guide's tuckable note**: it is a passing line, and the hand is drawn by the towers' show (the
  guide's classes; its glove SVG repeated, as life may not import ui). A guide step would need tower facts in the
  guide's Facts (Asks 2).
- No tower sound (the bell is the conquest's, private to its show).
- Taken towers' bastions, their cannons gone, are drawn with caps (one a pyramid roof): fine, but not chosen.

### Traps
- A tower's place marks from `towersOn()` carry the recipe's heights (no ground known): read the world for where it
  stands (the show scans the column for its top tower piece).
- Two towers can see her at once (the Needle's and the Stacks' north one in the scene's water): the Missions point at the
  nearest seen.
- Mouse movement at the helm turns the view: a script aiming at a pin must re-read the pin after each move.
- `src/app/ready/work.test.ts` (bread lane on screen) fails on this branch with the towers' stamp switched off too: not
  this order's. `ready=works` and the nations' `redsails` scene tests ran past their 120 s under load.

### Shared code touched (small, said)
`wonder-guns.rules.ts` (boxes may carry their own sight and gun hull; a lookout's guns are claimed only near her),
`wonder-guns.show.ts` and `pins` (turn and "!" at a gun's own sight), `places.rules.ts` (`all()` lists the towers),
`places/marks.show.ts` (towers on her map), `ui/lights/guide/todo.ts` (a show's row keeps the last line),
`world/big/empire-world.ts` and `relay.ts` (stamp, hash), two places tests (count the region places apart).

### Asks
1. Fighting (or the Grey Court navy's order): answer `answerTowerCalls`; for today's sloops a `wake(id, near)` that
   sends a placed sloop toward a call would make the towers' calls bite.
2. Slice/Home: if the tower hint should be the guide's own tuckable note, a guide step reading a `towers` fact (seen, not
   taken) pointing at `at`; the show's hand would then go.
3. At merge: every kept Empire's outer sea is laid anew (the outer hash folds the towers in).
4. Director/Derek: 34 towers, one or two guns each, sight 36, reach 18; say if the sea should be busier or quieter.
5. Tuning: a galleon with two cogs takes a two-gun tower in seconds; more guns or a sturdier tower for the far regions
   if Derek finds it too easy.
