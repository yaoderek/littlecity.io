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

### Not done: stopped under the order's own clause (no code changed)
The failing test is left as it is. Neither mend the order allows does it in a small change; what is found and
what I would do follows. Measures: W held for 60 s from the berth, calm, "held" = the longest stretch after
the first 2 s making 1 column a second or less (the test's own measure), helm D (steer +1) / A (−1) / let be.

**What is at fault.** Not the slide. With the helm hard over she is never given to the slide (it leaves a
steered boat to her helm), so at a shore she pivots on the spot at the least turn (30° a second) with her bow
held off the shore by the brake, making almost no way, until her bow has swept round to open water. On
landing 3 that is 4 to 7 s on every seed tried, because every berth now lies close under a shore:
- seed 7, berth 62.3, 101.9, heading 67.5: D 6.17, A 0, let be 0 (the trunk's failure).
- seed 1, berth 69.2, 68.2, heading 0: D 4.97, A 5.00, let be 0.
- seed 23, berth 69.2, 67.3, heading 0: D 7.00, A 2.57, let be 0 (fails too).
- seed 12, berth 64.5, 61.2, heading 0: D 6.67, A 2.60, let be 0 (fails too).
Seeds 1, 23 and 12 berth in a narrow channel between home and a rock to the south-east, two columns off the
shore to the east; `berthOf` points them along it (heading 0, the first of many headings tied at 20 clear).

**The berth's heading alone (tried, measured, not enough).** Every heading in 22.5° steps was measured at each
berth. A good heading exists on each seed but with no common rule and margins under a second: "the middle of
the open water" gives 22.5 on seed 1 (D 7.17) and 45 on seed 23 (A 6.73), both failing. Seed 7 would pass at
135 (D 1.8, A 2.5). So no heading rule is a sound mend for the channel berths.

**The slide taking a steered boat (tried, works at the berths, breaks two things).** Letting a steered boat
slide on the side she is steered toward once she has been pressed against a shore 1.5 s (no fallback to the
other side or the dead end; about 8 lines in `sailing.ts`, a `pressed` counter in the slide's `Lean` and
`SLIDE.steered = 1.5`) holds her at most D 1.43, A 0 (seed 7), D 2.17, A 1.47 (seed 1), D 3.07, A 1.43
(seed 23), D 2.40, A 1.43 (seed 12). Without the 1.5 s wait it breaks "Sail there" to the beacon, the
lamp's-end hold and foundering (the courses' helmsman is steered too). With it, two things remain:
1. `src/empire/voyage/founder.test.ts`, "a cog / skiff is taken by her id and sails at her own top speed",
   fails (2.41 against 2.2). The test sails 60 s in a 0.8 wind, then measures her top speed in a calm; she
   enters the calm still carrying the following wind's 15% (2.37 at the switch). It passed before only because
   she was pressed at a shore by the seaway's end at that moment. Not my file.
2. A new stuck of its own: seed 23 from the berth pointed 292.5 with D held, she ends wedged at 70.2, 69.0,
   heading 122, for 52 s: her helm's turn is blocked, the old drop-back sets her way to 0 each tick and the way
   ahead lets her creep on again, a two-tick loop the pressed counter never outlasts. (Before: 5.87 s.)
Mending 2 needs a change to the blocked-turn drop-back (drop back only when the bow has no room ahead); tried
alone it makes seed 23 worse (48.6 s at 337.5), so it needs the two together and a wider sweep. That is the
"different rule for a steered boat" the order said to stop at.

**What I would do.** (a) Give the berth room on landing 3: `berthOf`, gated on `landing.wreck.tide` so landing
1 and 2 berths never move, should ask for open water over a wider arc and further (say 12 columns over 180°)
before taking a spot, so a channel berth is passed over; then lay her bow to the middle of that arc. That
mends seeds 1, 23 and 12 at the root (the boat's first seconds are in open water) and leaves the sailing rule
alone. It moves the home's lit-water source on landing 3 only, so the scenes built on landing 3 that read the
berth (`sea/scenes.ts`, `lights-ready.ts`, `driftwood.scene.ts`, `chain-off.scene.ts`) must be rechecked,
which is outside this order's files. (b) Separately, a card for a steered boat at a shore: the slide on the
asked side after a short press, with the drop-back mended, and `founder.test.ts` measuring her top speed only
after a calm second.

**The test's places** ("the notch at 52.9, 87.6" and Haverstock's 68, 136) were not re-found: stopped first.
On landing 3 seed 7's home shore runs north-south at x 64 to 66 beside the berth, with a notch at about
57 to 62, 96 to 99 (where she noses in with D held); that is where the notch test should move.

**Landing 2:** unchanged (no code changed). The Free build line: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

**Tests run:** `src/life/lights/sea/slide.test.ts` alone on the trunk: 1 failed, 3 passed, 1 todo. With the
steered slide tried: `src/empire/voyage` and `src/life/lights/sea`, 14 files, 2 failed, 98 passed, 1 todo
(the two founder top-speed tests); without the 1.5 s wait, 3 failed (founder, "Sail there", lamp's end).
Typecheck and eslint not run (nothing changed).

**Asks:** the director to choose (a) or (b) above; whoever owns `founder.test.ts` to measure top speed after
her wind-born way has died.

## Director's notes (2026-12-13, after the merge)
- Stopped rightly, with the measurements. Ruled: (a). A berth in a channel two columns under a shore is a
  bad berth whatever the sailing rule does; the boat should lie with her bow to open water and room either
  side. The sailing rule is not touched: (b) broke three things and made a new 52 s wedge.
- Order 03d, a berth with sea room, takes it, with the scene files that read the berth.
- `founder.test.ts` measuring top speed while she still carries the wind's 15% is a trap, noted for whoever
  next touches the slide; no order.
