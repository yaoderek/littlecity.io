# Home 16 The opening, light enough for any laptop      (core)
Branch: `studio/home/16-light`   Worktree: `prague/.context/wt-studio-home16`   From: lights/main (latest)   Port 5391.
Model: Opus. About 150 turns; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
"That crashed my friend's computer, it's so bad. The intro is insanely slow."

## The work
The opening (Homes 13–15: the storm sea in the Empire-only shader path `src/render/shaders/storm.ts`, `src/render/sea-storm.ts`,
the chase eye `src/life/lights/opening/chase.ts`, the float `opening/voyage.ts`, rain, lightning) must run on an ordinary
laptop without stalling or crashing, and look the same.
1. Measure the film on the built game (`?empire=new&seed=7`, the first 16 s) at ×1 and ×2 (a Retina laptop): frame times,
   JS and GPU per frame (`tools/empire-speed.mjs`, `tools/profile-frames.mjs`), memory peak (`tools/page-memory.mjs`), shader
   compile time, and with a low-memory cap (`tools/low-memory.mjs`). Also with the GPU throttled if Chrome allows.
2. Find and fix the causes: shader cost per pixel (storm sea, rain, foam at ×2), world building under the film (does the
   game build the whole home and far world while the film plays? defer what the film does not show), the perspective eye's
   targets, memory spikes. Make it degrade gracefully: on a slow device (frames over 33 ms for a second) drop to cheaper
   foam/rain and lower resolution for the film.
3. Goal: the film holds 30+ fps on a 2x laptop screen with integrated graphics-class cost (measure GPU ms), never a frame
   over 100 ms, page memory under 900 MB, no crash at a 256 MB heap cap.
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893…`), `tools/free-graph.test.ts`
passes; the look unchanged (before/after full-size frames at 2.5 s, 5.3 s, 7 s). Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, Home 14 and 15's Results.
Write the Result: numbers before/after, causes and fixes, what is left.

## Result   (the builder, 2026-12-18)

Built on `studio/home/16-light`, 3 commits after the order. Numbers from `tools/opening-speed.mjs` (new: the film frame by
frame in the **built** game, keyed to its own clock, with each frame's JS, the card's time from a GPU timer query, compiles,
draw calls, heap, `--dpr`, `--slow`, `--cap`, `--lod`, `--passes`, `--profile`, `--alloc`). Builds and pictures are in
`.context/home-16/` (`dist-before` is the trunk at `053fa349`, `dist-e` is the finished branch).

**Before → after**, seed 7, the film's 14 s, 1440 × 900. These are back-to-back runs at 00:3x on 12-18, with the Mac fairly quiet
(earlier runs with another game on the card gave the same ratios at higher numbers).

| | before ×1 | after ×1 | before ×2 | after ×2 |
|---|---|---|---|---|
| fps over the film | 44 | **60** | 39 | **48.5** |
| frame gaps over 33 / over 100 ms | 43 / 2 (worst 400) | **0 / 0 (worst 16.8)** | 51 / 2 (worst 383) | 23 / **0** (worst 67) |
| JS a frame, median / p95 | 17.5 / 40 | **3.4 / 8** | 17.9 / 37 | **4.7 / 10** |
| GPU a frame, median (M5) | 16–27 | 12.8 | 27 | 21 |
| draw calls / triangles (0–6 s) | ~410 / 1.5 M | 54–185 / 0.5–1.1 M | | |
| JS heap peak (incl. garbage) | 1.6–2.0 GB | 1.0 GB | 1.6–2.0 GB | 1.0–1.4 GB |
| renderer resident peak (`page-memory.mjs`, ×2, 30 s) | | | 1019 MB | **728 MB** |

- CPU slowed ×4 (CDP), ×2, governor on: before 23.6 fps with 4 frames over 100 ms; after **43 fps, none over 100**.
- Heap capped at 256 MB, ×2: before 12 fps (GC-bound, 51 frames over 100 ms); after **48.8 fps, none over 100, no crash**.
- The slow-device drawing, forced (`--lod 1`), ×2: GPU **10.7 ms** a frame against 21 (60 fps).
- Shader compiles in the film: 8 to 12 before (the ghost's, mid-film); **0** after.
- The card cannot be slowed in Chrome. As the stand-in I measured GPU ms (above) and the forced cheap drawing.

**Causes, and what I did about each.**
1. *The far world was worked out under the film* (district shapes and dressing of the islets round her: a quarter of every
   frame's JS and most of its garbage, plus the rules' `see` of each new dressing). `main.ts` now skips `game.poll()` while
   the film plays (`isFilming()`, `render/sea-storm.ts`, set by the storm from its first frame to the hand-over). It all
   follows from the hand-over, sliced as before.
2. *The whole chart was drawn behind the film.* At an eye the view never veiled what lies under the mist, so the opening
   drew ~400 draw calls and 1.5 M triangles of the world under the cloud. `render/index.ts` `veil()` now veils at the
   eye while the film plays, the same way it does in the builder's view: wonders, her clearing and seen land stay drawn.
3. *The town's mending made garbage of every block twice a second* (`for…of` entries over the world's blocks, every
   kept ruin's hits looked up first): `mischief/director.ts` `mendTick` now uses `forEach` and asks `keep` first, with the
   same results.
4. *The ghost's shaders and a terrain chunk were warmed mid-film* (idle callback at about 2.3 to 3.4 s, a 200 to 1300 ms
   stall): now deferred until after the film.
5. *The page's `AudioContext` was made in the film's first second* (100 to 300 ms frozen): now made under the veil when the
   storm begins.
6. *The card built its pipelines on the eye's first frames* (a 230 to 500 ms gap with the main thread idle at film
   0.3 to 1.3 s): the film's clock, and the veil's lifting, now also wait for six even frames through the eye (within the
   old 6 s limit). The film starts about 0.3 s later, under the veil.
7. *The stream's centre travelled with her*: it now stays on the town's own picture all film (`chase.ts`), so her side's
   chunks are not rebuilt. It made no difference I could measure, but it doesn't hurt.
8. *Graceful drop*: `storm.system.ts` `SLOW`. If 60% of a second's film frames are over 34 ms, the rest of the film draws
   the white water from 4 cells instead of 9 (`stormCells4`, the same pattern), skips the churn rings, uses 55% of the rain,
   and drops the view to the first level without supersampling at ≤1.5 px per CSS px (never a rough one, `cheapLevel`).
   The level is given back at the hand-over. It stays cheap once switched, so nothing flips back and forth.
   `window.__lcOpeningLod = 0|1` holds it either way; `__lcOpening.lod` shows it.

**The look.** Held frames before and after, full size: `look/before-after-2.5.png`, `-5.3.png`, `-7.png`. They are the
same apart from the random rain and one difference: at 7 s two tiny lit windows of a far building, standing in the cloud at
the top right, are gone (veiled with the rest under the mist). The slow-device drawing beside the whole one:
`look/pair-cheap-7.png`, `-2.5.png`. The white water is the same cells; the churn rings are gone and the rain is lighter.

**Tests run.** `vitest --project unit src/life/lights/opening src/life/lights/landfall src/life/mischief
src/render/{slots,packed,eyecam,stream}.test.ts tools/free-graph.test.ts src/app/ready/scene.test.ts src/app/lights.test.ts
src/life/lights/beach.test.ts` (156 pass), then the opening folder again after the last change (66 pass; new `slow.test.ts`;
`film.test.ts` margins widened by 0.15 s for the settle), and `src/ui/lights/mend.test.ts src/app/mend-crew.test.ts
src/app/mischief.test.ts src/app/mend-water.test.ts` (11 pass). Typecheck and eslint are clean on everything touched.
Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. `perf:edit` is **over budget on every part, but just as far over on the
untouched trunk `053fa349`** run the same minute (e.g. chains all 256 ms on the trunk, 202 to 302 on mine). So it's the
machine or the trunk, not this. No world-making code was touched, so the world fingerprint tests were not needed.

**Touched outside `opening/`** (shared files, small): `src/app/main.ts` (the poll and the ghost wait for the film),
`src/render/index.ts` (veil at the film's eye; `uStorm` has 6 rows), `src/render/sea-storm.ts` (`setFilming`/`isFilming`,
`cheap`), `src/render/shaders/storm.ts` (`stormCells4`, the cheap switch, inside `SEA_DEPTH`),
`src/life/mischief/director.ts` (`mendTick`).

**Traps.**
- Playwright's browser is `navigator.webdriver`, so the quality governor is **off** in every tool run unless the address
  says `&quality=auto`. A player's film runs with it on.
- `usedJSHeapSize` counts garbage not yet collected; the live heap is only 100 to 150 MB. The ~720 MB of array-buffer
  backing stores at boot is the world (`page-memory.mjs` "buffers"), and it was there before the film.
- At an eye, `lens` is always set, so `!lens && !eyePose` can't be the test for "the builder's view".
- `npx vite preview` started by a tool that is killed leaves vite running on its port. `opening-speed.mjs` kills the
  whole process group.

**Not done / left.**
- An integrated-graphics laptop can't be measured here. The film's GPU work is 12.8 ms at ×1 and 21 ms at ×2 on an M5
  (cheap at ×2: 10.7). An Iris-class card is perhaps 3× slower, so ×2 there would be about 30 fps on the cheap drawing.
  The game's own governor can take it lower after its 5 s grace.
- The world's 720 MB of backing stores at boot (not the film's) keeps the renderer near 550 MB before the film starts.
- After the hand-over the held work (far shapes, dressing, the ghost) all starts. I saw no stall over 100 ms there in the
  measured runs, but it is the first seconds of play that now carry it.
- The Empire's content rules (`ctx.contentTick`: `foesOf`, `seenByFoes`) and the stream still allocate 30 to 50 MB a
  second under the film. That's garbage, not growth.

**Asks.**
- Perf owner: `perf:edit` is over budget everywhere on the trunk `053fa349` today (machine or trunk; worth a look).
- Content/sea owner: `foesOf`/`foeKept`/`armsOf` allocate about 6 MB a second every tick, film or not.
- Render owner: a look at the eye's veil while filming (`veil()`), and at `uStorm[6]`.
- Director: Derek's friend's machine would be the real test. `?empire=new` on it, or `&opening` from the dev site.
