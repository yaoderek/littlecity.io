# Sea 41 Rain in sheets      (card)

## Derek
2026-12-23: "Rain in sheets", and "storms dont need to be on minimap": nothing on the chart.

## What the player gets
In a storm the rain comes in sheets: bands that sweep over the sea with the wind, thick and then thin, so she sees one coming, sails
into it and out of it. Inside one the far islands grey out and the water is beaten white with drops; between them it clears a little.
Gusts lean the rain; lightning lights the sheets. Rain on her deck and sails. Today it is even short dashes over the whole picture
(`ready=storm`, seen from the new helm view from above): that is what to replace.
It must look drawn by the game's own hand, never like a filter laid over it, and she must always be able to see her ship, her foes and
the warnings of strikes.

## Hard limits
Storms are among the dearest scenes on the graphics card (6.5 ms): yours may cost at most 0.5 ms more than now at 2560x1440, and less
is better. Phones get a lighter one. The Free game's rain is untouched.

## Yours
`src/life/lights/sea/hostile/**` (the storm) and the Empire's rain. Scene `storm` keeps opening; add `rain-sheets`: a sheet about to
reach her. Small job: do it well and stop.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.

## Result
A storm's rain now comes in sheets. As a storm gathers the wind it comes on is taken and kept, and bands of rain glide down that
wind over the storm, 32 columns from front to front, 17 deep, 4 columns a second: about four seconds in one, four out. The first
reaches her a second and a half after the storm breaks, so she sees it come. Rain past the storm's rim thins out over 12 columns.
- **The sheet**: streaked curtains leaning with the wind. They veil what lies far behind them and hardly what is near, so the far
  islands grey out while her ship, a whale, a foe or the glow at a masthead stays plain. Lightning lights them.
- **The rain**: long pencil strokes, thick in a sheet and few between, some pale and some graphite; gusts lean them.
- **The water** under a sheet is beaten pale, white with small drops; its front is a ragged line on the sea.
- **Her ships**: drops burst on whatever deck or sail is drawn there (read off the page's own depth), only at the helm's view.
- Nothing new on the chart. No new words. The season's own rain and snow, and the Free game's, are drawn by the old code, not touched.

**Cost** at 2560x1440, card time, old rain and new switched every 0.7 s in one running page (scene `storm`, about 340 frames each):
old median 10.24 ms, new 10.64: **+0.40 ms** (+0.31 at the lower quartile). The first cut was +2.0; one row of curtains, their
streaks read off a small baked strip and the sea's drops skipped where none show brought it down. The Mac was busy, so the plain
numbers are high (the same scene alone read 8.84); the difference is what counts. A phone draws about a third of the strokes and drops.

**Scenes**: `rain-sheets` (new: a sheet about to reach her, her bow to it), `storm` as before.
**Pictures** (`../pictures/`): `41-rain-sheets-coming.jpg`, `41-rain-sheets-next.jpg`, `41-rain-sheets-night.jpg`. Also looked at: six
frames 0.3 s apart, a phone, and the storm from above after leaving the helm (strokes and beaten water there, no curtains).

**Shared files changed**: `src/render/index.ts` (makes, tells and draws the pass, Empire's chart only),
`src/render/shaders/page-ground.ts` (`seaWild`: the beaten water; compiled only into the Empire's sea). New: `src/render/rain-sheets.ts`,
`src/render/sheet-rain.ts`, `src/render/shaders/sheets.ts`.

**Checks**: types and lint clean; the storm's tests (new: `rough-sea/sheets.test.ts`), the shader variants, `free-graph`, and the
words' two tests pass; the Free digest is `a3a8703f...`; `tools/starts.mjs`: Free, a new Empire, harbour-full and voyage all up at 60
frames a second, no page errors. Nothing of the storm's save changed.

**Not done**: the sound of the rain (done since: 41b below). The phone was looked at,
not timed. Built on `6adfb196c`; `lights/main` has moved since, and `src/render/index.ts` may need a look at the merge.

## Result 41b: the bolt and the rain's sound (on `lights/main` as of 93f215386)
- **The bolt** (`rough-sea/bolt.ts`, new) is drawn square to the eye from past the picture's top down to the masthead it strikes, its
  height and breadth worked out from the view each frame: no cut end at any tilt or zoom, at the helm or from above. A thin white core
  with its pencil edge, in a soft light laid over the page as a lighthouse's beam is. The opening's own bolts are untouched. The
  warning before a strike (glow and sparks at the masthead) is the code it was.
- **The rain's sound**: the game's own recording. In a storm its loudness follows the sheets where she is: about a fifth between two,
  full in the heart of one, rising a little before one arrives. The recording is even (1.3 dB from its loudest half second to its
  quietest), and the swell never falls at the same place in it. Measured, not listened to: Derek's ear decides.
- **Pictures** (`../pictures/`): `41b-bolt-horizon.jpg` (7 degrees down), `41b-bolt-rest.jpg` (40, the helm at rest), `41b-bolt-down.jpg`
  (54), and `41b-bolt-above.jpg` (the town's view).
- **Checks**: types, lint, 105 targeted tests (new: `bolt.test.ts`, from 4 degrees up to 80 down at three distances; the swell in
  `sheets.test.ts`); the Free digest `a3a8703f...`; `tools/starts.mjs` with no page errors. The bolt's card cost was not timed (two small
  meshes, seen a quarter of a second).
- **Shared files changed**: `src/life/lights/sound/facts.ts` (a new `patter` beside `rain`), `src/life/lights/sound/sound.show.ts` (the rain
  loop follows it), `src/render/rain-sheets.ts` (`sheetNear`).

## Result 41c: the white slivers on the water
- **What drew them**: the rough water's whitecaps (`seaWild`, `src/render/shaders/page-ground.ts`): one solid stroke along each crest, up to
  four columns long, pointed at both ends, lying across the wind. Compiled only into the Empire's sea.
- **Now**: spindrift. Fine broken streaks, a third of a column to under two long, half see-through, run off the crests the wind's way (in a
  storm, the way its sheets glide), drift with it and come and go each at its own time. In a storm they are faint, the rain saying the
  rest; in rough water without rain they are what shows the wind.
- **Looked at**: storm and rough-sea; at rest and at the horizon also six frames in a row each in the storm. Pictures (`../pictures/`):
  `41c-spindrift-rest.jpg`, `41c-spindrift-horizon.jpg` (storm), `41c-spindrift-rough-sea.jpg` (no rain, at rest).
- **Cost** at 2560x1440, old and new switched in one running page: 10.68 and 10.71 ms, no difference to speak of.
- **Checks**: types, lint, 22 targeted tests, the Free digest `a3a8703f...`, `tools/starts.mjs` with no page errors.
