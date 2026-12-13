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
