# 03c never stuck, on the new landing            (fix, small)
Model: Opus   Branch: studio/sea/03c-never-stuck-on-the-new-landing   From: lights/main with Platform 06 merged
Starts: now. Browser: no. About 40 turns.

## What the player gets
Leaving her own berth with the helm held hard over, she is never held against her own shore: she is
making way again within 6 seconds, on the landing every new Empire now gets.

## Why
Platform 06 moved every new Empire and every scene to landing 3 (a strand at the water; the berth on
seed 7 is now at about 62.3, 101.9, on the open western shore beside the pier). The trunk's test
`src/life/lights/sea/slide.test.ts` fails by a hair since: "W and D held from the berth … making way again
within 6 seconds" measures 6.17 s (she noses the shore at about 60.5, 100 from second 2 to second 8, then
slides off and circles). The test's other places, "the notch at (52.9, 87.6)" and Haverstock's (68, 136),
were found on landing 2 and may no longer be the places they name.

## Done when
- From the berth of a new Empire, W held with the helm hard to either side and let be: never held 6 seconds
  in a minute, on seeds 7, 1, 23 and 12. Mend it in the rule that is at fault, in this order of liking: the
  berth's heading lays her bow to open water (if `berthOf` points her along or at the shore); else the
  slide's ease for a steered boat. Do not loosen the 6 seconds, and do not skip her first seconds further.
- `slide.test.ts`'s places are places on landing 3: find the tightest notch near the home shore and the
  gap by Haverstock's pier as the sea now is (say how you found them), name them in the tests, keep the
  `it.todo` unless your change makes it true (then make it a test).
- An old save on landing 2 sails as before: the landing-2 fingerprints and every test under
  `src/empire/voyage` and `src/life/lights/sea` pass.
- Targeted tests (`src/empire/voyage`, `src/life/lights/sea`), typecheck and eslint on your files, the
  Free build line unchanged.

## Yours to touch
`src/life/lights/sea/slide.test.ts`; the slide in `src/empire/voyage/sailing.ts` and `berthOf` in
`src/empire/voyage/voyage.ts`, the smallest change that does it. Not `src/life/lights/sea/acts/**`
(Fighting 02b is drawing the gun there), not `src/world/big/**`, not `src/app/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. Sea 03's Result, "Never stuck" (`03-the-sea-seen.md`). Platform 06's Result,
the part on landing 3 (`docs/studio/areas/platform/orders/06-every-scene-on-a-sound-landing.md`).

## Result   (the builder fills this in, then stops)
