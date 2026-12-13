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

### Done
- **Landing 3.** `LANDING = 3` (`src/world/big/empire-world.ts`). Of the beds the shore offers for the wreck,
  `layStrand3` takes the cheapest one whose strand is sand one level above the water, touches the sea (not the
  stream), has the hull on it and has room for the six crates (`tideOf`: on the strand, within six columns of
  the hull, none under it, none in the water). The world hands the crates' places to the beach as
  `landing.wreck.tide`; `layBeach` lays the crates there, and on landing 3 the wreck's other things stay on the
  strand's level too. `faults()` (`src/life/lights/opening/sound.ts`) gains the strand's checks (sand at the
  water, hull on it, six crates each on the strand, within six, not under the hull, not in the water). Proved
  by `src/life/lights/opening/sound.test.ts` (500 of 500 seeds on landing 3). A new Empire asks for `LANDING`;
  a save opens on the landing it was made on (`shapeOf(state.landing)`: 2 and 3 as saved, anything else 1).
- **Landing 2 unchanged.** `src/life/lights/opening/before.test.ts` holds landing 2's fingerprints for seeds 7,
  23 and 12 (taken before any change, commit 8a1a5ac4), beside landing 1's.
- **No seed throws.** `generateEmpireWorld` tries every strict attempt first, exactly as before; only when all
  fail does it try again leniently (`placeFinds(..., lenient)` in `src/world/big/finds.ts`): the beacon goes
  to the best headland there is (by gap, then any other land, ways ≥ 3 then ≥ 1), the wrecks to any room along
  the way, and a cove whose sea is a puddle starts its way from the nearest open sea (seed 62). So no world
  that worked moves. Proved by `src/world/big/no-throw/*.test.ts` (50 files of 10 seeds: seeds 1 to 500 on
  landings 1 and 3, none throws, and every landing-1 world matches `src/world/big/fixtures/landing-1-before.json`,
  beacon and ground, taken before any change).
- **Prepared scenes on the new landing.** `Stage` makes every scene on `LANDING`, and every scene's record says
  `landing: LANDING`. Seed 7's town stands whole on landing 3, all 36 pieces in the order they went up on
  landing 1 (h1 moved to 78,91 on the fire's far side and h3 to 75,91, because landing 3's strand lies where
  they stood). A thing on the strand keeps only its own level clear (`Stage`'s keep-off), so the town's ground
  above it stays the town's. The chains scene (`src/app/ready/work.ts`) picks its orchard and lane before the
  homes, builds them after the homes, and takes back any home nobody can walk to. On landing 3 the lit ground
  has no spot for the orchard farther from every seller than a 20-step lane, so it takes a shorter lane (11
  steps or more, shorter than the way to the nearest seller) with a gap every other square, five gaps on seed
  7; it adds a home while any work stands unstaffed (up to four). Proved by `src/app/ready/work.test.ts`.
- **`from: 'fresh'`** is a scene base: the landing as a new Empire has it, nothing built, the record `fresh`
  (so the shell plays what a new Empire plays). `ready=opening` and `ready=landfall` are scene files on it
  (`src/life/lights/opening/opening.scene.ts`, `landfall.scene.ts`), and their special case has left
  `bootLights`. `ready=opening` gets `fresh: true`, so `film.ts` plays the storm; `ready=landfall` is the same,
  and `film.ts` still skips to the hand-over for `ready=landfall`. With no `seed`, a scene is on seed 7 as before.
- **Every scene opened as the shell opens it.** `src/app/ready/every-scene/seed-{7,1,23}-{1..6}.test.ts`
  (`check.ts`, 18 files of six or seven scenes): every listed scene and every scene file, on seeds 7, 1 and 23, with no throw, `faults()` empty
  for the landing, the scene's landing equal to the new Empire's, and `unreached()` empty except
  over-the-water's 4. `seed-23-night.test.ts` holds that `ready=night` on seed 23 has its house. Each scene's own
  test passes.
- **Old saves.** Every fixture under `src/empire/lights/**/fixtures/` and `opening/before.test.ts` pass unchanged.
- **README.** `src/empire/lights/README.md` names `ctx.givePiece(p, n)` in the contracts and the ledger list.

- **Checks (commit 9bc33221).** Every-scene: 19 files, 19 tests passed (128 s alone). `src/app` (the other 18
  files) with `src/life/lights/home`, `src/life/lights/opening` and `src/life/lights/sea/scenes.test.ts`: 23 files,
  126 tests passed. The life batch before the last chains change: 39 files, 314 tests. No-throw: 50 of 50 files.
  Typecheck and eslint clean on these files; `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
  78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

### Not done
- Nothing in the order's list. Nothing was judged by eye (no browser): the scenes' look on landing 3 is yours
  to see (`ready=landfall` on seeds 7, 23 and 12).

### Names other areas call
- `LANDING`, `shapeOf(v)`, `type Shape` (`src/world/big/empire-world.ts`).
- `landing.wreck.tide`: the crates' places on landing 3 (world columns); `Laid` and `HULL_BEAM` are exported from
  `src/life/lights/beach.ts`.
- A scene file may start `from: 'fresh'`; its `look.on: 'shell'` leaves the camera to the shell (the film).
- `findLot(..., passed)` in `src/app/ready/work.ts` takes lots to pass over; `laneTo(..., lo, hi)` takes the
  lane's length.

### Traps
- Rounding a crate's place to three decimals can carry it across a column's edge (68.9999 became 69, in the
  water): round first, then check.
- The lenient finds run only after every strict attempt has failed; never fold them into the strict pass, or
  landing 1 moves (the fixture test says so at once).
- A throwing seed is slow (about 27 s on landing 1, 14 s on 3: every attempt is a whole world). The no-throw
  test is cut into 50 files of 10 seeds; alone they take about 35 s each, but on a Mac loaded by other sessions
  some went past their 230 s limit. Run them on their own.
- `src/world/**` may not import `src/life/**` outside a test: the town maker's import sits in each no-throw
  test file, not in `check.ts`.
- The chains scene's orchard sends apples only to its three nearest takers (`LINK_TAKERS`): a lane shop
  farther than the town's sellers gets nothing, and paving its gaps turns no link into a handcart.
- An every-scene file opens six or seven scenes and takes about two minutes alone; under load the three-part
  cut went past 230 s, so it is cut in six.
- On landing 3, seed 7's old first-roof square is strand. A scene piece next to h1's new place would join it
  into one house (hands' second house did at 71,97); h1 now stands at 78,91.

### Asks
- None needed from Home 05: no file of theirs was touched, and hands and over-the-water pass as they are.

## Director's notes (after the merge, seen in the built preview at 1440 × 900)
- `ready=landfall` on seeds 7, 23 and 12: on each the wreck lies on a strand at the water with her crates
  beside her, the fire a few squares inland, the first plot pencilled, "Put up a roof by the fire". Good.
  Seed 23's fire and plot stand on a height above the strand with a willow over the plot's corner: it reads,
  and it is the case order 05c's count rule is for (a first roof on a height).
- `ready=second-block`, `almanac`, `night`, `chains` and `opening` all open with no page errors. What is
  weak in them is Home's and already ordered (05b, 05c, 04b): 7 Blocks after the first roof, two notes on
  one another, the spread over the town, the pool's hard edge and the pink band on the sand.
- `ready=chains` on the new landing: the town stands, the lane works; half the frame is empty grass to the
  south-east and the wreck's houses are cut by the top-left corner. A framing fix card, not urgent.
- The merge met one conflict, the contracts line in `src/empire/lights/README.md` (Fighting's foes line and
  this order's `ctx.givePiece`): both kept.
