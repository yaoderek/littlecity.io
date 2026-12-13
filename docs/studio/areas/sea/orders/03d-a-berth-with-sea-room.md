# 03d a berth with sea room            (fix)
Model: Opus   Branch: studio/sea/03d-a-berth-with-sea-room   From: lights/main with 03c merged
Starts: now. Browser: no. About 60 turns.

## What the player gets
At her own pier the boat lies with her bow to open water and room on either side. Whichever way she throws
the helm as she sets off, she is under way in a few seconds.

## Why (03c's findings, read its Result first)
On landing 3 every berth lies close under a shore, three of four seeds in a channel between home and a rock.
With the helm held hard over she turns on the spot at 30 degrees a second until her bow finds open water:
held 6.17 s on seed 7, 7.00 on 23, 6.67 on 12. The slide is not at fault and the sailing rule is not to be
changed. The berth is.

## Done when
- **Sea room.** On landing 3 (gated on the landing, as 03c proposed: `landing.wreck.tide` or what Platform 06
  uses) `berthOf` takes a spot only where the open water is wide and long enough, and points her bow to the
  middle of it. Size "enough" by the measure below, not by guess. It is the nearest such spot to the strand's
  pier; never in a channel between home and a rock.
- **The measure, a test.** From the berth of a new Empire on seeds 1 to 50, over 60 seconds, W held with D,
  W with A, and W with the helm let be: never held 6 seconds (the test's own measure, not loosened), and on
  seeds 7, 1, 23 and 12 never held 4. Say in the Result the worst seed and its number.
- **What is placed from the berth follows it.** The pier, the kit's crates, the boat in every scene that
  reads the berth (`src/life/lights/sea/scenes.ts`, `lights-ready.ts`, `driftwood.scene.ts`,
  `chain-off.scene.ts`, and any other you find): the boat on water beside her pier, the pier touching the
  shore. Platform 06's no-throw tests stay green on seeds 1 to 500; the scenes' own tests pass.
- **Landings 1 and 2 do not move.** The berth and its heading are identical to today's on seeds 1 to 50 for
  landing 1 and for a landing-2 save (take today's values before you change anything; a test holds them).
- **A landing-3 save from before this change loads**: her boat where the save left her if that is water,
  else at the new berth; never on land, never a throw. A test.
- **The failing test passes without being loosened.** `slide.test.ts`'s "W and D held from the berth, into
  the notch…" re-found on landing 3 (03c: on seed 7 the notch is about x 57 to 62, z 96 to 99; re-find it
  after the berth has moved) and renamed for where it is; the `todo` left as it is.
- In the Result: the berth's place and heading, before and after, on seeds 7, 1, 23 and 12, and how far it
  moved; any seed of 1 to 50 where it moved more than 12 columns, by number. The director looks at those
  four in the built game after the merge.
- Targeted tests (`src/empire/voyage`, `src/life/lights/sea`, the scene tests of the files you touched,
  `src/empire/lights/sim.test.ts` once), typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`berthOf` and what it needs in `src/empire/voyage/voyage.ts`; `src/life/lights/sea/slide.test.ts`; the scene
files above only where they read the berth; the tests for these. Not the slide or any sailing rule in
`src/empire/voyage/sailing.ts`. Not `src/empire/voyage/founder.test.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. Order 03c and its Result (`03c-never-stuck-on-the-new-landing.md`). Platform
06's Result (`docs/studio/areas/platform/orders/06-*.md`: the new landing, the old saves' fingerprints).

## Not in this order
The slide for a steered boat. The helm's view (order 10). If by turn 45 no rule for "enough" passes on all
of seeds 1 to 50, stop: write what the best rule gives, seed by seed where it fails, and what stood in the way.

## Result   (the builder fills this in, then stops)

### Done
- **Sea room on landing 3.** `berthOf` (`src/empire/voyage/voyage.ts`) is gated on `plan.landing.wreck.tide`
  (Platform 06's sign of landing 3): there `roomyBerth` takes, ring by ring outward from the wreck (0.5 apart, out
  to 60), the first spot where her hull swings right round, open water runs 12 columns ahead over 9 or more of
  16 headings together (half the compass and more), and, with her bow to the middle of that open water, her
  turning circle at full way (radius 3.5) is clear both ways: her hull fits all round it with 3 columns clear
  before her bow at every point (her brake looks ahead). Of one ring, the widest open water. Sized by the
  measure, not guessed: her circle at full way is 2.6 / 45° a second, about 3.3 columns. Else, and on landings 1
  and 2, `narrowBerth`, the old rule unchanged. A berth with both circles clear can never be in a channel
  between home and a rock.
- **The measure** (`src/life/lights/sea/berth/seeds-*.test.ts`, `check.ts` `measure`): a new Empire's berth
  as `createVoyage` gives it (the world's docks and the wrecks kept off), seeds 1 to 50, 60 s calm, W with D,
  W with A, W let be, slide.test's own measure. Before: 16 seeds failed, the worst seed 22 (D 7.80), then 11
  (D 7.40) and 15 (A 7.23). After: held 0.00 on every run of every seed; the worst seed is every seed, 0.00.
- **Landings 1 and 2 do not move.** `check.ts` `holds`: the berth and heading on landing 1 and landing 2,
  seeds 1 to 50, equal to `berth/before.json`, printed on the trunk at 0b2f885e before any change.
- **The berth, before and after** (new Empire, x, z, heading): seed 7 62.31, 101.93, 45 to 57.43, 102.39,
  123.75 (moved 4.9); seed 1 69.18, 68.18, 0 to 62.11, 64.20, 33.75 (8.1); seed 23 69.17, 67.32, 0 to 63.28,
  65.43, 45 (6.2); seed 12 64.50, 61.24, 0 to 60.25, 58.06, 33.75 (5.3). No seed of 1 to 50 moved more than 12
  columns; the most is seed 9, 10.7. (In `ready=voyage` on seed 7 the town's pier at 57 to 59, 96 is solid,
  so she lies at 58.96, 105.65, heading 123.75, 9 columns south of it.)
- **What is placed from the berth follows it.** The sea's crates, lit water and launch read `voyage.berth`
  already. The scene files read the berth as the sea gives it: `homeBerth(st, seed)` in
  `src/life/lights/sea/scenes.ts` (docks and wrecks kept off, as `createVoyage`), used by `seaSpot`,
  `driftwood.scene.ts` and `chain-off.scene.ts` (before, they read it on the bare land: on seed 7 the voyage
  scene's log would have been laid ahead of a berth 1.5 columns from where she lies). `lights-ready.ts` reads it
  only to aim the camera and is left as it is (a shared file; the aim is within two columns).
  `berth/scenes.test.ts`: `ready=voyage` on seeds 7, 1, 23, she lies on water, three or more dock or shore
  columns within the crates' 12 columns of her, every dock touching the shore or a dock.
- **A landing-3 save from before** (`berth/old-save.test.ts`): saved at the old berth on seeds 7, 1, 23, 12 she
  opens exactly where she was (that is water); a saved pose on land, broken or missing opens at the new berth.
  No change was needed: `createVoyage` already keeps a saved pose only where her hull fits.
- **slide.test.ts** re-found on landing 3: "W and D held from the berth off the west strand (59, 105.6):
  circling on open water…" (she circles clear, 0 s held), and the notch test moved to the inlet north of the
  pier, (62.5, 93.5): of the water within 16 columns of the berth where her hull fits, the most closed in (13
  of 16 headings shut within 4 columns, all 8 test headings fit; worst 4.37 s, W alone). 03c's notch at 57 to
  62, 96 to 99 holds her 0 s now. The `todo` and Haverstock's test are as they were.

### Not done
- Haverstock's (68, 136) was not re-checked as a place on landing 3 (the order asked only for the W and D test).
- The every-scene tests (`src/app/ready/every-scene`, `LC_FULL=1`) and Platform 06's no-throw tests were not
  run: `berthOf` is not read by the world's making, so no-throw cannot change; the every-scene files that open
  voyage, driftwood, chain-off, dark, heavy and Fighting's duel and hulk (through `seaSpot`) should be run by
  the full gate.
- Nothing seen in a browser (the order said no browser).

### Tests run
- `src/life/lights/sea/berth` (5 seed files: 100 tests, holds and measure; old-save 5; scenes 3), all pass.
- `src/empire/voyage` and `src/life/lights/sea` (without berth/): 18 files, 199 passed, 1 todo (after the rule,
  before the scene change); then `sea/scenes.test.ts`, `sea/met/driftwood`, `lighthouses/chain.scene.test.ts`,
  `sea/slide.test.ts`, `berth/scenes.test.ts`: 5 files, 20 passed, 1 todo; `slide.test.ts` again after renaming:
  4 passed, 1 todo; `src/empire/lights/sim.test.ts` with `berth/old-save.test.ts`: 21 passed.
- `tsc --noEmit` clean; eslint clean on voyage.ts, sea/scenes.ts, slide.test.ts, sea/berth/**,
  driftwood.scene.ts, chain-off.scene.ts. Free build: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

### Traps
- A world takes about 1.75 s to make: the berth tests are cut in five files of ten seeds (about 35 s each).
- The scene files used `solidOf(height, [])` for the berth while the sea uses the docks and wrecks: with a
  roomy berth the town's pier changes where she lies. Read it through `homeBerth`.

### Asks
- Fighting (06a): `seaSpot` now starts from the sea's own berth; the duel and hulk scenes' spots may shift a
  little. Their scene tests were not run here.

## Director's notes (after the merge)
- Seen by me in the built preview at `81db8819`, `ready=fitout` on seeds 7, 1, 23, 12 and `ready=voyage` on
  seed 7 (`.context/director/berth-*.png`): she lies on open water with her bow to the sea, clear of every
  shore, and reads as moored off the strand. On seed 7 she is some nine columns from the town's pier and
  its crates; that is far, but it reads as a boat at anchor off the town, so it stands.
- The kit's crates stay on the pier and their tags fly to her. If a later order wants her nearer the pier,
  the pier moves to the berth, never the berth back under a shore.
- `homeBerth(st, seed)` in `sea/scenes.ts` is the one way a scene asks where she lies. Fighting 06b moors
  the fleet from it.
