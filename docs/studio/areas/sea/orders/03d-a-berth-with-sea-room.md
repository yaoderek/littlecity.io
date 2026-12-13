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
