# 06 every scene and every seed opens on a sound landing                            (core)
Model: Opus   Branch: studio/platform/06-every-scene-on-a-sound-landing   From: lights/main at the merge of Home 04 or later
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-landing
Starts: now. May run beside Home 05 (it keeps out of the guide, the almanac and the night). Browser: no.

## What the player gets
Whatever seed the world is made from, and whichever prepared scene is opened, the wreck lies on a strand
at the water's edge with its six crates beside it, the fire stands on level ground, and nothing throws.

## Done when
Read Home 04's Result first (`docs/studio/areas/home/orders/04-the-opening.md`): a new Empire lands on
landing 2 (`LANDING`, `generateEmpireWorld(seed, { landing })` in `src/world/big/empire-world.ts`; the
test `src/life/lights/opening/sound.test.ts` runs 500 seeds), a save keeps its landing's number, and the
prepared scenes still open on landing 1.
- **The strand is at the water's level.** On seed 23 the wreck lies on a patch of sand on a cliff top.
  Add landing **3** (2 stays exactly as it is: a save made today on 2 must open unchanged, with a test
  like `opening/before.test.ts` holding 2's fingerprints for three seeds): the strand's sand is no more
  than one level above the water and touches it, the wreck's hull lies on sand or shallows at that level,
  and the six crates' places (`TIDE` in `src/life/lights/beach.ts`) all lie on the strand within six
  columns of the wreck, none under the hull, none in the water. Add each of those to `faults()` in
  `src/life/lights/opening/sound.ts`; 500 of 500 seeds pass on 3. A new Empire asks for 3.
- **Prepared scenes open on the new landing.** Every scene, on any seed, is made on the landing a new
  Empire gets. Seed 7's written town (the scenes' base) stands where landing 2 cut a strand (columns x 66
  to 70, z 93 to 96, 04's Ask): move or redraw what must move so the town still stands whole on landing
  3, the same buildings in the same order. A scene base `from: 'fresh'` exists: the landing as a new
  Empire has it, nothing built. `ready=opening` and `ready=landfall` become scene files on it
  (`src/life/lights/opening/opening.scene.ts`, `landfall.scene.ts`) and their special case leaves
  `bootLights`; `ready=opening` still plays the storm, `ready=landfall` still opens on the hand-over.
- **A test opens every listed scene** as the shell does (the way `src/life/lights/home/scenes/over-the-water.test.ts`
  does) on seeds 7, 1 and 23: no throw; `faults()` is empty for the landing; every scene that had homes
  has them lived in (`unreached().length === 0` except `over-the-water`, which holds 4); `ready=night` on
  seed 23 has its house. What each scene promises in its own test still holds.
- **No seed throws.** `finds: no headland for the beacon` (`src/world/big/finds.ts`, about 2% of seeds on
  landing 1, seed 62 among them): on any landing the beacon falls back to the best place there is rather
  than throw, without moving it on any seed that works today (a test over seeds 1 to 500 on landings 1
  and 3: none throws; on 1 the beacon is where it was for every seed that did not throw, by fingerprint
  taken before your change).
- **Old saves.** Every fixture under `src/empire/lights/**/fixtures/` and the record in
  `opening/before.test.ts` open exactly as before.
- `src/empire/lights/README.md` names `ctx.givePiece` in its contracts list (Lighthouses 06a's Ask).
- Targeted tests pass (`src/world/big`, `src/app`, `src/life/lights/opening`, `src/life/lights/home`,
  `src/life/lights/sea/scenes.test.ts`, `src/life/lights/lighthouses`, `src/empire/lights`), typecheck and
  eslint clean on your files, the Free build line unchanged.

## Yours to touch
`src/world/big/empire-world.ts`, `src/world/big/finds.ts`, `src/life/lights/beach.ts`,
`src/life/lights/opening/sound.ts` and the tests beside it, `src/app/lights.ts` (the landing's number and
the two scenes' special case only), `src/app/lights-ready.ts`, `src/app/ready/**`, the two new scene
files, the scenes' base town where it must move, `src/empire/lights/README.md`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/platform.md` above its Log. Home 04's Result.
`src/app/ready/scene.ts` (how a scene is found and what it starts from).

## Not in this order
The storm's drawing, the film, the guide, the hand-over's look (Home's). Anything judged by eye: I open
`ready=landfall` on seeds 7, 23 and 12 myself after the merge. If at turn 110 the scenes are not on the
new landing, stop with landing 3 and the no-throw done and name what is left.

## Result   (the builder fills this in, then stops)
