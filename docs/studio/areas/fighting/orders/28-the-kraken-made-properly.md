# Fighting 28 The kraken made properly      (core)
It takes the place of Fighting 20 (never begun). Read that order for the look and Fighting 23's Result for the fair rules.

## Derek
2026-12-17: "The kraken is still really low quality. The textures are very jank. The ideas are good, but it's really janky in
execution. It doesn't look smooth. It doesn't look like an actual thing. It looks very stiff and non-dynamic, very low quality."
2026-12-23: do "the kraken properly".

## What is wrong today (the director, `ready=kraken` at the new view)
The mantle is a flat brown cone in a few facets with stray ink dashes on it; the fins are two flat plates; the eyes are small, oddly
stacked and look at nothing; the arms stand out of the water as separate short stubs with blunt cut ends, not as limbs of one body.

## What the player gets
1. **One creature.** You see that the arms belong to the head: thick roots run from it under the water (a dark shape under the
   surface), and rise where they surface. Smooth tapering tubes, suckers in two neat rows under, no facets, one clean outline.
2. **Alive.** Arms move all the time in waves from root to tip, with follow-through; wind up before a blow and land with weight; the water
   answers (rings, foam, drips). Nothing snaps between poses. A hit ripples along the arm.
3. **A face to be afraid of.** A smooth mantle that breathes, big eyes with lids and pupils that follow her ship, a beak in the ring of
   arms. It rears up, sinks and glares.
4. **Damage shows** on the skin; a severed arm writhes as it sinks; its death is worth watching.
5. **A better fight, not only a better look.** Keep the five warned attacks and the parts, but play them: each must be readable from the
   new view, dodged by plain sailing (W, S, A, D), and give an opening to shoot. Derek has also said that a lone kraken, beaten in about a
   minute, is too easy: make it a real fight of two to three minutes for a fit fleet, with a turn half way. Its numbers are yours alone
   (Fighting 29 leaves the kraken to you). The rests between krakens and the safe home waters (Fighting 23) stay.

## Yours
`src/life/lights/fighting/kraken/**`. Scenes `kraken`, `kraken-head`, `kraken-grab`, `kraken-fleet`, `kraken-won`, `kraken-spear` keep opening.
Judge the motion by sequences at real speed beside the Free game's best animated things. Do not report until you would show it to a
stranger as the game's best moment.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
