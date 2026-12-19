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
