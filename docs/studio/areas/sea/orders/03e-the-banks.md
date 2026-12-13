# 03e the banks, and the cloud by day                                              (fix)
Model: Fable   Branch: studio/sea/03e-the-banks   From: lights/main with 03b merged
Starts: now. Browser: yes (port 5318). About 90 turns.

## What the player gets
The mist is a soft warm bank everywhere she looks: no hill stands in it as a pale stepped cut-out, the
far cloud over a sunny sea is light and warm, and the mist round her island in the first minute of the
game is never grey.

## Why
03b made the dark water warm and stopped at two things outside its files. Read its Result (Asks 1 and 2,
with the exact lines) and the Director's notes after its merge: this order is those.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/sea-03e/`, a before and an after of each,
each opened and judged by you:
- **The banks are soft.** Un-seen land under whole cloud goes into the bank behind it (03b's Ask 1, about
  ten lines after `vec3 mc = mistTone(...)` in `src/render/shaders/composite.ts`; its try is
  `wt-studio-sea3b/.context/sea-03b/03b-banks-ask.png`). At the helm in `ready=beacon` and `ready=dark`
  and from above in `ready=landfall`: no pale flat hill with the terrain's square steps anywhere in the
  mist. The pale lilac strip at the very top of the helm's pictures (the day sky mixed in, about line
  683) is warm too.
- **The far cloud by day is light.** Over a lit noon sea (`ready=firstlight` at the helm, looking
  astern at home, and `ready=gun`) the far cloud is cream to peach with a soft amber underside, never a
  rust or umber band; the dark sea keeps the deep tones it has now (`ready=heavy`, `ready=dark`
  unchanged to the eye).
- **The first minute from above.** A fresh game (`/?empire=new&opening=0`, seeds 7 and 12) and
  `ready=dusk`, `ready=night`: the mist over the sea round her island reads warm (cream, peach, at night
  plum), never lilac-grey over slate (`wt-lights/.context/director/sea3b-new.png` is today's, top left).
  The lit land's own look must not move: compare the lit ground's mean colour before and after.
- **The sea's numbers have a place of their own** (03b's Ask 2): `uSeaLights`, `uSeaHeavy`, `uSeaLamp`
  in `mistUniforms` and set beside `uCloudLit` in `src/render/index.ts`; `seaInto` out of `cloudAt`;
  `MIST_GLSL` reads the uniforms. The mist and cloud tests pass; pictures unchanged by it.
- **By night.** Whitecaps and glints in `ready=night` at the helm are not pure white lamps on a dark
  sea: they take the night's tone. One picture.
- **The cost, read fairly.** At the helm in `ready=dark`, 300 frames, three readings before your first
  change and three after your last, in the same sitting: life and drawing, mean and p95. Drawing's mean
  may rise by no more than 0.1 ms; if the banks' fix costs more, say what it costs and what would halve it.
- **Free build is not touched by the shader.** The Free build line is unchanged, and one picture of Free
  build (`/` with a town from `tools/` or a fresh one) before and after is the same to the eye: say how
  the composite's new lines are kept to an Empire.
- Targeted tests (`src/render`, `src/life/lights/sea`, `src/empire/voyage`), typecheck and eslint clean on
  your files. Never run a test command with no file named.

## Yours to touch
`src/render/shaders/composite.ts`, `src/render/index.ts` (the mist's uniforms only), `src/render/cloud.ts`,
`src/render/mist.ts`, `src/life/lights/sea/meshes.ts` (the whitecaps and glints by night).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` on the look. 03b's order, Result and notes.
Home 05d's Result on the grade uniform in the composite (grass stays green under dusk and dawn: keep it).

## Not in this order
The mist's peeling, the scenes' fitting, the kit aboard, the net's picture. Anything in `src/ui`,
`src/life/lights/shore` or the guide (Home 06a2 is working there).

## Result   (the builder fills this in, then stops)
