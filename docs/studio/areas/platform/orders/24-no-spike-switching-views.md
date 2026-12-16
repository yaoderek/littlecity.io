# Platform 24 No spike switching views      (core)
Branch: `studio/platform/24-views`   Worktree: `prague/.context/wt-studio-platform24`   From: lights/main (latest)   Port 5393.

## Derek, 2026-12-16 (his words)
"Performance-wise, when changing between views: pressing Escape to go back to the original view, zooming out on the map,
going to boat mode, and sailing into unfamiliar areas. There are massive lag spikes, so you just need to fix this." And:
"is the digging fix merged in?" (Platforms 19 and 19b are merged: check the dig still holds on today's lights/main, and
say its numbers.)

## The work
1. Measure each switch on the built game at ×1 and ×2 (`tools/empire-speed.mjs` may need new steps; make them): taking the
   helm (Fighting 23's Result: 67–117 ms), leaving the helm with Escape back to the builder's view, opening the map (M) and
   zooming it out to the whole chart, fly/survey mode on and off, sailing at full speed into waters never seen (fresh
   chunks, districts, dressing, the explored haze). Profile each (`tools/profile-tree.mjs`, `tools/profile-frames.mjs`).
2. Fix the causes: shader/material compiles on first use (warm them at an idle moment after the start), render targets
   made or resized on a switch, the whole layout or dressing rebuilt when the camera changes, the map's repaint, streaming
   bringing many chunks in at once after a jump (spread them), GC bursts.
3. Goal: no frame over 50 ms on any switch after the first of the session, none over 100 ms ever; sailing into new
   waters as smooth as sailing known ones.
4. Platform 23's leftovers if they show on these paths (`see` 10–18 ms, generator steps, terrain rows).

## Every order of this batch
Model: Opus 5.5. No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; `tools/free-graph.test.ts` passes. Every player line through `t()` /
`*.lines.ts` in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted
tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change; pictures
from the built game in `.context/<order>/`, opened before saying a thing is in. Other agents run beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; small edits to their files only when needed, said in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.

## Result

Branch `studio/platform/24-views`, from b8c917a4. Commits 0408ac2b (glides and the map hold the stream), 9a89ae55 (the sea
lane), 221001a8 (shaders warmed), 0b1325b6 (the dressing held with the map; the tool), 99f6ea34 (send-backs spread),
dd70ece5 (test), then this Result. Nothing merged, pushed or published. Free digest `78d81893…` and the full digest
`be24a23f…` the same after every commit (no world is made differently).

### How it was measured
New `tools/switch-speed.mjs`: one page of the built game (`?empire=new&ready=voyage&seed=7`, chapter 3, her mended boat at
her berth), 8 s settled, then each switch twice as a player makes it: `helm` (take the helm), `leave` (Escape, the glide
back up), `reset` (the view dragged off, Escape's glide back), `map` (M), `mapout` (twelve wheel notches out to the whole
chart), `unmap` (M back down), `fly` (F), `flying` (W held), `land` (Escape), then `sail-new` (12 s at 4 columns a second
toward the chart's middle, waters never seen) and `sail-known` (back over them). For each: frame gaps, long tasks, a CPU
profile, the chunks streamed in / sent back / built at once, shader programs first used and how long the page waited on
them, big buffer uploads, and a picture. Port 5393, 1440 × 900, `--quality 0`. Builds: `.context/p24/dist-before`
(b8c917a4) and `.context/p24/dist-a6` (this branch). The Mac was shared all run (load average 4.5 to 13); the final
pairs below ran back to back at load 5 to 7. Earlier pairs at load 11 to 13 had the same shape with bigger numbers.

### Every switch, before and after (worst frame gap ms / frames over 50 ms; first of the session, then the second)
| switch | ×1 before | ×1 after | ×2 before | ×2 after |
|---|---|---|---|---|
| take the helm | 150 / 2, 150 / 2 | **50 / 0, 17 / 0** | 167 / 2, 200 / 4 | **33 / 0, 83 / 1** |
| Escape, back to the builder | 150 / 3, 100 / 1 | **17 / 0, 17 / 0** | 167 / 2, 267 / 4 | **17 / 0, 83 / 1** |
| Escape's glide to the whole island | 33 / 0, 100 / 1 | **50 / 0, 17 / 0** | 17 / 0, 33 / 0 | 17 / 0, 50 / 0 |
| M, the map | 33 / 0, 83 / 1 | 67 / 1, **17 / 0** | 117 / 1, 33 / 0 | **50 / 0, 33 / 0** |
| the map zoomed out to the whole chart | 117 / 6, 117 / 6 | **17 / 0, 17 / 0** | 50 / 0, 33 / 0 | 17 / 0, 17 / 0 |
| M, back down | 117 / 5, 150 / 5 | **33 / 0, 17 / 0** | 167 / 7, 117 / 5 | **83 / 1, 33 / 0** |
| F, fly mode | 133 / 3, 150 / 3 | **17 / 0, 17 / 0** | 283 / 6, 133 / 2 | **50 / 0, 33 / 0** |
| flying (W held) | 17 / 0, 17 / 0 | 17 / 0, 17 / 0 | 100 / 3, 17 / 0 | 67 / 1, 17 / 0 |
| Escape, landing | 133 / 2, 167 / 2 | **33 / 0, 17 / 0** | 183 / 1, 167 / 1 | **67 / 1, 17 / 0** |
| sailing into new waters / back over them | 33 / 0, 33 / 0 | 33 / 0, 17 / 0 | 33 / 0, 50 / 0 | 17 / 0, 17 / 0 |

At ×1 the goal holds in this pair: no frame over 50 ms on any switch after the first, the worst first one 67 ms (M, with
a 73 ms long task). At ×2 the second switches reached 83 ms twice (a 94 ms long task once, at the helm's second leave), so
the 50 ms goal is not held there every time; nothing reached 100. The long tasks before were 100 to 300 ms on every helm,
leave, fly and land.

Chunks built again per switch (the cause), from the view's new `stream:*` stats:
| | before | after |
|---|---|---|
| take the helm, leave, F, land | 80 to 105 in and as many back, 30 to 53 of them built in one frame | 0 to 6, spread |
| the map zoomed out | 236 to 257 in and back, 149 to 172 at once | 0 |
| M back down | 179 to 222 in, 125 to 171 at once | 34 to 43, a few ms a frame |

### The dig, on today's lights/main (Platforms 19 and 19b are in; it holds)
`tools/dig-speed.mjs`, `?empire=new&seed=7`, Dig by the fire, ×1, back to back:
| | b8c917a4 | this branch (two runs) |
|---|---|---|
| the first dab | worst 217 ms; long tasks 217, 129, 98 | worst 267, 217; long tasks 167/124, 114/106, 97/79 |
| a drag of 15 to 16 dabs | p95 66.7, worst 183, 17 over 50; long tasks up to 195 | p95 50, worst 117/100, 11/13 over 50; long tasks 70 to 131 |
19b's own numbers were: first dab worst 183, long tasks 118 to 123 then 72 to 81; drag p95 50, worst 100, 9 to 13 over 50.
So the dig is where 19b left it. A first dab is 100 to 170 ms, and a dab in a drag 70 to 110.

### Sailing at speed (`tools/empire-speed.mjs --sail ahead,400 --fast 6`, 15 s, JS frames over 50 ms from the profile)
open sea 5 → 6, highlands 3 → 3; frame gaps over 50: 3 → 5, 1 → 1. The same within the noise: the helm's own eye streams
as before. The sea lane's spike (below) was the one that came with any shape change, wherever she was.

### What changed
1. **A glide's eye says where the stream centres** (`src/render/api.ts` `EyePose.stream`, `src/render/stream.ts`
   `eyeFocus`/`streamBetween`, `src/render/index.ts` `focusPoint`/`focusLift`). The dolly zoom into the helm, out of it,
   and fly mode's way in and out start from an eye with a 0.5° lens standing about 2,000 columns back. The stream centred
   on that eye, lifted by its height. Every chunk near the view went back to its silhouette, and at the glide's end 30 to
   50 were built in one frame. Now the glide's eye carries the middle of the builder's view through the dolly zoom, then
   slides to where the job's (or the flight's) own eye has it. Callers: `src/empire/jobs/glide.ts` `glidePose(…, home)` and
   `frame.ts` (Jobs' files); `src/ui/fly.ts` `inPose`/`outPose` (Interface's file). The Free game never streams, so it
   reads nothing of it.
2. **The map holds the stream and the dressing** (`index.ts` `streamStep`, `streamCentre`, `streamFocus`). While the map
   shows or is coming in, nothing streams (a chunk already coming in finishes), and the dressing's focus
   (`setDressFocus` in main.ts reads `view.streamFocus`) stays where the 3D view was. On the way down the stream follows
   the view's goal a few ms a frame, with nothing built at once until the 3D view is whole.
3. **The sea lane's distance field, lazily** (`src/rules/life/sea-lanes.fact.ts` `lazyField`). A sailboat asks for the
   whole world's lane every 10 s as districts stream in. On the 1024 chart that was a 116 to 150 ms frame (`laneOf` →
   `computeLane` → `distanceField`), seen in the middle of a map zoom. Each grid point is now worked out only when the lane
   reads it, from the obstacle columns whose stamp covers it, in the same order with the same float32 rounding. A square
   of 8 columns with no obstacle is passed over at once. Same numbers as the whole field (`distanceFieldWhole`, kept;
   test).
4. **Shaders ready before first use** (`index.ts` `prepareEye`, `prepareGhost`, the world map's compile). The map's pass
   is compiled to the screen, as it is drawn. The map's marks are made and compiled while idle. The eye's cap and
   bare-tree twins are compiled with the rest (three compiles only what is shown, and no cap shows at idle). The map's
   first M waited 25 to 136 ms on two programs, and the first landing 58 ms; now 1 to 6 ms.
5. **Send-backs spread** (`index.ts`): far chunks go back to their silhouettes 3 ms a frame (at least one), found by key.
   Before, each one was found by making all 4,096 keys.
6. Tools: `tools/switch-speed.mjs` (above; `--dpr`, `--rounds`, `--only`, `--tasks`, `--save-profile`, `--shots`,
   `--json`); the view's stats carry `stream:in/back/snap/jumps`.

### Scenes and pictures
No new scene: the switches are a player's, made in the listed `?empire=new&ready=voyage&seed=7` (which the tool opens).
Pictures in `.context/platform-24/` (this worktree), all opened: `before-` and `after-`, and `before-x2-` and `after-x2-`,
of `{helm,leave,reset,map,mapout,unmap,fly,flying,land,sail-new}.png`, plus `compare-*.png` (before above after, ×1). The
map and the whole chart are identical pixel for pixel. The builder after the map, the helm and the views after leaving are
the same, differing only in people and boats that moved and the sea's sparkles (5 to 12 thousand pixels of 1.3 M). The
flight and the sail end a little apart in where they reached (timing), and show the same town.

### What is left (measured)
- **Collections**: 20 to 130 ms inside frames on a loaded Mac, and 340 ms once at ×2 under load 11. The garbage is the
  dressing's and the generators'; it needs its own order (17b, 18's list).
- **The first helm**: 50 to 100 ms the first time she takes it. Her hull's meshes are made (`hulkMesh`, `spawnMesh`), and
  an 18 MB `bufferData` with three of 6 MB goes up: a pool grown whole. M back down sends 16 to 18 MB again
  (`bufferSubData`, 2 to 150 ms depending on the graphics card's load). Render: a pool that grows by parts.
- **Back down from the map onto a new place** (a wheel zoom into another part of the chart): what is missing within SNAP
  is still built in one frame when the 3D view is whole. Not measured (the tool comes back with M).
- Platform 23's leftovers on these paths: `see` 10 to 22 ms a dressing, `growShapes`/the shipyard rule's
  `resolveShapeSteps` up to 38 ms, `archSteps` 45 to 80 ms under load, `followChunks`' `syncDressing` up to 25 ms, three's
  per-draw `setup` with many things in view. F's `chooseFov` → `createSolidMap` is 13 to 16 ms.
- ×2: two 83 ms frames on second switches (above).

### Tests run (through `tools/turn.sh heavy`)
- Typecheck clean; eslint clean on every changed file.
- vitest, all pass: `src/empire/jobs` (with the new glide stream test), `src/fly`, `src/render/stream`,
  `src/rules/life/sea-lanes-lazy` (new: lazy against whole at every grid point, on islands and scan boxes; checked to
  fail with the float32 rounding taken out), `sea-lanes-kept`, `src/life/boats/boats`, `tools/free-graph.test.ts`. 14
  files, 73 tests in the last batch.
- `npm run perf:edit`: over budget, as on lights/main. With b8c917a4's `src` checked out on the same Mac: town all 202,
  chains 197 ms. This branch: 189, 196.
- No world-making file touched (full digest the same), so no-throw/opening were not run.

### Traps
- A CPU profile's busy stretches merge frames when the Mac is loaded (no idle between them). Read per frame
  (`tools/profile-frames.mjs`) and the frame gaps, in pairs.
- three compiles only meshes that are shown (`traverseVisible`). A RawShaderMaterial's program key is its shaders and
  defines only, so the target bound does not matter for it, but it does for a ShaderMaterial.
- `getProgramInfoLog` is first called when a program is first used, not when it is linked. Its wait is the compile still
  under way.
- The glide's eye stood ~2,000 columns back (lens 0.5°): anything that reads the eye's position mid-glide (lift, focus)
  reads that.

### Asks
- **Jobs and Interface owners:** small edits to your files, needed for item 1: `src/empire/jobs/glide.ts` (`glidePose`'s
  optional `home`), `src/empire/jobs/frame.ts` (one line passes it), `src/ui/fly.ts` (`inPose`/`outPose` carry
  `stream`). Nothing else in them changed.
- **Render:** the pool that goes up whole at the first helm and on M back down (18 MB + 3 × 6 MB).
- **Director:** an order for the garbage collections (the biggest spikes left), and one for the rules' `see` in steps.
- **World / Look:** generator steps that stop within a few ms (`archSteps`), as 23 asked.
