# 14 Empire is too slow, and blurry      (core, Derek's note)
Model: Opus   Branch: studio/platform/14-speed   From: lights/main 071d9b0a
Browser: yes, port 5391, the BUILT game only (`npx vite build`, `vite preview`). About 150 turns.

## Direction (Derek, 2026-12-15, his words, about the dev site)
"the performance is really shit... the site takes like a million years to start up and it's really blurry, really
low performance, and I think it's because it's trying to render the whole map at once, and this is just not going
to be sustainable especially as the map starts getting bigger and bigger. We have to do dynamic rendering, we have
to emphasize performance, it's unacceptable how slow it is right now."

His machine: an M5 Mac, a 2560 x 1440 screen at 1x. The map is about to grow: costs must grow with what is near
her, not with CHART_SIZE.

## The order
1. Measure first, in the built game: page load to the first playable frame; steady frame times at home
   (`?empire=new&seed=7`), at the helm in open sea (`ready=open-sea`) and at a wonder (`ready=colossus`); the
   level the quality governor settles on; where the start's seconds and the frames' milliseconds go (a profile).
2. Fix the biggest causes. Work at the start covers only what she can see near her; the far world, wonder recipes,
   district resolves, silhouettes load lazily by distance, spread over frames, dropped again when far. The
   governor does not fall to the soft levels on his M5. A test or bench shows the start's work stays flat on a map
   twice the size.
3. Keep the look: before and after pictures of the three scenes in `.context/platform-14/`.

Free build unchanged (digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`), old saves load, eslint and typecheck,
targeted tests only. Do not merge, push or publish.

## Asks
- Derek: try the preview on the M5 with nothing else running and say whether the start and the sharpness are
  right. If it still opens blurry, open the console and run `localStorage.getItem('lc:quality.2')`: a number
  after the colon of 4 or 5 is a rough level remembered from before this change (it is no longer opened on).

## Result

Measured with `tools/empire-speed.mjs` (new, below), headless Chromium on Derek's Mac, the built game, governor
on (`quality=auto`). Before is lights/main 071d9b0a. "First frame" is page load to the loader gone.

| scene, 1440 x 900 | first frame before | after (quiet Mac) | after (Mac loaded, load average 16) |
|---|---|---|---|
| home | 9.04 s | 4.13 s | 5.49 s |
| open sea, at the helm | 15.97 s | 6.50 s | 8.26 s |
| colossus | 11.52 s | 7.12 s | 7.96 s |

At 2560 x 1440 (his screen), Mac loaded: home 4.55 s, open sea 7.02 s, colossus 7.10 s (before, after the first
fix only: 6.07, 12.92, 9.30). Steady frames are 16.7 ms median in every scene, before and after; the governor
settles on level 0 (super-sampled twice) at 1440 x 900 and level 1 or 2 (1.5x or 1x, never rough) at 2560 x 1440.
It never went to a rough level in any clean run, before or after.

Where the start went before (home, about 9.3 s): the wonder recipes 2.9 s (every edit copied the whole world:
O(n^2)), resolving the world's 53 districts 1.7 s (the wonder districts 2.1 of 2.3 s of shape work; the Great
Lighthouse's alone 1.15 s), dressing every district 1.24 s (the river-barge rule 0.5 s), the first frame's meshes
1.5 s.

What changed:
1. **Wonders build in place** (`src/world/world.ts` `withEditsInPlace`, `src/life/lights/wonders/kit.ts`). On a
   wonder's own map its edits write into the maps instead of copying the world each piece; a failed try puts the
   maps back. The world maker went from 3.6 s to 0.8 s. `src/life/lights/wonders/in-place.test.ts` prints all ten
   wonders' whole output against prints taken before (identical), and each builds in under 400 ms. The no-throw
   001-010 and `opening/before` fingerprints pass unchanged.
2. **The world is dressed round her** (`src/resolve/districts.ts` `setDressFocus`, wired in `src/app/main.ts` for
   Empire only). A district is dressed when it is within 120 columns of where the world streams in (`streamFocus`,
   new on the view), or when the rules read it wherever she is (it holds the player's pieces, numbered from
   baseSeq, or her own lit land). The start dresses what is round her; a district she comes near is dressed one a
   frame; one 176 away lets its dressing go. Its boats were always there (`asSettled` in
   `src/life/ships/ferry.system.ts`): none is rowed in from the map's edge (that was a route across the whole map,
   1 to 1.5 s in one frame), none sails off when a far district is let go. Without a focus (Free build, the town
   map, tests) every district is dressed as before. `src/resolve/districts-lazy.test.ts`: on a map twice as wide,
   with the focus in the corner, the first dressing dresses no more districts (5 of 10 at 256, 1 of 10 at 512);
   a district she comes near is dressed one a poll; a far one is let go; a kept one stays.
3. **Never opens blurry from a bad visit** (`rememberedLevel` in `src/app/main.ts`, Empire only). The governor's
   stall rule sends the view to the roughest level after two slow windows, and the next visit opened there and
   climbed back only slowly. This is most likely what Derek saw: a visit when the graphics card was shared, or a
   start full of long frames, remembered. Empire now opens on the roughest level that is not rough. The governor
   still goes down from there if this visit is slow too.
4. `tools/empire-speed.mjs`: the measurements above, with `--width/--height`, `--profile` (the start) and
   `--profile-after s` (the seconds after it), the level's timeline and the long tasks after the start.

Pictures (`.context/platform-14/`): `before-*.png` and `after-*.png` for home, open-sea and colossus. Same look.
Open sea is identical. Home and colossus are the same scene a moment apart in the opening's camera and drift,
because the start is sooner.

Checks: typecheck clean, eslint clean on the changed files. Tests pass: in-place, wonders, districts,
districts-lazy, no-throw 001-010, opening/before, ships, land-boats, afloat. Free build digest unchanged
(`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`). `npm run perf:edit` is over budget before and after, with the same
or better numbers on this branch (lights/main 071d9b0a on the same loaded Mac: town all 107 ms, chains all 172
ms; this branch: 105 and 107).

What is left, biggest first (the next orders):
- **The ready scenes' own resolve** (`src/app/lights-ready.ts`): `readyScene` makes the scene on a second district
  resolver with no focus, so it still resolves and dresses the whole world, 3.6 to 4 s of open sea's start (Stage
  2.6 s, look 2.1 s, chapter3 1 s). Give it the same focus and keep rule, or reuse its plans in the page.
- **Shape resolve of far districts** (1.7 to 2 s at every start). Every district is still resolved at the start,
  and the wonder districts are 90% of it (the Great Lighthouse 1.15 s: `scope`, `hash`, `seaField`,
  `computeLane`, `onBridge`). Making it lazy needs care: the silhouettes, the rules (towns, forts, lights) and the
  sea lanes read the whole shape. Start with the Great Lighthouse district's hot spot, then resolve a far wonder's
  district only as she comes near, with its silhouette from the wonder's own blocks.
- **Hitches while sailing**: a district coming near costs one frame of 100 to 350 ms (its dressing, life's sync
  and the rules' look of the whole dressing). Next: dress a district over several frames or on a worker, and give
  `empire.see` only what changed.
- The river-barge rule's fact (0.5 to 1 s of the start's dressing), the first frame's meshes (`syncShape` 0.7 s),
  about 2 s of idle before the first frame (likely the shaders built before `started()`), silhouettes built for
  every chunk, and the survivor towns in `nearWorld` (0.8 s; they could build in place too).

## 14b Result: no stutter while sailing (item 1 and the loader; items 2 and 3 not reached)

Measured in the built game (`vite build --minify false`, `tools/empire-speed.mjs` through `tools/turn.sh gpu`,
1440 × 900 at 1x). `lights/main` c38d612f is "before". "After" is this branch. Both were run on the same loaded Mac,
back to back. The GPU is shared with other sessions, so a single run varies by about ±10 frames over 25 ms.

Sailing in open sea (`--scenes open-sea --settle 6 --sail 200,440`, which glides her straight at the colossus;
25 s, the frames while sailing):

| run | frames | p95 | p99 | worst | over 25 ms | over 50 ms |
|---|---|---|---|---|---|---|
| before, `--fast 6` (reaches 192,294) | 1176 | 50.0 | 83.4 | 183 | 143 | 44 |
| after, `--fast 6` | 1403 | 16.8 | 50.0 | 133 | 56 | 7 |
| before, `--fast 14` (past the colossus, 208,513) | 1230 | 50.0 | 83.4 | 183 | 102 | 51 |
| after, `--fast 14` | 1406 | 16.8 | 50.0 | 150 | 60 | 9 |

Before this change, the quality governor dropped two levels on the plain sail because of the stutter. After it,
it stays at level 0. The frame laps were timed inside the frame (temporary laps, now removed). Frames whose own
dressing work (not drawing, not life's update) went over 25 ms fell from 51 to 10 in a 25 s sail.

The start is unchanged: open-sea's first frame is 6.6 to 6.9 s before and 6.9 to 7.6 s after (noise). The guns
scene (`?empire=new&ready=colossus-guns&seed=7`) goes from 8.90 to 7.57 s.

What made the stutter, and what was done:
1. **A district's dressing in one poll** (40 to 90 ms):
   - The rule engine can now be stepped: `dressingStageSteps` in `src/resolve/engine/run.ts` and
     `dressingRuleSteps` in `src/resolve/index.ts`. Each step runs one rule and the plan is the very same one.
   - The district resolver dresses the nearest wanted district a slice at a time: `DressFocus.slice`, 4 ms a
     frame (`DRESS_SLICE_MS` in main.ts). It hands the district on once it is complete. DRESS_NEAR 120 is already
     past the stream's full chunks (96), so the district is ready before she sees it.
   - Without a slice (Free, tests, the ready scenes' own resolver) nothing changes.
2. **The garrison's patrol**: every castle flooded the whole map and searched every graph node (`patrolOf`,
   60 to 80 ms whenever the dressing changed). It now looks only round its castle, with an area index of the
   graph's nodes (`src/life/people/troop.ts`); the patrols are identical, checked against the old code over
   every test castle. The garrison's router is only made when a rider rides.
3. **Handing a dressing on all at once** (view, life, the rules and the interface in one frame):
   - A dressing that came only of her sailing near now goes to the view in the first frame. Life follows over
     the next frames, 5 ms a frame (`LifeRuntime.syncSteps`, one system a step). The rules (`lightsRun.dressed`)
     and the interface come in the frame after that.
   - No other dressing is worked out meanwhile, unless an edit was made; an edit's dressing goes ahead whole.
   - The 32-column resync of life that follows the view also goes a few systems a frame in Empire.
4. **The meshes of a district come into view**: `drawSeen` builds them 4 ms a frame on a big map (`SEEN_MS`,
   src/render/index.ts), not all in one frame.
5. **The world map's first upload** waited 119 ms for the graphics card on three's anisotropy query. That is
   now asked once at the start.

The loader in the guns scenes (item 4):
- On a big map, the first build of what is in view (`firstBuild`, 8 ms a frame) ran until nothing visible was
  left. In a busy scene, what kept coming into view kept it going, and `started()` stayed false with the sketch
  over the play.
- It now ends at most 4 s after the first frame was asked for; the rest is drawn 4 ms a frame.
- Picture: `.context/platform-14b/colossus-guns-after.png` shows the guns scene playing with the loader gone.

Checks:
- Typecheck clean; eslint clean on the changed files.
- Free build digest unchanged (`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`).
- Tests pass: districts-lazy (one new test: with a slice, a district coming near is dressed over many polls,
  none past its budget, and comes out the same as dressed whole), districts, engine run, troop, garrison,
  runtime, pace, save, debug-save, no-throw 001-010, opening/before.

Traps:
- A `const` at module level in main.ts that is used by code running at load (the `setDressFocus` call) must be
  declared above it. The bundle turns it into `var`, and the value is silently `undefined`, not an error.
- Frame gaps in a headless browser here include other sessions' GPU work. To tell what is ours, use the JS time
  inside the frame.

What is left in sailing, biggest first:
- **The harbour** (`src/life/ships/visit.ts`, `begin`): a ship starting a visit builds `planningField` over the
  whole map (`obstacleColumns` and a `seaField` distance transform) and plans its way in from the map edge.
  That costs 110 to 130 ms, once or twice in 25 s, and it grows fourfold at 1024 × 1024. Cache the base mask by
  shape, or plan inside a window round the berth, or step it like `wayOutSteps`.
- **One frame of 30 to 45 ms** a district: `view.setDressing` and the district join (`joinDressings`) walk the
  whole world's dressing, and so does the stream's `itemsIn` index. They need a dressing that changes by
  district, not a new whole one.
- **Single heavy items**: one prop generator call can take 50 ms (`propOutput` in drawSeen), and a big
  structure in a chunk coming in can take 40 to 60 ms (`stepArrival`). Neither can be cut by a budget. They need
  to be built once and kept, like `BIG`/`HEAVY_MS`, or built ahead.
- **One system's sync** can still be 20 to 26 ms in a step (people or garrison): `syncSteps` cannot split it.
- **Items 2 and 3 of this order were not reached**:
  - the far districts' shape resolve at the start (1.7 to 2 s, wonders 90%);
  - the ready scenes' own whole-world resolver (`lights-ready.ts`).

  Their notes in the Result above still stand.
