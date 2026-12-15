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
