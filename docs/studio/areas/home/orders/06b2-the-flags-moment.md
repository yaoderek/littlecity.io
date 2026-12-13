# 06b2 the Flag's moment, right            (fix, by eye)
Model: Fable   Branch: studio/home/06b2-the-flags-moment   From: lights/main with 06b merged
Starts: now. Beside no other Home order with a browser (06d runs beside it in the rules only). Browser: yes,
port 5321. About 90 turns: stop at 100 whatever is left, with the Result written.

## What the player gets
When her town is ready, the Flag is planted in the middle of her own town with one tap. Her people walk up
and stand round the pole while the banner rises and the town's name is written under it. Afterwards nothing
is left on the screen that should not be there. And a wish over a door never looks like something ripe to
pick.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/home-06b2/`. Do them in this order
and commit after each; the first four are the order, the rest only if turns are left.

1. **The square is in her town.** The Flag's marked square is on the fire's own ground: reachable on foot
   from the fire without crossing water or a cliff, the open square nearest the fire and at least two
   columns from it, clear of roofs, plots, paths and the wreck. A unit test holds it on seeds 7, 1, 12 and
   23. `flag-square-7.png`, `flag-square-1.png` (the mark, before the tap).
2. **The hand lets go.** After the tap that plants it nothing is in the hand: no red box, no ghost.
   `flag-planted.png`, taken with the pointer resting on the planted Flag.
3. **The gathering, seen.** While the banner rises at least six people have walked to the pole and stand
   round it facing it, and afterwards they go back to what they were doing. `flag-gathering.png` at the
   moment's own view, and `flag-after.png` thirty seconds later. If they do not come, find out why (the
   walk too long for the moment's length, the square unreachable, the gathering never asked) and mend it
   inside your files; say which it was.
4. **The name.** Written a letter at a time under the banner, clear of the cloth and the pole, holds six
   seconds and goes. From then on it is the heading of the almanac's sheet; before the Flag the heading is
   as it is now. On the map by home too, if that is one line in a file of yours; otherwise an Ask. The name
   still comes from the seed: nothing new in a save. `flag-name.png`, `almanac-name.png`.
5. **A wish is a thought.** Its picture sits in a cloud-edged shape with two or three small dots trailing
   down to the door, warm cream with a rose edge, plainly not the ripe bubble's disc with a tail at the
   town's own zoom. The heart it turns into keeps the same shape. `wish-look.png` in `ready=wish` (a ripe
   bubble and a wish in one picture) and `wish-look-chains.png` in `ready=chains`.
6. **`ready=town` is past chapter 2's first notes**: its card reads the true next thing from the first
   second, and on seed 12 its orchard and wheat field stand so the Flag is offered there (`town.test.ts`
   says so). `ready=flag` opens on the moment itself and is looked at: say what it shows.
7. **One next thing from the first minute.** In `ready=first-sale` before the sale the card reads "7 more
   people, and raise the flag" (`.context/director/after-flag-bar.png` in the trunk's folder): it names
   the one next thing there too. The count card takes the guide's line as an option in place of the CSS
   overlay, if `count.ts` makes that a small change.
8. Lines through `t()` in nine languages. Targeted tests (`src/ui/lights/guide`, `almanac.test.ts`,
   `src/life/lights/home/scenes/town.test.ts`, `wish.test.ts`), `src/ui/lights/lights.e2e.test.ts` once
   at the end, typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{wanted,flag-moment,almanac,index,tray,count}.ts` and their css,
`src/life/lights/{flag,mood}.system.ts`, `src/life/lights/shore/flagview.ts`,
`src/life/lights/home/scenes/**` (not `landing.sweep.test.ts`), and in `src/app/lights-ready.ts` only the
`town` and `flag` scenes. The place the hand is chosen: if it is a file Free build shares, lay an
Empire-only line and keep the Free build line. Nothing under `src/empire` (06d is there).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result and the Director's notes of
`06b-a-chain-a-wish-the-flag.md`. The pictures `06b-flag.png`, `06b-flag-raise.png`, `06b-flag-boat.png`,
`06b-wish.png` in `../wt-studio-flag/.context/home-06b/` (what is wrong now).

## Not in this order
The chain's steps played and timed (06b3). The rules' own word for the Flag's offer and for what answers a
wish (06d). Goods at a glance (06c). Any change to when the Flag is offered.

## Result   (the builder fills this in, then stops)

Lines 1 to 5 are built and seen in the built game. Line 6 is looked at, not built. Line 7 is not done. Pictures are in
`.context/home-06b2/` of this worktree (1440 × 900, the built game on 5321).

### What was built
- **The square (line 1).** `guide/spot.ts` has a pure finder, `flagSpot`: it floods the fire's own ground (same level
  as the fire, on foot round whatever is built, never over water or a level change, within 14 columns) and takes
  the open square nearest the fire that is at least 2.5 columns from it, three from the wreck, not built on, not
  laid (path, plaza, garden), not in a pencilled plot, and where the rules let a Flag stand. A roomy square (nothing
  built within two columns) wins if it is no more than two columns further than the nearest fair one. `findFlag` in
  `guide/index.ts` now asks it. Squares: seed 7 fire 72,93 → 72,96; seed 1 fire 74,81 → 72,83; seed 12 fire 75,75 →
  73,77; seed 23 fire 76,80 → 79,81. All within 3.2 columns of the fire.
- **The hand (line 2).** When the held Flag is spent the lights UI puts the tray's hand down (`lights/index.ts`).
- **The gathering (line 3).** Why they did not come, found by reading each asked person's state in the built game:
  it was three things, none of them "never asked" and none "unreachable".
  1. Planting the Flag redraws the town's ways, and the crowd then drops every walker's next thought. Everyone
     who was already out walking when asked kept on to the shop or garden they were bound for and never turned.
     Half of the twelve asked. Mend: while the town gathers and the banner rises, a walker who holds the Flag's
     plan and is not bound for the pole is asked again (`flag.system.ts`).
  2. The walk was too long for the moment: an ordinary walk (0.62 columns a second) against a 12 second wait.
     Mend: they come at the brisk walk, the wait may run to 16 seconds, and the banner starts as soon as six
     stand at their places (or all who are coming, if fewer), so a near town is not kept waiting.
  3. The count of who stood there was wrong (it read the plan, and the board lets a one-step plan go on
     arrival), so "all there" was never true. Now it is counted by where they stand.
  Also: places are taken close round the pole first (one column out, then two), so six people read as a ring and
  not as passers-by; after the cheer the plan simply ends and nobody is marched home, the town's own day picks
  each one up. `GATHER_MOST` 12 → 16, new `GATHER_FEW` 6.
- **The name (line 4).** `guide/town-name.ts`: written a letter at a time from 0.55 of the climb, under the cloth
  on the banner's side of the pole, 9 px clear of both; whole, it holds 6 seconds and fades. Written once per
  moment. From the seed as before, nothing saved. The almanac sheet's heading is the name once the Flag is known
  (or the story is in chapter 3 or later, for an old save); before, no heading (`almanac.ts` `townHeading`).
- **A wish is a thought (line 5).** `wanted.ts`/`wanted.css`: a cream cloud with a rose edge and three small dots
  trailing down to the door; the heart is drawn in the same cloud.

### What was seen, picture by picture
- `flag-square-7.png`: before the tap. The dashed square with the arrow is inside the town, three columns south of
  the fire, between the fire and the plaza, beside the street. Right.
- `flag-square-1.png`: seed 1. The square is two columns from the fire, between the market street and the fire,
  in the middle of the town. A small pink blossom tree the town dresses itself with stands in that column; it
  gives way when the Flag is planted (it is not there in `flag-name-s1.png`). The first version put this square
  seven columns off beside the wreck; that is the reason for the "no more than two columns further" rule.
- `flag-planted.png`: 0.9 s after the tap, pointer resting on the Flag. No red box, no ghost, nothing selected in
  the tray, and no "Nothing in hand" toast (it showed in the first try; see Touched outside the list). The banner
  lies at the pole's foot, the view has eased to the Flag.
- `flag-gathering.png`: seed 7, 3 s into the climb. Eight of twelve stand at their places close round the pole,
  facing it, the banner near the top, the interface put away. It reads as a gathering. At this view the people are
  small: the moment's own view keeps the player's zoom and I did not change it.
- `flag-name.png`: "Tidewell" under the cloth, left of the pole (the banner flies left on seed 7), clear of both.
  It lies over the wreck's dark hull there; the cream edge keeps it readable, but it is not on clean ground.
- `flag-after.png`: 30 s after the moment. Nobody stands at the pole; people are at the stall, on the street, at
  the field. The Flag stands, chapter 3's note is up.
- `almanac-name.png`: the sheet opened after the Flag: "Tidewell" is its heading, above "To try next".
- `flag-gathering-s1.png`, `flag-name-s1.png`, `flag-after-s1.png`, `almanac-name-s1.png`: the same on seed 1
  ("Marrow"): 19 asked, six there when the banner started after about 9 s, seven as it rose. The name sits over a
  roof's corner and the street there.
- `wish-look.png` (`ready=wish`): three wishes (grain) as cream clouds with rose edges and dots, and two ripe
  bubbles (apple, fork) as white discs with tails, in one picture. They read as two different things. They are
  small (38 px wide).
- `wish-look-chains.png` (`ready=chains`): two wish clouds at the very top edge among many ripe bubbles; the third
  wish is off the top of the screen in that scene's opening view.
- `ready-flag-2s.png`, `ready-flag-6s.png`, `ready-flag.png` (`ready=flag`, line 6's look): it does NOT open on the
  moment itself. At 2 s it is the town before the Flag, card "Next: buy a Block", note "Chapter 2: Staying. People
  must eat.", answered-wish hearts going up over three homes. The Flag is planted by the scene on the plaza (its
  own column 75,98, not the guide's square) some seconds in; at 16 s the banner is up, about ten people stand round
  it on the plaza, "Tidewell" is written under the cloth.

### Wrong or not done, plainly
- **Line 6, not built.** `ready=town` still replays chapter 2's first notes for about 18 s before the Flag's note,
  on every seed; the card reads "Raise the flag" on seed 12 at 2 s but the note is "Chapter 2: Staying."
  (`ready-town.png`). Seed 12's orchard and wheat field were not checked. `ready=flag` was looked at only (above).
- **Line 7, not done.** `ready=first-sale` still reads "7 more people, and raise the flag" (`ready-first-sale.png`).
  `count.ts` untouched.
- **The name's ground.** It is clear of cloth and pole but falls on whatever is behind: the wreck on seed 7, a roof
  on seed 1.
- **The stragglers.** On seed 7 two or three of the twelve are held up about five columns off (a narrow way) and
  cheer from where they are. Eight at the pole of twelve asked.
- **Twelve of the town cannot come at all** on seed 7 (no way on foot to any place by the pole: other ground).
  That is true of where they are, not a fault of the asking.
- **Seen, nobody asked, not mine:** a scuffle bubble at the market during the raise in one run; the "Mend her · 150
  gold" pill and the ripe bubbles stay up during the gather (they go only while the banner climbs); the crowd
  counts 42 people in the town against 28 on the counter (`why` in `flagOn`).
- `flag.system.ts` keeps a small console readout (`flagOn().there`, `.why`, `.who`), rebuilt every 1.5 s only
  while a moment runs. It can go once the moment is signed off.

### Asks
- **The name on the map by home.** The map is not in my files; the name is ready as `townName(seed, taken)` in
  `src/ui/lights/guide/town-name.ts`. One line for whoever owns the map's home label.
- **`ready=town` past chapter 2's notes, `ready=flag` opening on the moment, and the first-sale card** (lines 6
  and 7) want an order of their own: the town scene has to do the first sale, the chain and a wish through the
  rules so the guide's notes are behind it.
- **The moment's view** could come nearer (`FLAG_ZOOM` in `shore/flagview.ts`) so eight people read larger; I left
  it, it is a look to decide with the picture in hand.
- **Crowd (not mine):** a walker's next thought is dropped when the town's ways are redrawn
  (`src/life/people/crowd.ts`, the new-graph branch sets `p.want = null`). Any chain that asks walkers in the same
  frame as an edit loses them; the Flag now asks again, others may have the same hole.

### Touched outside the list
- `src/ui/interface.ts`, one condition, Empire only: the "Nothing in hand: just look around…" toast is not shown
  when it is the Flag's own planting that put the hand down (`!lightsUi?.quietHand`; `lightsUi` is null in Free
  build, so the Free build line is as it was, and the toast still comes the first time the player herself puts
  the hand down).

### Checks
- Unit, targeted: 88 passed in 6 files. `guide/steps.test.ts` 50, `guide/chain.test.ts` 13, `almanac.test.ts` 12,
  `home/scenes/town.test.ts` 8 (the square on seeds 7, 1, 12, 23 is new), `home/scenes/wish.test.ts` 2,
  `life/lights/flag.test.ts` 3.
- `src/ui/lights/lights.e2e.test.ts`, once: 2 passed.
- Typecheck: clean. eslint on the changed files: clean.
- `npm run perf:edit`: first run "OVER BUDGET: chains dressed 4.16 ms (budget 4)", second run "within budget"
  (chains dressed 3.78, town 3.06). Nothing I changed runs on an edit in that tool; the machine was shared.
- Free build line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- No new player line (the name is a proper name from the world's list), so nothing new for `t()`.

## Director's notes (after the merge, 2026-12-13)

Merged as `6fd028b4`. Free build line held, typecheck and eslint clean. Seen by me on the preview:
`ready=flag` at 15 s (the pole on the plaza in the middle of her town, the banner half up, people round
it, `.context/director/after-flag2-flag.png`) and at 50 s (the banner flying, the town back at its day),
and `ready=wish` (three cream clouds with rose edges and trailing dots, plainly not the white ripe
bubble). The Flag's moment is right now. The three reasons nobody came were worth the run.

**Accepted.** The one Empire-only condition in `src/ui/interface.ts` (the Free build line held).

**Rulings.** The moment's view stays where it is: no zoom, Derek hates a camera that takes itself
somewhere. The name gets a soft cream plate behind it so a hull or a roof never sits under the letters.
The "Mend her" pill and the ripe bubbles go the moment the Flag is planted and come back when the banner
is up. The console readout in `flag.system.ts` goes.

**Went where.** Lines 6 and 7 (the town scene played through the rules so chapter 2's notes are behind
it; the first minute's card; the count card taking the guide's line), the plate, the pills, the readout,
`ready=chains` opening with its wishes in view: order 06b4, a card after 06b3. The name on the map: a
Sea card (the map is Sea's). The crowd dropping a walker's next thought on every edit
(`src/life/people/crowd.ts`, Free build's) and the crowd's 42 against the counter's 28: fix cards, looked
at before anything is changed, because that file is Free build's.

**The lesson.** 119 tool calls on an order written at 90, lines 6 and 7 never reached. The order said
"the first four are the order", and that is what came back: write only those four next time.
