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

Builder, 2026-12-13. Pictures are of the built game at 1440 × 900, in `.context/sea-03e/` of the worktree
`wt-studio-banks` (`before-*` at the start, `after-*` at the end; the script is `.context/sea-03e/shots.mjs`, 03b's
`second.mjs` with this order's runs).

**Done**
- **The far cloud by day is light** (`after-firstlight-astern.png`, `after-gun.png`; `after-heavy.png`, `after-dark.png`).
  The far cloud is sunlit where the look passes over lit water: from inside lit water whichever way she looks, and from
  the dark toward a lit light across the width of its water (`seaAcross` in `mist.ts`, set after `mistAt` in the composite's
  helm branch; from above and on the map it follows her lamp, `seaCalm`). Astern at home from Firstlight: cream to peach
  with an amber underside; to the far left, over the dark, it is still rose. The gun: cream and peach. Heavy: the same to
  the eye as before. Dark: the dark water as before, the bank past it peach where it was rust.
- **The first minute from above** (`after-new-7.png`, `after-new-12.png`, `after-dusk.png`, `after-night.png`). The mist
  is cream and peach by day and plum by night (the undersides' blue and red change places while a sea is told, the night's
  keys go to plum, and the thin veil over unexplored water at the lit edge is half as thin). The lit ground's mean colour
  in a 400 × 300 box at the middle, before and after: seed 7 175.1 171.4 97.1 and 175.2 171.5 97.2; seed 12 168.1 159.6
  107.4 and 168.3 159.8 107.5; dusk 189.0 199.1 141.4 and 189.0 199.0 141.3; night 171.8 111.3 99.4 and 171.4 111.1 99.5.
- **The sea's numbers have a place of their own**, but for one line (see Not done). `uSeaLights` (four of x, z, reach, told),
  `uSeaHeavy` (x heavy, y whether a sea is told) and `uSeaLamp` (her lamp's reach, 0 with none out) are in `mistUniforms`
  and set beside `uCloudLit` from `seaLook()`; the view draws from `cloudPlain`; `MIST_GLSL` reads the uniforms and no
  number out of a colour (`seaN`, `seaRgb` are gone). Pictures before and after it the same to the eye (`cloud-*` against
  `own-*`: mean difference about 1 in 255, the moving marks).
- **By night** (`after-night-helm.png`, `after-heavy-night.png`). Glints and whitecaps are moonlit lilac. `ready=night`
  has no mended boat (`takeHelm()` is false there), so the pictures are `ready=voyage&at=night` at the helm (76 glints)
  and `ready=heavy&at=night` (68 caps).
- **The cost.** `ready=dark`, 300 frames a reading, life mean / p95 and drawing mean / p95, in ms. Before: 1.080 / 1.4
  and 0.594 / 1.1; 1.031 / 1.3 and 0.520 / 0.7; 1.049 / 1.5 and 0.539 / 0.8. After: 1.137 / 1.6 and 0.792 / 1.2;
  1.062 / 1.4 and 0.512 / 0.8; 1.053 / 1.5 and 0.538 / 0.8. The first reading of a sitting is the page settling; the
  second and third are level (drawing 0.530 before, 0.525 after). All three: 0.551 before, 0.614 after, a rise of 0.06.
  This clock is the main thread's time in the draw call, not the graphics card's time in the shader: it cannot see what
  the banks' one more texture read costs a pixel. The banks' fix is already the half: 03b's sketch was two whole `mistAt`
  reads, this is one read of the field (`mistToneBehind`), and only for un-seen land standing above the cloud.
- **Free build is not touched** (`before-free.png`, `after-free.png`: the same to the eye; 589 pixels of 1.3 million
  differ, the boats and birds). The line prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. Every new line of the
  composite is inside `#ifdef LIGHT_MIST`, which the view defines only once an Empire has handed it a mist; the night
  marks ask besides for `uSeaHeavy.y`, which is 0 until a sea is told.

**Not wholly done**
- **The banks are soft: mostly.** (`after-beacon.png`, `after-beacon-round.png`, `after-dark.png`,
  `after-firstlight-astern.png`, `after-landfall.png`.) The pale stepped hills are gone into the bank (behind the crane,
  the windmill town's cut-out, the top right of `dark`), and the strip at the top is warm peach and cream, not lilac.
  What is left: in `after-beacon-round.png`, along the horizon (x 680 to 830 and 1100 to 1400, y 240 to 300), faint
  level slabs still show in the bank, a shade off it, and in `after-beacon.png` a striped lighthouse nobody has seen
  shows faintly at x 305, y 340. I tried making the cloud whole over such hills against the horizon and letting them take
  the sky: no change to the eye, so it is not in. I did not find what draws those slabs. From above (`landfall`) nothing
  moved (the banks' lines are the helm's only).
- **`seaInto` is not out of `cloudAt`.** `src/life/lights/sea/horizon.test.ts` (not mine) asserts that `cloudAt` packs
  while a sea is told. `cloudAt` is now `cloudPlain` with `seaInto` on top, and nothing drawn calls it.

**Tests run** (files named): `src/render/cloud.test.ts`, `mist.test.ts`, `mist.patch.test.ts`, `grade.test.ts`,
`src/empire/voyage/founder.test.ts`, `voyage.test.ts`, and `src/life/lights/sea/` `eye`, `fight-view`, `horizon`,
`landfall`, `limp`, `scenes`, `slide`: 13 files, 115 tests, all pass. `tsc --noEmit` clean. eslint clean on
`composite.ts`, `index.ts`, `cloud.ts`, `mist.ts`. `meshes.ts` is not changed.

**Traps**
- The cloud's keys in `cloud.ts` are held by `cloud.test.ts` ("blue above red", "night is a blue-violet"), so the warm
  undersides and the plum night are laid in `mistTone` while a sea is told, not in the keys. The warm underside fades
  under rain (`uMistSky.w`) but not under settled snow.
- The sea's marks are meshes coloured once and self-lit, so they cannot know the hour. The night's tone is given in the
  composite to what is self-lit, white (every channel over 0.85), at the water (under `uFogY + 0.8`) while a sea is told.
  A white self-lit thing of another kind down at the water by night would be toned too; a fire and a window are not.
- The uniforms carry exact numbers where the packing rounded to half columns and 63 steps of heavy.
- With no lamp out but other ships parting the cloud, the old `seaPool` took the first other ship for her lamp; `uSeaLamp`
  ends that.
- `ready=beacon` looks out over the dark, so its far cloud keeps the deep amber by design; only the home side is light.

**Asks**
1. `src/life/lights/sea/horizon.test.ts`: drop the two tests of the packing (or turn them to `seaLook()`), then delete
   `seaInto` and make `cloudAt` plain (`cloud.ts`, three lines).
2. The slabs left on the horizon in `after-beacon-round.png`: someone to find what draws them (they may be the far
   terrain's own pass, not the composite's mist).
3. `src/life/lights/sea/boat.system.ts`: hand the marks the hour (a tint, or not self-lit by night), and the composite's
   night lines for them can go.
4. `src/render/worldmap-pass.ts`: `MapShared` does not name the three new uniforms; they reach the map through the
   spread at run time. Add the names.

## Director's notes (after the merge)
- Merged whole (`40463dbb`). Seen by me in the agent's pictures (`after-beacon-round`,
  `after-firstlight-astern`, `before-` and `after-new-7`) and on the preview at `40463dbb`: a fresh
  game's mist is cream and peach where it was lilac-blue; at the helm in `ready=beacon` the sky is cream
  and the bank amber; `ready=night` is plum with the fire's own warm light. The land did not move.
- Not met: "anywhere". Faint level slabs on the horizon in `after-beacon-round.png`, and a striped
  lighthouse nobody has seen showing faintly in the bank in `ready=beacon` (x 305, y 340 at the helm). A
  fix card on the board, not urgent: a sharp eye finds them, a player sailing does not.
- Asks 1, 3 and 4 (the packing tests in `horizon.test.ts` and `seaInto`; the marks told the hour from
  `boat.system.ts`; `MapShared`'s three names) are one small Sea card, "the sea's loose ends", logic
  only, written when a sea order next opens those files. Nothing a player sees waits on it.
- The cost was read on the main thread only. Derek's own play at 1440p is the reading that counts: ask
  him about the helm's smoothness when he next sails.
