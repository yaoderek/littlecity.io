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

All pictures are of the built game at 1440 × 900 in `.context/home-05b/` of `wt-studio-night`. Seed 7 unless said.

### Done
- **Dawn is warm.** `b-dawn-1.png`, `-2`, `-3` (and `-s1`, `-s12`): rose with the sea taking it first, then
  apricot, then gold on the grass, then the day; the Empire's dawn is three stops, never one blend
  (`dawnStops` in `src/render/grade.ts`). No frame is grey-violet. Honest: the half-way step turns the grass
  khaki-brown (green under apricot), warm but not lovely; the last quarter and the early day are the game's
  own pale day, paler than the afternoon before it.
- **Dusk is seen.** `ready=night` opens after the dusk, so `ready=dusk` is new
  (`src/life/lights/shore/dusk.scene.ts`, a minute before nightfall, one roof). `b-dusk-1.png`, `-2`, `-3`,
  side by side in `sheet-dusk.png`: day leaning gold, then salmon sand and a peach sea's edge with khaki
  grass, then plum and indigo with the fire's light on. The first and third are good; the middle one has the
  same khaki grass as the dawn's and is the weakest frame of the six.
- **The fire lights what is round it, in the picture itself.** `b-pool.png`. A real warm light in the
  composite shader, only compiled in an Empire: the ground goes amber at the fire's foot through rose into the
  night's plum with no edge (sampled: (232,144,80) at the foot to the night's (66,60,115) six columns out),
  the wreck's hull, the house's wall, the bank's cliffs and the people are warm on the side that faces it and
  dark on the far side, the sand has no flat band, it breathes with the flame (three slow sines, ±7%), it
  grows with each spar, and it comes on with the dark. The night's indigo and plum are order 05's, untouched.
  Good; it is the best picture of the order. What is still short: the house's door pool is still the page's
  oval (yellower than the fire's amber, two looks side by side in `b-pool.png`), and trees near the fire are
  too few on seed 7 to judge "trees facing the fire".
- **The boat that is coming is seen.** `b-lantern.png` (seed 7, at 318,201 px), `b-lantern-s1.png` (951,215),
  `b-lantern-s12.png` (895,211); all three in `sheet-lantern-1-12.png`. After the third spar: the settlers' own
  skiff with a boatman, one settler with a sack and a lit lantern at her bow, on open water, more than 190 px
  inside every edge and under no button, her lantern lighting her hull and the water under her. She is nearer
  at the fourth and fifth spar (`b-lantern-4.png`, `-5`, and the third row of `sheet-watch.png`). Good on seed
  7 (a long run in); on seeds 1 and 12 the channel is short, so she is near already and moves only about
  35 px a spar.
- **Morning finds her.** `b-morning.png`: at anchor off the wreck, lantern out, the boatman and one settler
  aboard. `b-ashore.png`: a House put up, she comes in to the bank by the fire and the settler is ashore
  (people 1 to 2 within ten seconds; on `ready=night` 2 to 3). The settlers' rule takes her for whatever boat
  it next sends (`takePromised`), so no second skiff sails in from far off. Fed fewer than three spars,
  nothing is offered and nothing changes (tested). **Not done here:** the note. The new line exists in nine
  languages (`promised.line('promised.waits')`, `src/life/lights/shore/promised.lines.ts`) and nothing says it
  yet: the guide is not mine, and in both pictures it still reads "No empty homes, so no boat comes. Add
  House blocks." See Asks.
- **Each spar is seen to matter.** `b-spars.png`: one, two and three spars side by side, the flame about 60,
  70 and 80 px tall and a little broader each time, the lit ground wider. The flame's height followed only how
  lately it was fed, so a rule was added: a fifth taller for every spar burnt (`sparTall`). Reads clearly.
- **The whole first night, watched once** (`ready=dusk`, seed 7, a line and a picture every ten seconds,
  `watch/w-00..21.png`, all on `sheet-watch.png`). The spars were fed by `feedSpar()`, one every 22 s (see Asks).
  - 10 to 52 s, dusk: one roof, the fire, two people; the picture goes from day to gold to khaki and salmon
    to plum; the fire's light is there from the half. Guide: "Pick up the House again." (wrong for this scene).
  - 63 s, night falls: indigo and plum, five hands over the spars, "Night falls. Tap a spar to feed the fire."
  - 75 to 108 s: spars one and two; the flame taller and the amber wider each time; 4 then 3 hands.
  - 120 s (third spar at 110 s): the lantern far out on the left at 318,201, the boat under it.
  - 131 to 153 s: fourth spar, she is at 458,238; 165 s, fifth spar, at 589,273 by the palm.
  - 175 s, dawn: rose and plum, the fire's light paling, "Chapter 2: Staying. People must eat."; she is at
    anchor off the wreck, lantern out.
  - 185 to 206 s: apricot and khaki, then gold and green, then the pale day; she lies at anchor throughout;
    the guide says "No empty homes, so no boat comes. Add House blocks." the whole time.
  - 207 s: a House put up beside the wreck. 217 s: she is at the bank, the settler ashore, people 2.
  - 228 to 238 s: day; she has put off again; the same wrong note.
- **A second night now:** not opened in a browser. By the rules it has no spars, no promise and no lantern;
  the fire is still a light in the picture at the strength the pool had (order 05's rule), the dusk and dawn
  are the same three steps, and the flame is not taller (`sparTall` counts only the first night's spars).
- **Frame cost.** `__lc.costs()` read every second of the watch (life ms, drawing ms). Through the night
  itself the worst was 15.8 ms of life once and 4.3 ms of drawing; usually about 1 and 0.7. The light adds
  nothing measurable to drawing. Three slow frames outside the night, none in drawing after the page is up:
  the page's first seconds (247 ms drawing, the shaders), 51 ms of life when chapter 2 opens at dawn, and
  103 ms of life near the middle of dawn (sky 456 s) in both watches. I did not trace the last two.
- **Checks (commit 49733111).** `src/life/lights/shore`, `settlers.test.ts`, `landfall.test.ts`,
  `src/ui/lights`, `src/render/warmlight.test.ts`, `src/render/grade.test.ts`: 23 files, 135 tests passed.
  Typecheck and eslint clean on my files. `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
  78d81893f0ac28b8e2fbbaa8dc179c134e945fb1. Free build's picture: `warmlight.test.ts` holds that every line
  of the shader naming the light stands inside the Empire's `LIGHT_MIST` conditional and that no light is set
  until an Empire sets one.

### Not done
- The morning note (above). The door pools as lights. Seeds 1 and 12 have only the lantern, dawn and
  morning pictures; the pool, spars, dusk and the watch are seed 7 only. The every-scene tests were not run
  with the new `dusk` scene in them (its own test opens it on seeds 7 and 12).
- The promise lasts the sitting: a page reloaded that morning has no boat at anchor (it needs a save field).
- "Two people aboard" is the boatman and one settler: one House is one home, so one settler per roof.

### Names other areas call
- `useWarmLight(slot, light | null)`, `warmLights()`, `warmAt()` (`src/render/warmlight.ts`): two lights, slot
  0 the landing's fire, slot 1 the boat's lantern. A third needs `WARM_LIGHTS` and the shader's loop raised.
- `promisedOn(stage)` (`{ phase: 'coming' | 'anchor' | 'landing', x, z, aboard }`), `lanternOn(stage)`
  (`shore/lantern.system.ts`); `offerPromised`, `takePromised` (`shore/promised.ts`).
- `sparTall(e)`, `flameTallOn(stage)` (`shore/firepool.system.ts`); `findLandfall(..., r, side)` tries the
  shore nearest `side` after the nearest one (`settlers.system.ts`).

### Traps
- The old translucent wash round the fire (`firelightMesh`, `landfall.system.ts`) mixed the day's colour back
  under the light as a dull disc with an edge; it now fades by the pool's strength. `landfall.system.ts` is
  outside this order's list: two small edits there (that, and the flame's height).
- Trust sampled pixels over the eye on a shrunk picture: a smooth gradient looked like a disc twice.
- The round lighter patch of grass about the fire by day is the Empire's lit ground against the mist, not the fire.
- `e.night` is how far through the night it is (0 to 1), not whether it is dark.

### Asks
- **Guide (Platform 07 / Home 05c):** step `homes` in `src/ui/lights/guide/steps.ts` shows "No empty homes,
  so no boat comes" on the promised morning. When `promisedOn(stage)?.phase === 'anchor'` it should say
  `promised.line('promised.waits')` instead, and say nothing of boats while she is `'landing'`.
- **Guide:** on `ready=dusk` the bottom note reads "Pick up the House again." all evening and night.
- **Someone tap a spar by hand.** In the built game a mouse click on a spar's hand (the button was on top at
  586,456 on `ready=night`) did not feed the fire within 4 s, nor in 20 s in the watch; `feedSpar()` does. I
  did not trace it (`src/ui/lights/spar-hand.ts` is not mine) and cannot say if it is the harness or the game.
- **Director's eye:** the khaki grass at the half of dusk and dawn. If it is not good enough, the fix is the
  `APRICOT` stop in `src/render/grade.ts` (a tint that leaves the green more of itself).
- The two slow frames of the morning (chapter 2 opening, and sky 456 s) want tracing by whoever owns them.

## Director's notes (after the merge)
- Seen by me in the built preview at `099f6065` (`.context/director/night-*.png`): three spars tapped by
  hand, the fire's light on the hull, the wall and the people, the boat with her lantern far out on the
  left. It is the best-looking minute in the Empire so far. Merged as it stands.
- **A tap on a spar works.** A real click lends a person who carries it; the fire is fed about 12 s later
  (`.context/director/tapspar.mjs`, spars 5 to 4 between 10 and 15 s). The agent's 4 s was too short. Any
  script that taps a spar waits 16 s.
- Short, and all in order 05d: the morning note, the note on `ready=dusk`, the khaki grass at the half of
  dusk and dawn, the door's yellow oval beside the fire's amber, the promise lost on a reload, the two
  slow morning frames.
- One settler a roof stands: "two people aboard" is the boatman and her.
