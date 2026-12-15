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
