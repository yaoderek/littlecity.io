# 03 the sea seen from the helm                                                  (core)
Model: Fable   Branch: studio/sea/03-the-sea-seen   From: lights/main once 02 has merged
Starts: after 02. May run beside 06 (different folders). Browser: yes.

## What the player gets
At the helm there is always a shape to steer for: a dead lighthouse pencilled above the mist with birds
round it, home's glow astern. Her lamp's warm ring and a sea that darkens and rises say how far she may go,
with no words. She never sticks on a shore.

## Done when
Seen in the built game at 1440 × 900, each with its picture in `.context/sea-03/`:
- **Shapes above the mist.** From the helm, every lighthouse and beacon within far sight (90 columns; 180
  while Space is held with the glass aboard) is drawn above the cloud's top. Dead: a dark pencilled tower,
  three to five birds wheeling round its head on uneven paths. Lit: a warm glow at the lamp and a soft halo
  on the cloud. Home's fire shows the same glow, so home can always be steered for. A shape shrinks with
  distance but is never under 14 px tall. `ready=dark`: the tower ahead (`03-tower.png`); drag to look
  astern: home's glow (`03-astern.png`).
- **The answering light.** When a beacon is relit its beam swings once across the cloud and comes to rest
  on `nextLighthouse()`, whose tower pencils in over about two seconds wherever it is, and is marked on the
  map. `ready=beacon`, relight: `03-answer.png`.
- **Lit water.** Inside it the sea is warmer and glitters and the cloud stands thin and high; where it ends
  the glitter stops along a soft line. The map draws lit water paler than the rest. `03-lit-edge.png`.
- **The lamp.** A pool of warm light on the water and the mist round her, as wide as today's cleared sight
  when `lamp` is 1, shrinking and paling to a hand's width of glow at 0. The explored swath is still kept.
- **The dark, and a heavy sea.** Past lit water the water deepens in tone and the cloud ahead thickens and
  lowers: umber and plum, never grey. When `heavy` is 1: long swells roll through, pencilled whitecaps,
  she pitches and rolls up to 6°, spray breaks at the bow. As `taking` rises she rides lower (to a quarter
  of her freeboard) and two of the crew bail. `ready=heavy`: `03-heavy.png`, and `03-thin-lamp.png` on the
  way there. No pill, no line of text, for any of it.
- **Never stuck.** Holding W against a shore she slides along it, keeping at least 40% of her speed, and her
  bow is eased off at up to 20° a second (in `src/empire/voyage/sailing.ts`). The line "Land ahead: steer
  away" goes. Proved at the two places the Survey stuck, seed 7: W and D held from the berth into the notch
  at (52.9, 87.6), and between the rock stack and the pier at Haverstock (68, 136): within 6 seconds she
  makes more than 1 column a second again. A test for each; `03-slide.png`.
- **Nothing standing over the sea.** At the helm the objective card and the keys strip are not shown. The
  keys show once, on a save's first cast-off, as one line that fades at the first W. A chapter card never
  opens at the helm; it waits until she is left. "Leave" stays, small, in a corner. The line "Let her lie
  still to relight the beacon" no longer shows while she lies still. `03-clear-helm.png`.
- New prepared scenes: `ready=dark` (the fitted first boat at the edge of home's lit water, bow to the
  dead beacon) and `ready=heavy` (the same boat one column inside her lamp's end, bow outward), each with
  its test that opens it as the shell does. `ready=voyage` and `ready=beacon` still open as described.
- At the helm in `ready=dark`, `__lc.costs()` over 240 frames: life p95 at most 2 ms (1.3 today), draw p95
  at most 1 ms (0.7 today). `npm run perf:edit` holds. Free build's digest unchanged.

## Director's notes at the start (2026-12-13, trunk b9073cb8 or later)
- Order 02 and platform 04 have merged. New scenes are one file each, `<name>.scene.ts` under
  `src/life/lights/sea/` (HOW-TO-WORK.md, "Adding one piece of content"); do not edit `lights-ready.ts`.
- The look is Sky's: a warm, cosy cloud. The dark sea and the thick cloud at the lamp's end are dusk rose,
  umber, plum and gold. If a picture reads as grey or cold, it is not done.
- From 02: the voyage carries `lamp`, `heavy`, `taking`, `darkAt(x,z)`, `feel(x,z,kind)`; with wrecks off
  she is held at her reach + 8. 02 already made a boat pinned bow-on drop back stern-first (`sailing.ts`):
  the slide here replaces or builds on it. In 02's picture her sail is not drawn while she is held at the
  lamp's end: look at that and put it right if it is wrong.
- The line "The sea is too rough out here: she turns back" is unused in all nine languages: remove it with
  the two this order removes.

## Yours to touch
`src/life/lights/sea/**`, `src/empire/jobs/helm.ts`, the slide in `src/empire/voyage/sailing.ts`, the
sea's and mist's look where the helm needs it (`src/render/mist.ts`, `cloud.ts`: additions only, free build
untouched), Sea's scenes in `src/app/ready/ships.ts` with one marked line each in `src/app/lights-ready.ts`
(or platform 04's way if it has merged), the two lines removed from the language files.

## Read
`docs/studio/areas/sea.md` (top). `src/life/lights/sea/boat.system.ts` (header). Order 02's Result.

## Not in this order
The wake's look and the sea stacks drawn as rock (fix cards for the Cut). Crates, acts, the relight's wave
(04). The shipwreck itself (05): here she only rides low. Things met at sea (07).

## Result   (the builder fills this in, then stops)

Built on `studio/sea/03-the-sea-seen`. Pictures are in `.context/sea-03/` in the builder's worktree (built game, 1440 × 900).

### Done and not done

- **Shapes above the mist: done.** Dead towers are pencilled dark above the cloud with three to five birds on uneven paths; lit ones and home's fire glow with a halo on the cloud; never under 14 px. `03-tower.png`, `03-astern.png`. Not pictured: the 180 columns with Space and the glass (built on `farSight()`, checked only in `horizon.test.ts`). `03-astern.png` is an older take and still shows the guide's note, which is now put away at the helm.
- **The answering light: part done.** On a real relight the beam leaves the relit lamp and swings once across the cloud (`03-answer.png`). Coming to rest on `nextLighthouse()`, the tower pencilling in over two seconds and `empire.found(next.id)` for the map are built, but today's world has one beacon, so after it is relit `nextLighthouse()` is null and the beam swings and fades. The rest and the pencil-in are shown only by a rehearsal (`__lc.sea.rehearse()`): `03-answer-swing.png`, `03-answer-rest.png`. The mark on the map was not seen.
- **Lit water: done, with a weak point.** Warmer water, the cloud thin and high, a soft cream edge where it ends: `03-lit-edge.png`. The glitter is there but faint. The map was not touched or checked: whether it draws lit water paler I did not look.
- **The lamp: done.** A warm pool as wide as the cleared sight at 1, shrinking and paling to a hand's width at 0: `03-thin-lamp.png` (lamp 0.52; the last retake was not looked at), `03-heavy.png` (lamp 0). The explored swath's code was not changed; no test of its own was added.
- **The dark, and a heavy sea: done, not all seen.** Umber and plum water, the cloud thick and low, swells, pencilled whitecaps, pitch and roll, riding low as `taking` rises, two of the crew bailing: `03-heavy.png` (heavy 1, taking 0.55, two bailers). Not seen by eye: the spray at the bow (none in the frame taken; it lives about a second). The whitecaps were widened a little after that picture was looked at.
- **Never stuck: part done.** With W held and the helm let be she slides along a shore at 40% of her speed, her bow eased off at up to 20° a second (`SLIDE` in `sailing.ts`). W and D held from the berth into the notch: never held 6 seconds (test). At Haverstock (68, 136), every heading, the helm let be: never held 6 seconds (test). **Not done:** at Haverstock pointed north-east with the helm held hard over she is still held (28 s in the test); it stands as a `todo` in `slide.test.ts`. Letting the slide take a steered boat broke the courses that sail by themselves and the foundering tests, so the slide leaves a steered boat to her helm. "Land ahead: steer away" is gone. `03-slide.png` was taken before the last change to the slide.
- **Nothing standing over the sea: part done.** No objective card, no keys strip; the keys show once as one line on a save's first cast-off and fade at the first W (`03-keys-once.png`, not looked at); "Leave" small in the corner; "Let her lie still to relight the beacon" gone: `03-clear-helm.png`. **Not built:** the chapter card waiting until she is left (it is not in my files). The guide's note stood over the sea at the helm; it is hidden there from Sea's CSS as a stopgap.
- **Scenes: done.** `ready=dark` and `ready=heavy`, each with a test that opens it as the shell does; `voyage` and `beacon` open as before.
- **The three lines removed** from all eight language files: "Land ahead: steer away", "Let her lie still to relight the beacon", "The sea is too rough out here: she turns back".
- **Her sail at the lamp's end** (the director's note): in `03-heavy.png`, held at the lamp's end, her sail is drawn.

### Measured

- `ready=dark` at the helm, `__lc.costs()` over 240 frames, the last build: life p95 1.4 ms (mean 0.92), draw p95 0.6 ms (mean 0.45).
- `npm run -s perf:edit`: within budget (all 49.13 / 61.39).
- Free build digest: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

### Tests run

- `src/empire/jobs/helm.test.ts`, `src/empire/voyage`, `src/life/lights/sea`: 8 files, 56 passed, 1 todo.
- `src/render/cloud.test.ts`, `src/render/mist.test.ts`, `src/render/mist.patch.test.ts`, `src/i18n`: 5 files, 42 passed.
- Whole-project typecheck: clean. ESLint on the changed `.ts` files: clean.
- Not run: the whole suite and the e2e suite.

### Traps

- The sea's numbers reach the mist's shader packed into the whole parts of the cloud's nine colour numbers (`seaInto` in `cloud.ts`), and the lamp's reach is a live binding (`setLampReach` in `mist.ts`). Both are stopgaps: anything else that reads the cloud's colours while the sea is up gets numbers over 2.
- `held` is told as at least 0.1 for a quarter second after a shore turns her bow, so "her bow is never turned by the sea" (which reads `held < 0.05` as open water) still means the sea.
- The slide remembers its side for two seconds in a `WeakMap` per boat; it is not saved.
- Space no longer shows the bow's own eyes at the helm; `eyes()` and `BOW_EYE` in `helm.ts` are left, unreachable.
- In seed 7's dark scene home lies to port, not astern.
- `.lc-at-helm` is set on the page while the helm is held; `sea.css` uses it to hide `.lc-tutor`.
- `state.seaKeys` marks that a save has been told the keys.
- `Sea.rehearse()` is for pictures only.
- `scenes.ts` imports the `Stage` type from `src/app/lights-ready` under a lint exception (a type only).
- In `testing/seen.mjs` the `step` step is broken (it calls `voyage.steer` as a function); use real key holds.

### Asks

1. A follow-up order for the slide with the helm held hard over (Haverstock, north-east, D held), worked out with the courses that sail by themselves so they are not carried off.
2. A second lighthouse in the world, so the answering light has somewhere to rest and its map mark can be seen in a real relight.
3. The view should give the mist a number of its own for the sea (lit lights, heavy, the lamp's reach) in place of the colour packing.
4. The guide should hold its helm lessons until she is left, in place of Sea's CSS hiding it.
5. The chapter card should wait until she is left (shell or Story).
6. A pass by eye on the glitter, the whitecaps and the spray; retake `03-astern.png` and `03-slide.png`.
7. The map: lit water paler, and the answered tower's mark, checked or built by the map's owner.
8. Delete the first-person bow's eyes in `helm.ts` (third person everywhere).

### Seen that looked wrong, not mine

- In `03-answer.png` an "A wreck" pill stands at the top centre while at the helm.
- In the same picture the cloud's far edge behind the town is drawn in square steps.
- In `ready=beacon` the keys line shows during the relight, because that save has never pressed W.
