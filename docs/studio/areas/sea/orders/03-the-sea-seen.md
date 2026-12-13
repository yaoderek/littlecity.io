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
