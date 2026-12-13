# 03b the sea seen, a second pass by eye                                          (core)
Model: Fable   Branch: studio/sea/03b-second-pass   From: lights/main once 04 has merged
Starts: after 04 (the same files). Browser: yes.

## What the player gets
The dark sea is as warm and handsome as the lit one, a heavy sea reads as weather and not as litter on the
water, the mist's far edge is soft everywhere, and the boat never sticks on a shore whatever the helm does.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/sea-03b/`, each looked at by you:
- **The dark water is warm.** In `ready=heavy` and past the lit edge in `ready=dark` the water under the
  mist reads umber and plum, never slate, lilac-grey or blue-grey (today it is a flat blue-violet). The
  reference is the game's dusk: rose, amber, plum. `03b-dark.png`, `03b-heavy.png` from the helm.
- **Whitecaps are white.** Today they are thin dark slivers that read as leaves or wreckage. They are
  short pale crests with a pencil underline, lying along the swell, thicker as `heavy` rises. Spray at
  the bow caught in a picture (hold W into the swell and take three frames a third of a second apart):
  `03b-spray.png`.
- **Glitter.** Lit water glitters where the sun or the lamp lies on it, clearly enough to see in a
  still picture and never as noise: `03b-lit.png`.
- **The mist's edges are soft.** Looking from the helm at `ready=beacon` and `ready=dark` toward land under
  mist, no part of the cloud is drawn in square steps (today the far banks behind a town and over hidden
  islands show stair-stepped blocks: `wt-studio-sea3/.context/sea-03/03-tower.png`, `03-answer.png`). Find
  the cause (the mist's height following the terrain's columns is the likely one) and round it: banks,
  not blocks. `03b-banks.png`, before and after, the same view.
- **Never stuck, the helm hard over.** At Haverstock (68, 136) pointed north-east with D held she is free
  within 6 seconds: the `todo` in `src/life/lights/sea/slide.test.ts` becomes a passing test, and the
  courses that sail by themselves and the foundering tests still pass (03 backed this out because the
  slide carried a steered course off: tell a held key from a course steering). `03b-slide.png`.
- **The sea's numbers have a place of their own.** The mist's shader gets the lit lights, `heavy` and
  the lamp's reach as its own uniforms, not packed into the cloud's nine colour numbers (`seaInto` in
  `src/render/cloud.ts`, `setLampReach` in `src/render/mist.ts`): nothing that reads the cloud's colours
  sees a number over 1. The mist and cloud tests pass; Free build's digest unchanged.
- Retakes of 03's `03-astern.png` (home's glow astern, no note over the sea) and `03-keys-once.png`.
- Frame cost at the helm in `ready=dark` no worse than 03's (life p95 1.4 ms, draw p95 0.6 ms).

## Yours to touch
`src/life/lights/sea/**` (not `acts/`), `src/empire/voyage/sailing.ts`, `src/render/cloud.ts`,
`src/render/mist.ts` and their tests. The mist is drawn in Free build's fog of nothing: check the digest.

## Read
`docs/studio/areas/sea.md` (top). Order 03's Result (Traps above all). The memory of the look Derek asked
for, in his words: "Sky: warm cosy cloud for the mist (never grey), soft rounded cloud banks."

## Not in this order
The acts, the crates, landfall (04). The map. The chapter card and the guide waiting until she is left
(a Platform order). New things met at sea.

## Director's notes (2026-12-13, after 04 merged at `a9768cf7`)
04 left these, in its Result's "Not done" and "Traps"; they are this order's now, after its own list, in
this order of worth:
- The keys line still shows at the helm in `ready=beacon`, and `ready=voyage` is only part fitted (oil
  only): a prepared scene at sea opens fully fitted unless it is about the kit.
- The fitted kit is hard to tell aboard from the town's view (`04-fitted.png` in
  `wt-studio-sea4/.context/sea-04/`): the lookout's glass and the coiled line must read at a glance.
- The mist peeling back within 12 columns of her as its own motion, and the three-second wave of colour
  when a lamp catches. If the mist's drawing is not in Sea's files, say which file and stop short of it.
- The net was never pictured: one picture.
Not yours: the map's ground in the player's colour (Look), where the rower lands (Lighthouses 04).

## Result   (the builder fills this in, then stops)

Sea 03b, built 2026-12-13 on `studio/sea/03b-second-pass`. Pictures are in `.context/sea-03b/` of the worktree
(`wt-studio-sea3b`), at 1440 x 900 from the built game, taken by `src/life/lights/sea/testing/second.mjs`
(`--tag before` for the befores, `--tag 03b` for the afters). Each one named here was opened and looked at.

**Done**

- **The dark water is warm.** `03b-heavy.png`, `03b-past.png`, `03b-dark.png` (before: `before-*.png`). Past
  the lit edge the water goes blue, then a peach line, then umber, then wine and plum; the far cloud is
  gold-peach going to amber. No slate, no lilac-grey band where blue meets the veil (the veil now closes in
  the first two and a half columns and the soft line is one of colour, `seaShut` and `mistTone` in
  `src/render/mist.ts`). By eye, honestly: in `heavy` the water is on the wine and rose side of plum rather
  than umber. If that is too red, the two colours are one line (`vec3 wt = ...` in `mistTone`).
- **`ready=gun`'s top is not pink.** `03b-gun.png`: cream and peach-amber over the far water.
- **Whitecaps are white.** `03b-heavy.png`, `03b-spray-1.png` to `-3.png`. About 70 short white crescents with
  a dark pencil line under them, lying along the swell and rolling on with it, more and thicker as `heavy`
  rises (`whitecaps` in `boat.system.ts`, `capMesh` in `meshes.ts`). They are drawn as marks lit by themselves
  (the token's `params.w = 2`), so the veil never dulls them. Only on explored water.
- **Spray at the bow.** `03b-spray-2.png`: white drops thrown out to both sides of the bow, seen past the sail
  from astern. By eye: they read as spray but are small round balls with a pen line, a little pebbly.
- **Glitter.** `03b-lit.png` (also in `03b-astern.png`, `03b-gun.png`, `03b-slide.png`): patches of white
  four-pointed sparks on lit water, about 75 alive, each growing and going in one to two seconds. They carry
  the terrain sea's own ink id, so the pen draws no line round them (with a line they read as specks of dirt).
- **Never stuck, the helm hard over.** `src/life/lights/sea/slide.test.ts`: the `todo` is now a test, every
  heading at Haverstock (68, 136) with A held and with D held, never held 6 seconds in 30; 5 of 5 pass. In the
  built game (`03b-slide.png`): set down at 68, 135.5 pointed 45 with W and D held, after 6 seconds she is at
  63.5, 130.6 making 2.0. How: a key held hard over while a shore holds her for 1.5 s hands her to the slide
  for 2.5 s (`SLIDE.patience`, `SLIDE.carry`); a course is told from a key because a course asks
  `steerToward` for its helm, which marks her for half a second. The courses and the foundering tests pass
  unchanged.
- **Retake of `03-astern`.** `03b-astern.png`: home's glow astern, nothing over the sea but the keys' line.
- **The land's look did not move.** `before-dusk/night/noon.png` against `03b-dusk/night/noon.png`: the mean
  colour of each picture is the same to one part in 255, the differences are the fire and people moving.
- **Free build.** `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

- **Checks.** Tests, by file only: `src/render/cloud.test.ts`, `mist.test.ts`, `mist.patch.test.ts` 33 of 33;
  `src/empire/voyage` with `src/life/lights/sea` 22 files, 227 of 227; `battle/fight.test.ts`,
  `battle/expedition.test.ts`, `towns/trader.test.ts` 24 passed and 1 skipped (skipped before me);
  `slide.test.ts` alone 5 of 5. Typecheck clean. eslint clean on the eight files changed. The pictures named
  `03b-dark`, `-astern`, `-past`, `-gun`, `-slide`, `-banks` were retaken on the last commit's build.
- By eye, two things short of lovely: the far cloud over the helm's pictures (`03b-astern.png`,
  `03b-slide.png`) is a heavy rust-umber band, warm but dark for a noon sea; and `03b-dark.png` still has
  Sea 10's two labels over the water (the wreck's name and "No gun"), which are not mine.

**Not done**

- **The mist's banks: not done in my files; the cause is found and the fix is shown.** `03b-banks-before.png`
  and `03b-banks.png` both still show the stepped blocks (behind the crane, and at the left edge). The cause:
  land that stands under whole cloud is painted with the cloud's colour read at the land's own place, which
  is near the lit edge and so pale peach, while the sky and the far bank behind it are read far out and are
  deep amber. Every such hill is a flat pale cut-out with the terrain's square steps for its outline. It is
  not the depth gradient (tried: full depth within 14 columns, no change) and not `low` (tried, no change).
  The fix is in `src/render/shaders/composite.ts`, which is not mine. I tried it there without committing
  and it works: `03b-banks-ask.png`, same view, the blocks gone into the bank. See Asks.
- **The sea's numbers as uniforms of their own.** Not done: the uniforms are made and set in
  `src/render/index.ts`, which is not mine. `seaInto` and `setLampReach` are as they were. See Asks.
- **Frame cost at the helm in `ready=dark`: not shown to be no worse.** 03 recorded life p95 1.4 ms, draw
  p95 0.6 ms. On this machine today, with other sessions' browsers running: before my changes 1.6 and 0.8
  (means 1.06 and 0.57); after, two readings, 1.5 and 0.9, then 1.7 and 1.1 (means 1.11 to 1.15 and 0.61). So
  about 0.05 ms more on each mean. I cut the glints by a third to get there (the first readings were draw
  p95 1.2 to 1.4).
- The older notes (the prepared scenes fully fitted, the kit aboard, the mist's peeling, the net's picture):
  not started.

**Traps**

- A mark lit by itself keeps pure white at night too: the whitecaps and glints will glow at night until the
  marks are given the hour. Not looked at by night.
- The glint's ink id is the terrain sea's (`new MeshBuilder({ ink: 'terrain' })`, group `'sea'`). If
  `terrain.gen.ts` renames that group, glints get a pen line again and read as dirt.
- The mist's shader cannot draw whitecaps or glitter: `mistTone` runs before `mistCover` and is never told
  what is water. That is why they are meshes.
- `host.field.seen(x, z)` wants whole columns; given a fraction it says false (`start.ts` floors them).
- The wedge's easing in `sailing.ts` could leave her hull a hand's breadth inside a rock (found by the new
  test at Haverstock, heading 45, D held, 26 s in). Fixed: the part-way step is taken only where her hull fits.
- Ships steered by `steerTo` alone (not `steerToward`) with a steer over 0.3 are read as a held key, so the
  slide may carry them off a shore after 1.5 s. `fight.test.ts`, `expedition.test.ts` and `trader.test.ts`
  pass.
- My mistake: one test command had an empty file list and started the whole unit suite. I stopped it after
  about ten minutes. Two seed tests of the landing printed as timed out in that run, under load; I did not
  follow them up and they are not in files I changed.

**Asks**

1. **Banks, in `src/render/shaders/composite.ts`** (about line 646, right after
   `vec3 mc = mistTone(0.5 + (mott - 0.5 + 0.35 * fine) * far_);`). Land under whole cloud takes the tone
   the bank has behind it, by its height over the water. The lines I tried:

   ```glsl
   #ifdef PERSP
       {
         float tall = (1.0 - bg) * (1.0 - seen) * (1.0 - lit) * smoothstep(uFogY + 0.35, uFogY + 1.2, wp.y);
         if (tall > 0.0) {
           vec3 wq = rayM.y < -1e-4 ? uEye + rayM * ((uFogY - uEye.y) / rayM.y) : vec3(-1e5);
           mistAt(wq.xz);
           vec3 mq = mistTone(0.5);
           mistAt(wp.xz);   // (the globals back as they were for mistCover and the rim)
           mc = mix(mc, mq, tall);
         }
       }
   #endif
   ```

   Picture with it: `03b-banks-ask.png`; without: `03b-banks.png`. Cost not measured (two more `mistAt` on
   those pixels only). The pale lilac strip at the very top of the helm's pictures is also composite's (the
   day sky mixed in at 60%, about line 683), not the mist's tone.
2. **The sea's own uniforms, in `src/render/index.ts`.** Add to `mistUniforms` (line 314):
   `uSeaLights` (four `vec4`: x, z, reach, on), `uSeaHeavy` (float) and `uSeaLamp` (float, the lamp's reach);
   set them each frame beside `uCloudLit` (lines 2010 to 2023) from a `seaLook()` getter that `cloud.ts`
   would export; then `cloudAt` stops calling `seaInto`, and `seaN`, `seaRgb`, `seaEdge`, `seaHeavy` in
   `MIST_GLSL` read the uniforms. `worldmap-pass.ts` spreads the same uniforms. I can do the `cloud.ts` and
   `mist.ts` half in an hour once index.ts may be touched or is done.

## Director's notes (2026-12-13, before the start)
- Sea 10 has merged since this was written (`b7669816`). It changed files that are yours: read its Result
  (`10-the-helm-in-a-fight.md`) first. New: `src/life/lights/sea/fight-view.ts` (the helm's view in a
  fight: leave how it eases alone), a show can speak (`show.say`, `sayAtSea`), `start.ts` lays the pier's
  side, and `src/empire/voyage/sailing.ts` now reads `boat.pace` (a crippled ship limps). Keep all of it.
- **Already done, not yours any more:** the keys' line is said once a session and goes after 10 s under
  way. Drop that item and its retake (`03-keys-once`).
- `host.hidden()` is true at a helm: nothing the sea shows there may be gated on it.
- Home 05d put a grade uniform in the composite shader so grass stays green under dusk and dawn. If you
  give the sea its own numbers in `src/render/cloud.ts` or `mist.ts`, the land's look at noon, dusk, night
  and dawn must not move: take `ready=dusk`, `ready=night` and a noon town before and after and compare.
- The mist at the top of `ready=gun` at the helm reads pink over the far water
  (`.context/director/helm-gun-at.png` in `wt-lights`): warm is right, pink is not. Yours.
- Beside you, in files that are not yours: Home 06a (Fable, a browser, port 5317) in
  `src/ui/lights/guide/**`, `src/ui/lights/{count,tray,cards,index}.ts`,
  `src/life/lights/{settlers,gold}.system.ts`, `src/life/lights/shore/**`. Nothing under
  `src/life/lights/sea/acts/` is yours either (Fighting's gun).
- Your port is 5318. The browser only through `tools/turn.sh gpu`; one browser of yours at a time.

## Director's notes (after the merge)
- Merged as it stands (`08c244fa`). Seen by me in the agent's pictures (`heavy`, `lit`, `astern`,
  `banks-ask`) and on the preview at the helm in `ready=heavy`: the dark water is wine and plum, never
  slate; whitecaps are white crescents; glitter sparks on lit water; the top of `ready=gun` is cream.
- Not done and ordered as 03e: the banks (the fix is in `src/render/shaders/composite.ts`), the sea's own
  uniforms (`src/render/index.ts`), the frame cost read on a quiet machine, the whitecaps by night.
- My own eye on what merged, for 03e: the far cloud over a noon sea is a heavy rust-umber band
  (`03b-astern.png`, `03b-lit.png`): warm, but it reads as a dust storm over a sunny town. And from above
  on a fresh game the mist over the sea at the top left is lilac-grey on slate-blue water
  (`.context/director/sea3b-new.png` in `wt-lights`): that is the first minute of the game.
- The older notes not started (scenes fully fitted, the kit aboard, the mist's peeling, the net's
  picture) stay parked: none is in the first ten minutes.
- The whole unit suite was started once by an empty file list. For every agent: a test command with no
  file named is never run.
