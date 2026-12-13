# 05b the night and the morning, seen            (core)
Model: Fable   Branch: studio/home/05b-the-night-and-the-morning-seen   From: lights/main with Platform 06 merged
Starts: when a browser is free, after Platform 06 (it moves the landing and `ready=night`). Browser: yes.

## What the player gets
The first night ends well. The fire's light is a light, not a patch laid on the page; the boat she was
promised is a boat she can see coming; and the morning comes up warm and finds that boat lying off her
strand. Order 05 got the night's colours right (`.context/home-05/05-night.png` in `wt-studio-home5`: keep
that indigo and plum exactly) and left these three short.

## What the director saw (order 05's pictures)
- `05-morning.png`: eight seconds into dawn the whole picture is grey-violet, the pool still burning in
  the middle of it. This is the game's first morning and it is the dullest frame in it.
- `05-lantern.png`: "A lantern on the water. A boat is coming." and the lantern is an orange smudge under
  the compass button at the top-left edge. No boat. In the morning the note says "No empty homes, so no
  boat comes".
- `05-night.png`: the pool is a flat ellipse with a hard edge; where it crosses the strand it turns the
  sand a flat pink band; walls, the wreck and people inside it are not lit from the fire's side.

## Done when
Seen in the built game at 1440 × 900 on the new landing, seeds 1, 7 and 12, pictures in `.context/home-05b/`:
- **Dawn is warm.** From the first grey to full day in the time it takes now: rose at the sea's edge, then
  gold on the grass, the long shadows the day already has; the fire's pool pales as the sky lightens and is
  gone before the ground is in colour. No frame between night and day is grey-violet or washed.
  `b-dawn-1.png`, `-2`, `-3` at a quarter, a half and three quarters of the way.
- **Dusk is seen too** (order 05 never looked): the same three steps going down. If `ready=night` cannot
  show it, add `ready=dusk`, a minute before nightfall.
- **The fire lights what is round it.** The side of the roof, the wreck's hull, the people and the trees that
  face the fire are warm; their far sides are not. No hard edge to the pool anywhere, no flat colour on the
  sand, and it flickers a little with the flame. It grows with each spar as now. Do it in the picture
  itself if the engine can at the frame's cost (a real warm light, switched on only in an Empire: Free
  build's picture must be identical, with a test of that as order 05 wrote for the grade); if it cannot,
  say what stood in the way and make the page stand-in (`src/ui/lights/firelight.ts`) soft-edged and
  shaped to the ground. `b-pool.png`.
- **The boat that is coming is seen.** After the third spar: a small boat with a lit lantern at her bow,
  drawn like the game's own boats, far out on open water inside the picture (never under a button, never at
  the frame's edge: at least 120 px in from every side at the town's usual view), her lantern's light on
  the water under her. She is nearer with each spar after it. `b-lantern.png` on each seed.
- **Morning finds her.** At dawn she lies off the strand at anchor, lantern out, two people aboard, and the
  note says they will come ashore when there is a roof for them (new line, nine languages). A House put up
  then brings them ashore by the rule that already brings a boat for an empty home. "No empty homes, so no
  boat comes" is never shown on a morning when a boat was promised. If the fire went out before the third
  spar, no boat was promised and nothing changes. `b-morning.png`, `b-ashore.png`.
- **Each spar is seen to matter** (order 05 did not judge it): the flame visibly taller at one, two and
  three spars, side by side in one picture, `b-spars.png`.
- A whole first night watched once on seed 7 from dusk to the boat's people ashore: the list of what was
  on screen every ten seconds, in the Result.
- Targeted tests (`src/life/lights/shore`, `src/life/lights/settlers*`, `src/ui/lights`), typecheck and
  eslint on your files, the Free build line unchanged, no frame over 16 ms through the night
  (`__lc.costs()`).

## Yours to touch
`src/life/lights/shore/**` (the pool, the lantern, the night). `src/ui/lights/firelight.ts`. The Empire's
part of `src/render/grade.ts` and, for the light, the smallest change under `src/render/` that is off
unless an Empire is open. The settlers' rule only for the boat that waits at anchor; the one new line.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` above its Log. Order 05's Result
(`05-almanac-and-first-night.md`), all of it. Platform 06's Result (the new landing, where `ready=night` is).

## Not in this order
The almanac, the second Block, the guide's notes (05c). The storm (04b). Sound. Later nights: only the
first is this order's; say in the Result what a second night looks like now.
If at turn 110 dawn is not warm in a picture, stop the rest and finish that.

## Result   (the builder fills this in, then stops)
