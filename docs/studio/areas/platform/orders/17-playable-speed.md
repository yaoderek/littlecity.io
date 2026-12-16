# Platform 17 Playable speed: a fast start and smooth movement everywhere      (core)
Branch: `studio/platform/17-speed`   Worktree: `prague/.context/wt-studio-platform17`   From: lights/main (`2a620ad0` or later)
Model: Opus 5.5. Browser: yes, one, port 5393, only through `tools/turn.sh gpu` (it allows two at a time; wait your
turn). About 150 turns, stop at 180.

## Why
Derek, 2026-12-15: "do the performance … it should be pretty universal. Just try to find ways to make the game
faster, because right now it's not really in a playable state." And before: "the site builds really slowly … you
don't need to load the whole map instantly." His screen is 1440p at 1x on an M5 Mac. Earlier today the survey
(fly mode, `?empire=new&survey=1`) was fixed (`bc1bb468`: the eye's height counts in the stream, no dressing for a
high eye, the sea lane and the fly's solid map throttled; frames over 50 ms 72 → 3). The rest of the game was not.

## What the player gets
- **A fast start.** A new game (`?empire=new&seed=7`) shows the home island and can be played in a fraction of
  today's time. Today, measured with the built game in the headless browser: about 4.5 s of busy main thread before
  the first frame. Where it goes (profile, `tools/empire-speed.mjs --scenes home --profile`): `generateEmpireWorld`
  about 1.07 s (the near world 0.78: the home island 0.4, `reserveTowns` 0.34; World 09's outer geography on every
  load), the first dressing about 0.6 s (`dressingRules`), `createGame` 0.65 s, the first render 0.9 s (a stream
  step building chunks), `warmAudio` 0.17 s. Aim: playable in under 2 s on the same measure, the rest arriving
  after the first frame without long frames.
- **Smooth movement everywhere**: the builder's camera panning and zooming over the home town and out over the sea,
  sailing at the helm (at full speed past districts and wonders), fly mode low over the sea. No frame over 50 ms in
  steady movement, p95 at or near 16.7 ms, and no visible stall as districts stream in.

## The work, and what is yours to decide
Measure first, then cut the biggest costs, measure again after each. Ideas, not orders:
- Make what does not depend on the seed once (World 09's geography: `src/world/big/geography/`), at build time into
  an asset the page fetches, or cached; speed up or defer what does. Only what she can see at the start needs to
  exist at the first frame; the far world can be laid and dressed after it, a slice a frame.
- The first dressing and the first stream step: only the chunks in view first.
- Audio warm-up after the first frame.
- While moving: profile panning the builder camera and sailing (`--sail`, `--fast`), and fix what the profile shows
  (layout rebuilds, dressing, life systems awake too wide, the per-frame costs in `src/render/index.ts`).
Use `tools/empire-speed.mjs` (it has `--profile`, `--profile-sail`, `--sail`, `--fast`, `--fly yaw,pitch,scale`;
add a builder-camera pan if it lacks one) on a `vite build` into your own `.context/dist-*` folder, and compare with
a build of your starting commit, back to back.

## Beside you
Two orders run at the same time: Slice 04 (the guided start: it changes the **landing** in
`src/world/big/empire-world.ts`, the home steps and offers) and Slice 05 (the dock card). Keep your edits to the
landing code as small as you can and say exactly which lines you touched; do not change what the start looks like
or how it plays. Do not touch their worktrees.

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. The Free game must not get slower either.
2. Nothing looks different: pictures of `home`, `open-sea`, `colossus` and the survey start before and after, in
   `.context/platform-17/`; open them and compare.
3. **Empire old saves need not be kept** (Derek, 2026-12-15); an old one must open without throwing.
4. Targeted tests only (`tools/turn.sh heavy npx vitest run --project unit <paths>`); typecheck via
   `tools/turn.sh heavy npm run -s typecheck`.
5. No player text expected; if any, through `t()` in nine languages.

## Read first
`docs/studio/HOW-TO-WORK.md`, `docs/studio/STUDIO.md` §3, the Results of Platform 14 to 16 in this folder (what was
already done for speed), `src/render/stream.ts`, `src/resolve/districts.ts`, `src/world/big/empire-world.ts`,
`src/app/main.ts` (the boot).

## Result (write it at the end of this file)
Before and after numbers for each scene (first frame, steady and moving frames), what you changed and why, the
pictures' paths, what is left (with its measured cost), tests run, Asks.

## Result

Branch `studio/platform/17-speed`, from 2cdb507b. Commits ba174636, 02508b11, 5b011d74, 46a6a678, 57d1c333, dcc5dd53, then a
revert (far silhouettes) and a lint fix. Nothing merged, pushed or published.

Measured on the built game (`vite build --minify false` into `.context/dist-before` (2cdb507b) and `.context/dist-after`),
`tools/empire-speed.mjs --quality 0`, 1440 × 900 at 1x, port 5393, before and after run back to back. Other sessions shared
the Mac and its graphics card all through: the same build moved by ±1 s from one pair to the next, so read the pairs.

### The start (first frame = the loader gone; in brackets, long tasks before it)
| scene | before | after |
|---|---|---|
| home, quiet pair | 3.91 s (3.29) | **2.41 s (2.16)** |
| home, busy pairs | 5.40 (4.52), 5.48 (4.60), 4.33 (3.55) | 3.17 (2.80), 2.88 (2.57), 3.37 (2.87) |
| open-sea | 6.62 (6.10) | 4.44 (4.14) |
| colossus | 6.47 (5.87) | 4.60 (4.25) |
| survey | 6.40 (4.95) | 2.90 (2.49) |

The CPU profile of home's start went from about 4.05 s of main thread to about 2.1 s. The aim (under 2 s) is reached only
on a quiet Mac; what is left is listed below.

### Moving: JS per frame (from the CPU profile, collections inside a frame counted; the final pair)
Frame gaps in the headless browser here are mostly the shared graphics card (JS p95 is a third of the gap p95), so the JS
in each frame is the number to read.
| movement | before: median / p95 / over 50 ms | after |
|---|---|---|
| sailing at the helm, `--sail ahead,400 --fast 6`, 15 s | 8.6 / 30.8 / 14 | 6.4 / 25.2 / 10 |
| builder camera panned over home and the sea, `--pan 500,1.2`, 10 s | 7.2 / 18.1 / 3 | 4.9 / 19.6 / 3 |
| fly mode low over the sea, survey `--fly`, 10 s | 7.6 / 33.7 / 14 | 5.6 / 22.9 / 6 |

The world map's painting alone was 2.9 s of a 15 s sail before, 1.3 s after.

### What changed and why
1. **First dressing only round her** (src/app/main.ts `START_DRESS_NEAR` 24). The first dressing dressed some thirty islets
   within DRESS_NEAR (0.6 s; the home district alone is 0.14 s in Node). Until the loader has gone only districts within 24
   (and the kept ones: her lit land) are dressed; the rest follow a slice a frame, nearest first, as before.
2. **Audio warmed after the start** (src/life/sound/context.ts `warmAudioSoon`, sound.system.ts): `new AudioContext()` was
   120 to 300 ms inside the start's one long task. It is made 2.5 s later at an idle moment; a tap before then makes it.
3. **The world's edge only where it is** (src/gen/terrain/terrain.gen.ts `emitSlab`): its outline (4096 points) was made
   for each of the chart's 4096 chunks' silhouettes. A chunk clear of the edge returns at once; the outline is kept.
   Same output.
4. **The chart's geography in a worker** (src/world/big/geography/soon.ts, geography.worker.ts, `keepGeography`;
   src/world/big/empire-world.ts `generateEmpireWorldSoon`; src/app/lights.ts). 180 ms, the same on every seed. It is made
   in a worker while the page makes the near sea, and the chart is laid after. A prepared scene waits for it beside the
   content. With no worker (tests, Node) it is made as before.
5. **River field** (terrain.gen.ts `riverField`): a typed queue for its searches. Same distances, a third of the time.
6. **The world map's chart**: (a) its first painting waits for the loader to go (src/render/index.ts `paintDue`); (b) what is
   near each column skips the open sea (src/render/worldmap.ts `nearOf`, 50 ms to a few); (c) it paints about 2 ms a frame
   (`stepFor`, `MAP_PAINT_MS`), not sixteen rows (frames of 20 ms over land); (d) a painting under way is finished before
   the next begins. Before, a world growing district by district began it again from its first row every second.
7. **Tools**: `tools/empire-speed.mjs --pan v[,zoom]` (the builder's camera dragged across) and `--save-profile dir`.
   `tools/profile-tree.mjs` prints a saved profile as a call tree, or `--frames n` the longest frames with what they did.
   `tools/p17-start.mjs` is the start in Node: the world, the first shape, the first dressing at any reach.

Tried and taken back:
- Shaping only within 120 at the start.
- Drawing the far silhouettes a few a frame after the start (120 ms of the start). With it, the colossus in the mist at
  the helm (open-sea) was missing seven seconds in, though the queue had drained. The cause was not found. Back as it was.

Landing code (Slice 04): `src/world/big/empire-world.ts` has one new exported function, `generateEmpireWorldSoon`, placed
just above `nearWorld`. No landing line changed. `src/app/lights.ts` `bootLights`: `fresh` is async, and the world is made
by `made()`.

### Pictures
`.context/platform-17/` (this worktree): `before-` and `after-` `{home,open-sea,colossus,survey}.png`, and
`compare-*.png` (before above after). Looked at: the same scenes. The open sea still has the colossus in the mist, and the
colossus has its town and pins. Survey's chart is the same; the Great Lighthouse already shows in the far corner after.

### What is left (measured, home start unless said)
- **The near sea's making**, 0.75 to 1.0 s: islands from generator 2 (`rollIsland`, 0.39 s for three), the survivor towns
  grown by the town maker (`reserveTowns` → `planTown`, 0.21 s), wonders stamped 0.06, the landing 0.05. A saved Empire
  pays it on every load too. Caching the made world by seed (IndexedDB) or speeding up generator 2 is next.
- The first render's stream step 0.26 s (chunks within SNAP at once), `mistField` 0.12 to 0.15 s, `createGame`'s
  `partsFor` 0.15 s and far silhouettes 0.12 s, the first `life.update` 0.15 s, `startTowns` `makeRoute` 0.06 s.
- **The world map is 8192 × 8192** (MAP_SCALE 8 on the 1024 chart):
  - a 268 MB buffer;
  - about 2 s of JS a full painting;
  - a 54 ms upload plus the GPU's mipmaps when done.
  A painter in a worker, or a smaller scale for the 1024 chart, would end it. The scale changes the map's look up close,
  so that is for Look to decide.
- Spikes while moving (20 to 46 ms each):
  - one life system's sync (the ship director's `findBerths`);
  - one far district's rule step (`shipyard` find / `columnDistance`, `onBridge`);
  - `reef.show` building its mesh;
  - a pool's `pack`;
  - collections of 50 to 70 ms on top.
- Prepared scenes: the Stage's own scene logic (open-sea `chapter3` 1.25 s, `look` 0.4 s).

### Tests run
Through `tools/turn.sh heavy`:
- Typecheck clean.
- eslint clean on every changed file.
- vitest: src/render (with the new worldmap-near.test.ts: the fast `nearOf` against the old one on ten worlds, and with a
  dirty rect), src/life/sound, src/world/big/geography, src/gen/terrain, src/app/lights.test.ts, districts-lazy,
  districts-far, no-throw 001-010 and opening/before. 32 files, 235 passed.
- Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after every commit.

### Traps
- Frame gaps here are other sessions' GPU work as much as ours. Compare the JS per frame: `tools/profile-tree.mjs
  <file> --frames 0`, run on a `--profile-sail --save-profile` run.
- A worker's message cannot arrive while the page's own code runs on. The near sea is made, then the boot awaits the
  geography, then lays the chart. That is why there is a separate async `generateEmpireWorldSoon`.
- `loaderGoneAt` is read in main.ts's dress focus getter as `!loaderGoneAt`. A bundled `let` read before it is set is
  `undefined`, not 0.

### Asks
- Look and Render: decide the world map's resolution on the 1024 chart, or have its painter moved to a worker (above).
- Whoever owns tools: `tools/nav-check.mjs` fails eslint (`performance` and `requestAnimationFrame` not defined).
