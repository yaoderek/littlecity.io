# World 09 The map reads as a map      (core)
Model: Fable (Derek's word, 2026-12-15: "that one can be a fable agent… that shits hella important")
Branch: studio/world/09-map   Worktree: prague/.context/wt-studio-world09   From: lights/main (`3622c0e9` or later)
Browser: yes, one, port 5390, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.

## What the player gets
Seen from above (the map, and the top view at the helm pulled high), the Empire's sea looks like a real
hand-drawn sea chart of a real archipelago, not a blue sheet with dots on it:
- **Island chains and archipelagos** that run in arcs, the way volcanic chains and drowned ridges do. Big
  islands with smaller ones strung off their ends; clusters of tiny islets.
- **Coastlines with character:** bays, headlands, spits, sandbars, lagoons behind reefs, a strait between two
  big islands, inlets she can sail up. Never round blobs, never squares, never a stamp with water all round it.
- **Shallows:** shelves of pale turquoise water round coasts and over banks and shoals, so the sea itself has
  shape (deep blue far out, light over the shallows), and shoals in open water between the chains.
- **Places sit in the land, not on it.** The ordinary places (villages, outposts, watchtowers, the reef, the
  Gull Arch, the raiders' camp) stand on the islands of a chain or in a bay of one, as towns on a real coast do,
  not each on its own little stamped islet. The wonders stand where the geography gives them a stage (the
  Colossus over a strait, the Sea Wall across a channel, the World Tree on a big green island).
- **Room to sail.** Open water stays between the chains: the long sails between regions, the fights, the fleet.
  Never a maze. Her ship must still reach every place and wonder by water.

## Why
Derek, 2026-12-15, after World 08: the world is "a bit sparse": built things standing alone, which don't look
natural. He wants small geographic islands, and the whole world from above to look like an actual map: coastlines,
island chains, archipelagos, shoals. "That one is hella important." He loves the look of the game already (Sky's
warmth, hand-drawn ink and wash, the mist); this order is the land and sea's shape, in that look.

Read first, in this order:
- `docs/studio/STUDIO.md` §3 (the never-bent rules) and `docs/studio/HOW-TO-WORK.md`.
- `docs/studio/FIRST-PRINCIPLES.md` (the world first, wonder over mechanics).
- `docs/studio/areas/world/WORLD-PLAN.md`, all of it, and above all §3 (save safety: the version hash re-lays the
  outer sea on load; her own pieces and the ground under them are kept), §4 to §7.
- The orders and Results of World 06, 07, 08, K1 and K2 in this folder; `CARDS.md`.
- `src/world/big/chart.ts`, `places.ts`, `regions/*`, `empire-world.ts` (how the outer sea is stamped),
  `save.ts`; `src/render/worldmap.ts` (the map's drawing).

## The work, and what is yours to decide
The design is yours: how geography is made (a seeded generator of chains, coasts and shelves per region, hand-set
ridgelines per region, or both), how places are moved into it, how the shallows are coloured. Use your judgement as
a game artist: real archipelagos (the Aegean, the Philippines, the Hebrides, Polynesian atolls) and good fantasy
sea charts are the reference; the island must read at a glance from far above and still be nice to sail past at
the helm.

Hard requirements:
1. **Judge it by a picture from above.** Before you change anything, make a tool that saves one top-down picture of
   the whole 1024 chart as the game draws it (the map view at 1x, and a high top view) and look at it. Look again
   after every step. The final pictures go in `docs/studio/areas/world/pictures/09-*.png`, before and after.
2. **The near sea (0..256 each way) does not change**, nor any wonder's own recipe. `before.test.ts`, the no-throw
   fingerprints, `digest` (Free build: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`) all pass unchanged.
3. **Never lose a town.** Old saves load: raise the outer stamp's version hash so the re-lay of WORLD-PLAN §3 runs;
   her pieces and their ground beyond the near sea are kept; lit and taken places and wonders keep their state by
   id. Add a test that loads a save from today's `lights/main` with her pieces out in a region and finds them all.
4. **Every place and wonder reachable by water**, with a berth or her approach as today; the scenes that open on a
   place (`ready=place-*`, `greenwood`, `greenhaven`, `red-sails-waters`, `outpost`, `red-harbour`, `place-stack`,
   `place-reef`, the `<wonder>-guns` scenes) still open and play. Update a scene's start if its place moved.
5. **Speed holds.** The opening and sailing numbers of Platform 14 to 16 hold (`tools/empire-speed.mjs`); more
   land means more to draw, so check it.
6. Any player text through t() / `*.lines.ts` in nine languages in the same change (new island names on the map
   are welcome: a chain's name, a strait's).
7. Targeted tests only (`tools/turn.sh heavy npx vitest run --project unit <paths>`); typecheck via
   `tools/turn.sh heavy npm run -s typecheck`. No full suite.

## Steps (a commit after each; no attribution lines)
1. The from-above picture tool; today's chart pictured and looked at; a short note of what reads as dots.
2. Geography: chains, coasts, shelves and shoals in every region beyond the near sea. Pictured.
3. Places and wonders set into it; reachability and the scenes. Pictured.
4. Shallows and coast drawn so the shape reads from above and at the helm (Sky's warmth; no grey). Pictured at
   the helm too (`ready=greenwood`, `red-sails-waters`, `open-sea`).
5. Save test, speed check, the Result.

## Result (write it at the end of this file)
What you made, the before/after pictures' paths, the prepared scenes to open, what is not done, the numbers
(speed, tests run). Stop at 180 turns even if a step is left: write the Result with what is left.

---

## Result (2026-12-15, branch `studio/world/09-map`)

### What reads as dots (the before picture)
`docs/studio/areas/world/pictures/09-before-chart.png`: one flat blue sheet; ten wonders stamped in the middle of
their blocks with nothing round them; two regions' places as scattered specks, each on its own little pad; no
coast, no shallows, no deep water, nothing joining one thing to the next. Fourteen of sixteen blocks are empty.

### What I made
- **A picture tool.** `node tools/chart-look.mjs [--out f.png] [--seed 7] [--rect x0,z0,x1,z1] [--px 1|2|4|8]
  [--stats] [--quick]`: the whole chart from straight above as the map draws it, no mist, no browser. `--quick`
  draws the geography alone in about a second; `--stats` prints land share per block and the island count.
- **Geography** (`src/world/big/geography/`). `chains.ts` is the design: hand-set island chains as lines across the
  chart (the Green Arc, the Spine, the West Banks, the South Coast, Greenwood's and Red Sails' own chains, the
  middle atoll and crescent). `geography.ts` turns them into land, height, ground, shallows and trees with drifting
  coasts, bays and tapering ends. It does not depend on the seed: every Empire has the same chart. It keeps out of
  the near sea, a lane 12 wide on every block line, the chart's edge, and each wonder's box plus 5.
  203 islands beyond the near sea, 4 to 23% land per block, 8,744 island trees.
- **Places set in.** Greenwood's and Red Sails' places each face their pier a named way (`turn`) or float
  (`afloat`); `places.ts` cuts the coast in front of a pier and a fairway out to open water, and welds slivers.
  Greenhaven sits in a bay, the villages on coasts. No place or wonder moved, so no scene start changed.
- **The map draws shallows.** `Terrain.shelf` (new, optional) goes to the map; `worldmap.ts` draws deep blue, a
  pale shelf and turquoise shoals in bands. The Free build passes no shelf and draws as before.
- **Old saves.** `outerHash()` now folds the geography's version and every chain, so the existing re-lay runs.
  `src/world/big/save-before-09.test.ts` opens `fixtures/shape5-before-09.json` (made from the code at `bb3df4c2`
  by `fixtures/make-shape5-save.mjs`: 55 of her pieces, some at Greenhaven, some at Red Harbour, some on ground she
  raised in open sea, the World Tree lit, a skiff out) and finds every piece where it was, her raised ground, the
  light, her spend, and nothing of the world's in her columns; a second open changes nothing.

### Pictures (`docs/studio/areas/world/pictures/`)
- `09-before-chart.png`, `09-after-chart.png`: the whole chart.
- `09-after-greenwood.png`, `09-after-red-sails-waters.png`: the two regions with places, 4x.
- `09-helm-greenwood.png`, `09-helm-red-sails-waters.png`, `09-helm-open-sea.png`, `09-helm-colossus.png`: the
  built game at the helm.

Honest reading of the after picture: it reads as an archipelago with arcs, bays, lagoons and shelves. The lanes on
the block lines still show as a faint straight grid of open water, and the wonders still sit dead centre of their
blocks with water all round (their recipes and slots were not mine to move), so the sixteen-box rhythm is softer
but not gone.

### Scenes to open
`?empire=new&ready=greenwood` (the World Tree behind a terraced green island), `ready=greenhaven`,
`ready=red-sails-waters`, `ready=red-harbour`, `ready=place-<id>`, `ready=colossus`, `ready=open-sea` (unchanged
near sea). Open the map in any of them with the mist cleared to see the chart.

### Numbers
- Built game, both builds back to back on the same (busy) machine, `tools/empire-speed.mjs --quality 0`, 1440x900:

| scene | first frame before (`bb3df4c2`) | after | draw ms before → after | steady frames |
|---|---|---|---|---|
| home | 3.86 s | 4.46 s | 3.9 → 7.1 | 16.7 median both; p95 16.7 → 33.3 |
| open-sea | 4.78 s | 5.32 s | 4.6 → 6.0 | 16.7 median, p95 50 both |
| colossus | 4.08 s | 4.84 s | 4.4 → 6.1 | 16.7 median; p95 33.4 → 49.9 |

  **Speed does not fully hold.** The start is 0.5 to 0.75 s slower in every scene and a frame's draw costs 1.5 to
  3 ms more. The start cost is the geography being made on every load (world generation 1.8 → 2.3 s in node);
  the draw cost is the extra land. Median frame is unchanged. See Asks.
- Free digest: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` (unchanged).
- Typecheck clean; eslint clean on the changed files.
- Tests run and passing (targeted, `--testTimeout 600000` because the machine stalls): `src/world/big/geography/`
  (2 files), `save-before-09`, `save-shape5`, `regions/places`, `empire-world`, `nations`, `chart`,
  `no-throw/001-010`, `src/render/worldmap`, `src/life/lights/opening/before`, `life/lights/places/{scenes,places}`,
  `places/stack/stack-scenes`, `wonders/wonders`, `fighting/{conquest,pins,wonder-guns}`, `app/ready/nations`,
  `empire/lights/places/territory`. No fingerprint was re-taken.

### Not done
- **Shallows in the 3D water.** At the helm the sea is one blue; only the map shows shelves and shoals. Doing it
  needs a new texture and branch in the main surface shader (`src/render/shaders/surface.ts`, the water colouring),
  which the Free build shares and which is where the Windows shader freeze lived. Left for its own order.
- **Names** for chains and straits on the map (optional in the order). No player text was added.
- Place tables for the other thirteen regions: the islands are there, empty, ready for content cards.
- The scenes were seen in the built game at four starts and by their unit tests, not each opened by hand.

### Traps
- The geography is the same for every seed by design; a change to `chains.ts` or `GEOGRAPHY_VERSION` changes the
  outer hash and re-lays every kept Empire's outer sea.
- A place added to a region needs `turn` (which way the pier faces) or `afloat: true`, or it may land inside an
  island; `geography/reach.test.ts` catches a place shut in.
- `shape5-before-09.json` must not be regenerated from new code: it is a save from before this order.

### Asks (for the director)
1. **At merge:** every kept Empire's outer sea is laid anew on first load. Her pieces, her ground and her lights
   are kept; by the existing re-lay rule her ships out at sea go back to their home berth and the outer sea goes
   back under mist. Say if the mist should be kept instead.
2. **Speed:** a Platform order to take the 0.5 s back: bake the geography once at build time into an asset, or
   make it at half size and smooth; and check the far land's draw cost.
3. A Sea or Platform order for shelves in the 3D water.
4. Derek's call on the straight lanes and the centred wonders, if the grid still shows to his eye.
