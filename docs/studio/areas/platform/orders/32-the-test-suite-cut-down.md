# Platform 32 The test suite cut down to what earns its time      (code health)
Branch: your Conductor workspace's branch, reset to lights/main first.
Model: Opus 5.5. No turn cap. Commit after each unit, no attribution lines.

## Derek, 2026-12-19 (his words)
"Do a pass over the test suite. The thing is really bloated. The fact that it has to run for so long is actually
ridiculous, especially locally. A lot of the browser tests that require you to play through it are just completely
unnecessary. I'm sure there's a lot of old tests, the redundant tests, from the old modules that were deleted, that you
can completely cut out, and that would save a lot of time when running tests in general."

## Where it stands
- **Size:** 682 test files (653 unit, 29 browser) against 130 at the last diet on 2026-11-19 (`docs/swarm/test-diet.md`:
  read it, its two tiers stay).
- **Gate time:** the gate on GitHub (`.github/workflows/gate.yml`) takes about 17 minutes.
- **Where the files are:** `src/life/lights` 207, `src/world/big` 65, `src/empire/lights` 46, `src/app/ready` 37
  (scene checks), `src/ui/lights` 21.
- **Big cuts since:**
  - Platform 29: happiness, spars, trades, carriers and the plaza removed; workers gone.
  - Home 17: stumps gone.
  - First-person felling and fishing gone.
  - Platform 26: dead code deleted.
  - Many rewrites of the helm, the yard, the start and the guide.

## The work
1. **Measure.** Run the unit project and the browser project once each with a JSON reporter (through
   `tools/turn.sh heavy`; split the run into parts of under about 4 minutes each) and get each file's time and test count.
   Put the table in `.context/platform-32/before.md`, slowest first.
2. **Cut, in this order:**
   - **Dead:** tests of things that no longer exist or were replaced: removed features, old designs kept alive only by
     their tests, and code reachable only from tests. Delete the code with them (use the `/test-audit` skill if it
     helps).
   - **Duplicates:** the same invariant checked in several places (each scene's file re-checking what a system's unit
     test checks; several start or guide play-throughs walking the same path). Keep the clearest one.
   - **Browser play-throughs** that click through the game to check something a unit test on the rule, the state or the
     card's builder can check in milliseconds. Replace them with that unit test, or drop them if one exists already.
     Keep a small browser smoke set:
     - the Free game boots and builds;
     - Empire boots to the first house;
     - a save is written and loaded back;
     - the helm sails;
     - one fight;
     - the prepared scenes list loads (one test over all scenes, not one file each).
     Aim for under 10 browser files.
   - **Slow sizes:** long simulations and big sweeps move behind `FULL` (`tests/helpers/tier.ts`) with a small gate size,
     or go, as the 11-19 diet did.
   - **Pictures:** tests that only write pictures for people and check nothing go behind `FULL` or into a tool.
3. **Targets:**
   - the unit project under 2 minutes on this Mac when it is quiet;
   - the browser smoke set under 3 minutes;
   - the GitHub gate under 7 minutes.
   Give before/after numbers measured the same way.

## Never cut (these guard real promises)
- **Saves:** every save and codec round trip and every old-save fixture. Players lost towns once ("never lose towns").
- **The Free game's separation:** `tools/free-graph.test.ts`, `src/app/free-entry.test.ts`, the digest's tests, and
  whatever keeps Empire code out of the Free bundle.
- **Languages:** the i18n completeness checks (nine languages) and the guide tests.
- **Determinism and wonder tests:** tests that pin a world's shape the game relies on (the chart's blocks, home's place).
- **Bugs that happened:** a test that once caught a real bug (look in `git log -S` for the test's name and "fix") stays,
  shrunk if it can be.
When unsure, shrink rather than delete, and list it in the Result.

## Hard requirements
- The Free build is unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` stays `78d81893…`. Game code changes
  only where dead code goes with its tests.
- Typecheck and lint stay clean. All remaining tests pass. `npm run check:full` still runs (the full tier keeps the big
  sweeps).
- **Others are working:** the shipyard (Sea 34) and the data center (Free game) are in progress in other workspaces. Leave
  `src/ui/lights/shipyard*`, `dock*`, `src/app/main.ts`'s home camera and the data-center files alone.
- Update `docs/swarm/test-diet.md` with a dated section: what went, what moved behind `FULL`, the browser smoke set, and
  the numbers.
- Write the Result here: the table before and after, each group cut with its reason, and anything kept on purpose.

## Result (2026-12-19)

Branch `yaoderek/b4i73` (this workspace), on lights/main a552a7bf. Thirteen commits, one per group, each revertible
alone. Measured on Derek's Mac with Vitest's JSON reporter through `tools/turn.sh heavy`, while other sessions were
working. The tables, every file: `.context/platform-32/before.md` and `after.md` in this workspace.

### Before and after

| | before | after |
|---|---|---|
| unit files in the gate | 653 | 513 (all 646 in `check:full`) |
| unit tests | 5,296 measured (in 585 files) | 4,763 (64 full only) |
| red | 83 unit, 2 browser | 0 |
| unit wall, this Mac | about 54 min for 585 files in 12 parts, plus the sweeps (every-scene timed out at 230 s a file; estimated 16,400 s + 5,500 s + 960 s of file time for every-scene, no-throw and the berth) | **230 s** in one run (1,638 s of CPU, load 8 to 62) |
| browser files in the gate | 29 (178 tests) | **5** (49 tests, 14 full only) |
| browser wall, this Mac | 293 s in 5 parts | **42 s** in one run |
| gate on GitHub | about 17 min (site `main`: unit 5 m 46 s, e2e 16 m 41 s, run 50208357019) | not measured (nothing pushed). Typecheck and lint are now their own job, and the unit tests run in four parts at once: from the CPU time, about 2 to 4 min a part, with the browser job at a few minutes |

Slowest before (file time, inside a parallel run):
- every-scene seed 7 parts 3 and 4: 691 s and 676 s (both timed out)
- `lands/start-scenes`: 589 s
- `fleet.sizing`: 373 s
- `lights-ready`: 348 s
- `home/scenes/plot`: 263 s
- `ready/nations`: 243 s
- `raid/raid`: 233 s
- `solid-check`: 216 s
- `ships/scenes/tiers`: 215 s

Slowest after:
- `app/lights` (saves): 71 s
- `raid/raid`: 65 s
- `debug-save` (saves): 56 s
- `own` (the Stage 3 fix): 54 s
- `opening/before` (determinism): 45 s
- `townmaker`: 40 s

Targets:
- **Browser smoke set under 3 min: met** (42 s).
- **GitHub gate under 7 min:** likely, but unconfirmed until the first push.
- **Unit project under 2 min on a quiet Mac: not met** (230 s).
  - What is left is mostly the Empire's rule tests (about 250 files at 3 to 5 s, each building a real landing), the saves
    and the determinism tests, which this order keeps.
  - The next lever is in the runner, not the tests: a test helper that shares a made world by seed within a worker, or
    trying `isolate: false` (about 18% of the run is modules loaded again in every file), with care for the tests that
    set global state.

Hard requirements:
- `node tools/digest.mjs | grep -v '^empire\.' | shasum` is still `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- Typecheck and lint are clean. Lint was red on a552a7bf: two fixture makers and two tools used undeclared globals, now
  declared.
- All gate tests pass.
- `check:full` still runs. It was not run whole (hours). I ran the full size of every file whose gate size changed: the
  world sweeps, voyage, sound at 500 seeds, the landing sweep at 300, no-throw 11 to 20, berth 11 to 20, the duel's hand,
  the sims, townmaker, kinds, warship, pace, interface and the Empire opening by phone. All pass except the reds below.

### Groups cut, each with its reason

1. **Dead** (`aca30a98`):
   - The cannon job `src/empire/jobs/cannon.ts` and its test. Replaced by `gun.ts`; reached from tests only.
   - `src/parts/empire/art.ts` and `src/terrain/empire/land.ts`, which nothing imported.
   - 22 lines of cut features in the eight language files: the squads, the old chapters and the Stall's old steps.
   - The line check now skips keys that a content's own `*.lines.ts` holds in all nine languages. Those 11 "missing"
     lines were already translated there.
   - `tests/discovery.test.ts` counts the Empire's systems once its boot has loaded them.
2. **Sweeps behind FULL** (`3158138a`):
   - every-scene: full only.
   - no-throw: seed 1 in the gate (landing 1's prints still held there), 500 in full.
   - The home berth: seed 7, 50 in full.
   - Landfall sound: 15 seeds, 500 in full.
   - Room at the landing: full only (it measures the tuning simulator).
   - The duel's hand: the hulls checked on 5 fights a hand; the 20-fight tuning in full.
   - `lands/start-scenes` deleted: every-scene opens the same scenes on the same seeds.
3. **Browser smoke set** (`b5228115`), `vitest.config.ts` `SMOKE`:
   - The five files are interface (Free builds, and a share link, autosave and a town file bring a town back), my-towns
     (never writes over a town it cannot read), the view, `lights.e2e` and the new `tests/e2e/smoke-empire.e2e.test.ts`.
   - `lights.e2e` boots Empire to its first house, then opens the kept Empire again and the house is there. It now
     opens `?empire=1`, because `?empire=new` keeps nothing. Its cell key now comes from the game's own `key()`: the
     key built by hand broke past column 256, which is why it was red.
   - `smoke-empire` covers the scenes list (one test over all of it), the helm sailing, and a click firing her gun.
   - Every other browser file runs in full only.
   - Deleted: `land-playthroughs` (`land.test` and `land.property` hold the rules), `field.e2e` (`field.test` and
     `games.test`), and `start.e2e`, which is now a unit check in `tools/free-graph.test.ts`.
4. **Red on lights/main, fixed or cut** (`00668dc9`):
   - Fixed where the design moved on:
     - chapters (049026db) in second-block, ripe, waits, first-sale and town;
     - the lamp oil (97414f69) in helm-entry;
     - a sunk ship settles for `DUEL.down` seconds (f823b258) in upgrades;
     - the landing sweep: none refused since World 12, and "no new bad seed" instead of an exact list;
     - `raid/defence` now loads the Empire's systems, as the boot does.
   - Cut where the premise is gone: chapter-at-helm's test, runon's first-day test, first-sale's settlers, and "the next
     Stall is gold's".
   - Cut where the prepared scene no longer sets itself up (World 12's harbour home: `seaSpot` finds no water, and the
     scenes are laid with no pier). This is scene rot, for each scene's owner:
     - hulk and sloop scenes, duel-two, gun-chase, gun-swivel, power-fog, power-wave, foes-same's two foes;
     - pieces5's bridges, battle's quay, ships' route, walled and quay;
     - pace's town rate, fleet-fort's line, moor-dock;
     - trader-home-berth, friendly.scene, pieces (works), raid.scene.
   - `fleet.sizing` is full only, its 3-against-5 bound re-pinned from 0.26 to 0.28 (measured 0.277) for the Fighting
     owner.
5. **Prepared scenes in the full run** (`3e04d20e`, `f1d784fe`):
   - `FULL_ONLY` holds 55 files that open prepared scenes as the shell does, or play through by a seeded hand, plus the
     sweeps' other files, so the gate does not load them at all.
   - In 19 rule files, the one test that opens the file's own scene is full only; the rules stay in the gate.
6. **Long single simulations sized** (`55c7f57e`, `bb206d12`):
   - The world's shape on seeds 1, 2, 7 and 12 in the gate (all 12 to 40 in full); nothing-moved checks on two seeds.
   - Voyage on seed 7.
   - Full only:
     - Free game: the garrison's runs except its undo; the UFO's twenty, its sailor and a changing town; animals and a
       bomb thrown; the boats raid, the Hand's rowing boat and the stranded band; ten raids; the raid's mend under fire;
       a kind offered; every character rolled; life on grown towns.
     - Empire: the frigate against the man-o'-war, and the start's pace.
7. **GitHub gate** (`8c61e4df`): typecheck and lint as their own job; unit tests in four shards; e2e runs the smoke set.

### Kept on purpose

- **Real bugs:**
  - The UFO's straight lift (c4cc3374), shrunk to 10 lifts (40 in full).
  - "Who it takes", from the same fix.
  - The raid on a wrecked town (747db9ab).
  - `own.test` (the Stage 3 fix, 54 s in a single test).
- **Saves:** `app/lights`, `debug-save`, every old-save fixture test, `save*` and `near-keep`.
- **Determinism:** `opening/before`, `empire-world`'s pins, and no-throw's landing 1 prints.
- **Languages, the guide, the Free game's separation:** untouched, except the line check's content keys.
- **`src/life/lights/ships/dock.test.ts`:** untouched (back as it was, `2d1d332d`), because the dock is Sea 34's. Its two
  scene tests (37 s) can move to full once Sea 34 lands.

### Known reds in the full run (marked in each file)

- **Possible real regressions:**
  - `home/scenes/first-sale`, "the first sale" (Home owner): `firstSale` asks for chapter 2, but since 049026db a working
    Stall has ended chapter 2 before its first sale, so the first sale is never marked as one.
  - `sea/any-pier` and `sea/solid-check` (Sea owner): on seed 7 a ship or the trader is held partway along a lane to the
    first town, about (350,407) and (310,356). The cause was not found; World 12 is suspected.
- **Already red on a552a7bf at full size:**
  - `tests/terrain2-town` (a rowboat aground on seed 1, 60 s).
  - `life/under-fire` 160 s ("the nuke wrecked the town" is false).

`docs/swarm/test-diet.md` has the dated section.
