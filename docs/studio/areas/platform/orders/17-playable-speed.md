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
