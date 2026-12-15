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

## 14c Result: harbour plans in a window, districts hand over only their own part, ready scenes lend their districts (item 3 half done)

Branch `studio/platform/14c-last-frames`: three commits, 8804acaa, 853a4066 and 0bfa9725. Measured on the built game (`vite build --minify false`; `tools/empire-speed.mjs`, port 5395, 1440 × 900), before = d04e37ac, with before and after run back to back. The Mac was shared with other sessions all through: frame gaps went up and down by 3× from one run to the next on the same build. The numbers below are the JS time spent inside named functions (`--watch`, added to the tool for this), which the noise leaves alone.

**1. Ship visits (done, 8804acaa).** On a big map a harbour now plans its ships' ways in and out inside a window round the berth, not over the whole world:
- The window is `HARBOUR_WINDOW` 96 columns each way, and its sea field is made with 32 more round it.
- In node: 8 ms, against 54 ms over a whole 512 map (and 110 to 130 ms in the browser before). The cost is the same at 256, 384 and 512, so it will be the same at 1024.
- How it works:
  - The search graph is box-local (`Graph` now has `x0, z0, w, h`; read it through `costAt`/`prevAt`).
  - Edge points come from the window (`inSeaWindow`).
  - A way that starts or ends at the window's edge is checked clear all along. Past the edge it is open sea in the window's field.
- In view, a ship never comes up or goes down at the window's edge. `begin` waits until the start is asleep (out of view); leaving finishes at the path end only when out of view. An asleep leaving ship at its end is finished.
- The island and small maps, where the window covers the map, plan exactly as before.
- Found on the way:
  - Before this change, Empire ships coming from the world's edge slept there, beyond the wake reach, and almost never arrived. Now they arrive (`begin` shows in the sail profile; before, it never ran).
  - The `seaField` cache could hand back a field made under another scan box. It is now keyed by the box too.
  - `berths.fact` `planningMask` caches its shore mask by terrain and kinds.
- Test: `src/life/ships/harbour-window.test.ts`.
  - The same harbour in the middle of maps 256, 384 and 512 wide plans the very same ways, moved with it. Each search is (2 × 96)² columns.
  - With a reef just past the window's east edge, no way crosses that edge, and every way is clear all along.

**2. A district coming near (done, 853a4066).** The resolver records what a by-distance dressing changed from the one before (`src/resolve/dressing-delta.ts`: `from`, `added`, `dropped`, each a district's own dressing). The view then works only on those:
- It adds those districts' items and takes the dropped districts' items away, with their part outputs.
- The layout keeps everything else it had worked out (`Layout.change` in `src/gen/layout.ts`).
- The stream's chunk index (`itemsIn`) changes the same way.
- Everything else stands as it was, where life put it, so there is no snap.

Measured while sailing open-sea to 200,440 at quality 0, 25 s:
- `setDressing`: 115 ms in all before, 26 ms after.
- The worst single hand-over was 26 ms in a 264 ms stretch before. After, it never appears in a long stretch.
- `joinDressings` is still a whole join, 16 to 24 ms over the run. It is small and is the next thing to make incremental if wanted.

Test: `src/resolve/dressing-delta.test.ts`. Sailing back and forth across a 512 map:
- Every by-distance dressing follows the one before: the old one, less what was dropped, plus what was added, is the new one.
- A layout changed by those deltas places every item and socket where a fresh one does.
- What was dropped is gone.

**3. The ready scenes (half done, 0bfa9725).** A prepared scene's resolver (`Stage`, `lights-ready.ts`) now lends the districts it worked out and dressed. The game's resolver, made next over the same island with the same options, takes them as they are (`createDistrictResolver(…, lends)`).
- The take is one-shot and only with equal options. A phone's `maxTier` works everything out itself.
- `createGame`'s whole-world `partsFor` (1.7 s in the 14 profile) is gone. In the colossus profile, `createGame` is now 819 ms, all of it the view's `setTown`.
- First frame, back to back:
  - open-sea: 8.06 s before, 6.64 s after.
  - colossus: 7.58 s before, 7.41 s after.
  - A later run of after gave 5.60 s for open-sea and 5.49 s for colossus.
- Test: `src/resolve/districts-lend.test.ts`. The game's first resolve takes 1 ms with the scene's districts and 16 ms without. The structures are the very same, and nothing is dressed again. A second resolver, or one with other options, works it all out itself.

**Not done:**
- The Stage itself still works out and dresses the whole world (about 3.7 s in `readyScene`: `look` 2.2 s, `partsFor` 1.1 s, dressing 1.0 s). Its scene logic reads that shape and dressing (`e.see`), so making it lazy changes what a scene sets up. That needs the scenes' own tests watching.
- The far districts' shape resolve at a normal start (wonders 90%, the Great Lighthouse 1.15 s) is not lazy yet. To make it lazy, the resolver would hand out a new shape without a world edit, a district a slice at a time. That means `poll` returning a shape and main.ts calling `setTown` (spread) for it, and the rules would have to cope with far wonders turning up late. That is a fresh order.

**Checks:**
- Typecheck clean; eslint clean on every changed file.
- Free build digest unchanged (`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`).
- Tests pass:
  - harbour-window, sea-graph, ship-routes, berths and sea-field;
  - src/life/ships/*;
  - dressing-delta, districts-lend, districts-lazy, districts and gen;
  - lights-ready, ready/town and home/scenes/first-sale;
  - save, debug-save, no-throw 001-010 and opening/before.

**Pictures:** `.context/platform-14c/after-open-sea.png` and `after-colossus.png` (in the 14c worktree).

**Traps:**
- Frame gaps here measure other sessions' GPU work as much as ours. One after run dropped to quality level 4 and then spent 600 ms compiling a shader. Compare at `--quality 0` and read `--watch` totals and the JS inside long stretches, not p95 alone.
- In the quality-0 pair, after showed more frames over 25 ms than before (222 against 50), but more idle time (16.9 s against 16.0 s) and the same JS in long stretches. That is GPU contention, not our work.
- A by-distance dressing's delta is against the dressing handed on just before it. A view showing anything else (an edit's whole dressing came between) falls back to a full sync, as before.

**Asks:**
- `src/app/ready/ships.test.ts`: "launch" and "route" fail at d04e37ac too, before any 14c change ("expected 'idle' to be 'building'", "expected 0 to be greater than 0"). They need an owner.
- `foesOf` (fighting) is the biggest JS cost while sailing, 540 to 700 ms self time in 25 s. It belongs to Fighting.
