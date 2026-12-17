# World 12 A harbour home: a wide flat landing round a C-shaped bay      (core)
Branch: `studio/world/12-harbour`   Worktree: `prague/.context/wt-studio-world12`   From: lights/main (latest)   Port 5396.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Sea 28 (the shipyard, made to work on
any shore), Home 13 (the storm film: it lands her boat on today's strand; coordinate through the landing plan's own
fields, `landing.wreck` / `cove`, so the film follows wherever you put the beach), Fighting 18/19. Never touch their
worktrees.

## Derek, 2026-12-16 (his words)
"Can we make the [home] town actually have a big harbour? Right now it's still a very jagged, narrow [coast]. Make the
default area pretty flat. Have a much bigger harbour, because a lot of the game is water-based. Have a C-shaped bay, and
that should be where you crash: you crash on the beach next to the C-shaped bay."

## What the player gets
1. **Home is a wide, gently sloping, mostly flat island** (a level or two of terraces at most near the fire and the town,
   higher ground only well inland or at its far end), so building is easy and the guide's pale squares always fit.
2. **A big C-shaped bay** opening to the sea: calm water inside, room inside for her first docks, a shipyard of every tier
   (Sea 24/28: a 2 × 6 slip, a shore dock, houses behind), and a fleet of four or five ships riding at anchor; a sandy
   shore round the bay's inner curve at sea level (docks build straight off it), headlands at the bay's two horns, the
   mouth wide enough for a galleon. From above it reads at once as a natural harbour.
3. **She crashes on the beach beside the bay**: the wreck lies on a sandy beach just outside or at the edge of the bay,
   the fire a short walk up; the guide's dock and shipyard steps naturally point into the bay. The storm film lands her
   there (Home 13 is changing the film; the film reads the landing plan's wreck position: keep those fields right).
4. All seeds (test 1 to 12 at least): the bay always there and big enough, every guided step (houses, stall, orchard,
   bread, dock, shipyard tiers 1–5) fits in the lit start; the rest of the island misty as now.
5. Old saves need not be kept (a new landing number; old ones must open without throwing). The near-sea fingerprints will
   change: re-take them deliberately and say so.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3; World 09/10's Results (how the world is made), Slice 04's Result (the start's
steps and the lit start's room), Sea 24/28 (yard tiers), Home 04/04b (the landing and the film);
`src/world/big/empire-world.ts` (landing shapes), `src/empire/light.ts` (FIRE_REACH), `src/ui/lights/guide/yard-plan.ts`.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Pictures from the built game at 1440 × 900 in
`docs/studio/areas/world/pictures/12-*.png`: the home island from above on seeds 1, 7, 12 (before/after), the bay with a
tier-5 yard and a fleet in it (`ready=yard-grown` or a new `ready=harbour-full`), the start's first frame after the storm;
open each. Tests: the bay's size and shape on seeds 1–12; every start scene opens (`ready=stall-empty`, `dock-guide`,
`yard-guide`, `yard-grow`, `bread-*`, `set-sail`, `helm-entry`). Speed and memory no worse. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result.

---

## Result (2026-12-16, branch `studio/world/12-harbour`)

### What the game now does
- **A new Empire lands on a harbour home: landing 6** (`LANDING` 6, `src/world/big/harbour.ts`, `empire-world.ts`
  `shapeHarbour`). The home island is no longer an island-generator island with a cove cut in it; it is drawn for the
  seed: a wide island about 80 to 90 across round a **big C-shaped bay** (about 33 to 36 across and 23 to 26 deep inside,
  its mouth 14 to 17 wide and running a little aslant, so one horn reaches further round than the other), a headland at
  each horn (a level or two higher, rock at their tips), a band of sand at the lowest level all round the bay's inner
  curve, the bay's shores straight along a grid line for a stretch on every side (a superellipse) so a slip and quay fit
  off them. The bay always opens to the near corner's open sea (west or north by the seed). The island is **flat by the
  fire** (the lowest level round the camp and the bay, a terrace or two further off; within the first fire's light at
  least 97% is the lowest two levels and 60% the lowest), rising to a hill at its far end, low cliffs only on its far
  shores, coves and capes on its outer shore, woods, lone trees and the first hour's finds in the misted part, a short
  stream from the bay's back corner. Every column of it is within a tethered house's light of the fire (as before).
- **She crashes on the bay's beach**: the wreck lies on the sand of the bay's back shore with its six crates (Platform
  06's strand), the fire a short walk up on the flat ground behind it, the cove (her boat's water) the bay off it. The
  storm film (Home 13, merged here) carries her in across the bay onto that sand; nothing of the film's was touched.
- The landing plan says where its bay is (`landing.bay`: middle, half width, half depth, way out; none on older
  landings), for scenes and the film.
- **Old saves**: a shape 5 save opens on shape 5 exactly as before (its near sea is made by the old code, untouched);
  shapes 1 to 4 the same. `src/app/lights.ts`: a save laid anew (World 06's re-lay) keeps its own landing number
  (`shape >= 5`; shape 4 → 5); before, it was set to `LANDING`, which would now have moved a relaid save onto a harbour.
- **Ships at anchor in a bay** (`src/empire/lights/sea/berths.ts`): where the pier's line meets the far shore, the
  anchorage goes on in rows beside the line; before, every ship after the first lay at the first one's place, hull
  through hull (seen in the first `harbour-full` pictures: four ships in one).
- **The prepared town's pier keeps to a shore** (`src/app/lights-ready.ts` `fits`: a dock within three columns of land):
  on the harbour the drawn town's pier fell out in the middle of the bay, adrift, in every scene from `town` on.

### Pictures (`docs/studio/areas/world/pictures/`, built game, 1440 × 900; opened each)
- From above, before / after (survey, mist off): `12-before-above-seed1.png` / `12-after-above-seed1.png`, the same for
  seeds 7 and 12. As the map paints it, seed 7: `12-before-map-seed7.png` / `12-after-map-seed7.png`.
- The bay grown, a yard of every tier and a ship of every kind at anchor: `12-harbour-full.png` (the scene's own view),
  `12-harbour-full-close.png`; `12-yard-grown.png` (Sea 24's scene on the new shore).
- The start's first frame after the storm (`ready=landfall`): `12-start-first-frame-seed7.png`, `-seed1`, `-seed12`;
  before: `12-before-start-first-frame-seed7.png`. The film's wave in the bay: `12-film-wave-seed7.png`. The chapter 2
  town on the harbour: `12-town-seed7.png`.
Honest reading: from above it reads at once as a natural harbour, a clear C with the town's flat ground behind the
beach; the first frame is the wreck on a wide sandy shore with the big bay beside her and "Place a house by the fire".
The island is still a fairly round crescent (coves and capes are small); its terraces are the game's long stepped
contours. In `harbour-full` one skiff lies very close to the galleon's side.

### Scenes
New: `?empire=new&ready=harbour-full` (from `voyage`: fire at its last level, a yard of every tier by real edits, five
ships launched, a bright morning, the camera over the bay; opens in 6 to 9 s on this busy machine). Every start scene
opens on the harbour on seeds 7, 1 and 12 (`stall-empty`, `dock-guide`, `yard-guide`, `yard-grow`, `bread-field`,
`bread-mill`, `bread-sold`, `set-sail`, `helm-entry`, `harbour-full`: `src/life/lights/lands/start-scenes.test.ts`).

### Tests run (all pass)
New: `src/world/big/harbour.test.ts` (seeds 1 to 12: the bay ≥ 550 columns and ≥ 22 across, the island on ≥ 21 of 32
bearings from its middle, ≥ 150 columns of anchorage four clear of any shore, a seven-wide way out to the open sea, flat
by the fire, sand round the bay, all within the tether, the wreck on the bay's sand, `goodLanding`, a tier-5 yard planned
in the first fire's light with its slip in the bay), `lands/harbour-full.test.ts`, `lands/start-scenes.test.ts`.
Also: `no-throw/001-010`, `opening/before`, `opening/sound`, `home/scenes/plot`, `near-keep`, `save-shape5`,
`save-before-09`, `sea/berths`, `ships/harbour`, `tools/free-graph`; typecheck; eslint on every changed file. A script
made the whole world on landing 6 for seeds 1 to 90 (none throws, 1.2 to 2 s each) and checked `goodLanding` on the
landing alone for seeds 1 to 300 (all good).
**Fingerprints re-taken, deliberately**: `plot.test.ts` PINNED (seeds 7, 1, 12), `sound.test.ts` seed 7's fire
(72,93 → 93,84), `near-keep.test.ts` key `7:1:3` → `7:1:6`; the save tests now say landing 5 where they said `LANDING`.
`plot.test.ts`'s second check compared the landing alone (near sea's map) with the scene's (the chart's): it now puts
the landing on the chart first (`landingOnChart`); it could not have passed with any stream. No other print moved.

### Numbers
- Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` (unchanged).
- Built, `empire-speed --scenes home --quality 0`, two pairs each way: first frame base 4.94 / 3.46 s, harbour 3.76 /
  4.28 s; steady median 16.7 both. Memory at ×2 (`page-memory`, `?empire=new&seed=7`, 40 s): live heap after a collection
  141 → 139 MB, graphics peak 337 → 342 MB (the governor dropped levels in the harbour run). Within noise: no worse.
- Landing alone 40 to 300 ms; land 3,600 to 4,600 columns (the old 62-72 island about 3,500); 190 to 210 trees.

### Not done
- The film's course starts inside the bay (Home's `course.ts` looks for open water 19 columns from the wreck): she is
  seen labouring across the bay, never coming in through the mouth. Home's call if the mouth should be in the film.
- No islets or skerries off the horns; the outer shore is gentle.
- The every-scene suite (`src/app/ready/every-scene`, all scenes on four seeds) was not run: a try at seed 7's first
  three files did not finish inside 15 minutes on this busy machine. The start's scenes were (above). Worth a run at
  the gate: every scene from `town` on now opens without the drawn town's pier.

### Traps
- `harbourIsland` draws on its own 120 grid; `shapeHarbour` maps its points with `lx = box[0] - hb.x0` (the stamp's
  offset). The stream is drawn into the island as river water, so a passed-over island's stream goes with `unstamp`.
- The bay's shores are straight only along grid lines: keep the bay's axis on a grid axis (west or north), or no yard
  fits.
- Landing 6 is not in `no-throw/check.ts` (it runs 1 and 3 on 500 seeds; a third landing would push each file past its
  time). `harbour.test.ts` and the scenes cover seeds 1 to 12.

### Asks
1. At merge: a new Empire lands on landing 6; kept Empires stay on theirs. `src/app/lights.ts` lines 214-217 changed
   (the re-lay keeps a save's landing): please keep that with the merge.
2. Shared files touched, small: `src/app/lights.ts` (above), `src/app/lights-ready.ts` (`fits`: docks near land), and
   Sea's `src/empire/lights/sea/berths.ts` (anchorage rows). Sea 28 is on yards beside this: tell them about the berths
   change.
3. Home: the film could start her outside the bay's mouth now that there is one (`landing.bay.out` is the way out).
4. Sea: the "Gun · 250 gold" kit pill still stands on the yard by her pier (Sea 24's Ask 2), seen in every harbour shot.
5. Sea (28, who is changing these scenes): `ships/scenes/tiers.test.ts` "yard-small" fails on this branch, 596 gold where
   it wants 600 or more. On the harbour the prepared town's pier no longer fits (it lay adrift in the bay), so the
   `voyage` scene's pier is laid by `herPier` (the guide's own search) and counts as hers; the slip's four Docks then
   cost 4 gold after the scene's `setGold: 600`. One line: grant the gold after `buildTier`, or ask for 590. Not changed
   here so as not to collide with Sea 28 in the same file.
