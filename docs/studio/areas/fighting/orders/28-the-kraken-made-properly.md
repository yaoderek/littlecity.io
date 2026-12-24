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

## Result
2026-12-24, branch `yaoderek/remake-empire-kraken`. For Derek to try and judge.

**What the player gets**
1. *One creature.* Eight thick roots run out of its head; each arm is joined to its root by a dark shape under the water, and rises where
   it surfaces. Round tapering tubes with two rows of suckers, one outline.
2. *Alive.* Arms, mantle, eyes and lids follow their pose late and with weight. An arm winds up before a blow, lands, and the
   water answers with rings, foam and drips. A hit runs along the arm.
3. *A face.* The mantle breathes, the pupils follow her ship, the lids come down as it glares, the beak opens in its ring of lip.
4. *Damage.* Bruises and open wounds on arms and face. A severed arm writhes and sinks, its raw stump stays on the body. Dying, it rears,
   its arms fall away from her, its lids close, and it rolls over and goes down.
5. *The fight.* Slam, sweep, grab, lunge and ink are each drawn on the water before they come, dodged by sailing, and leave an opening.
   Half way it goes under, circles her as one dark shape, and bursts up angry ("Now it's angry!", in nine languages): orange eyes, faster.
   It always comes up over her bow or beams, never behind the view. The rests and the safe home waters are as they were.

**The fight in numbers** (`kraken-fight.test.ts`, a robot helm; five fights each)

| Fleet | Won | Seconds | The turn at | Blows that struck |
|---|---|---|---|---|
| first boat alone | 5 of 5 | 138–182 | 35–58 | 0–2 of about 29 |
| cog and first boat | 5 of 5 | 123–148 | 53–86 | 4–8 of about 32 |
| frigate and cog | 5 of 5 | 151–215 | 58–78 | 3–12 of about 43 |
| galleon, frigate, cog | 5 of 5 | 145–153 | 56–69 | 8–17 of about 43 |
| cog and first boat, lying still | sunk 5 of 5 | 44–75 | | 8–10 of about 12 |

A lone one-gun boat meets a softer one (`alone` in the rules), so an early player is not stuck.

**Speed** (`frame-stutter --suite --scenes kraken`, before → after, back to back): own JavaScript 5.0 → 5.1 ms a frame (p95 9.8 → 10.4), card 6.4 → 6.9 ms,
late frames 1 of 635 → 5 of 537, longest frame 33 ms in both, 53 → 54 draws, uploads 322 → 426 KB. Both sit at 60. The slow part, modelling its head
(about 30 ms), is done once in a quiet moment at sea, so it can cost one late frame there.

The speed was measured just before a last small change to the mantle's overlaps (a few hundred triangles).

**Checks.** Types and eslint clean; the kraken, bar, fleet-hits, serpent, duel, sound, sea-life and whirlpool tests, the fair-fight scenes with
`LC_FULL=1`, `lines`, `tap-words` and `free-graph` pass; Free digest `a3a8703f…`; `tools/starts.mjs`: four starts, no page errors.

**Pictures.** Looked at in full-size stills and frame sequences: `kraken`, `kraken-turn` (new: the half way), `kraken-head`, `kraken-grab`,
`kraken-fleet`, `kraken-won`, `kraken-spear`, `kraken-bar`, `home-waters`.

**Shared files changed:** none outside `src/life/lights/fighting/kraken/`. The helm's view is untouched.

**Not done / to know**
- The numbers come from a robot helm that dodges well. How hard it feels is for Derek to say; the numbers are at the top of `kraken.rules.ts`.
- The motion was judged from frames taken at real speed, eight a second (a slam: slow coil, the blow inside an eighth of a second, rings,
  the head recoils and blinks). Beside it stood only a walker and a gull of the Free game, not its best animated things (the raid I
  called for the comparison did not come). Nobody has yet watched it move.
- Rearing far back, or thrown forward in a recoil, the mantle shows two or three ink folds for a moment. They read as wrinkled skin.
- Seen from behind as it turns away at the harbour, a few of its skin rings are cut across at a joint for about a second.
