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
