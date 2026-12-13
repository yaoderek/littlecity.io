# 08 the bar and four small things            (fix, by eye)
Model: Fable   Branch: studio/platform/08-the-bar-and-small-things   From: lights/main
Starts: when a browser is free and nobody is in the bar's files. Browser: yes. About 60 turns.

## What the player gets
An Empire's bar that shows gold and people and nothing else, with every price whole; a works scene that
opens on the works; and a guide that does not lose its place.

## What the director saw
- Every Empire picture with the bar: gold, people, and a smiling face with a number (87, 89). Derek ruled on
  2026-11-30 that the bar shows population only: no happiness score.
- `.context/director/l3-chains.png` in `wt-lights`: `ready=chains` on the new landing opens with half the
  screen grass and the bread chain at the lower edge.
- The bar's last price (the Light, 300) is clipped at 1440 × 900 once a fourth priced piece is offered.
- Platform 07's Ask: `main.ts` drops the guide's `job` when a scene opens, so the guide starts a step back.

## Done when
Seen in the built game at 1440 × 900 and 1024 × 700, pictures in `.context/platform-08/`:
- **No happiness number in an Empire.** The face and its number are gone from an Empire's bar, with the
  gap closed; nothing else reads it to the player in an Empire (the guide, the almanac, a town's card: look,
  and name what you found). Free build's bar is exactly as it is. `08-bar.png`, `08-free-bar.png`.
- **Every price whole.** With five priced pieces on offer the last price is whole at both sizes. `08-prices.png`.
- **`ready=chains` opens on the works.** Field, mill, bakery, stall and the orchard lane fill the middle of
  the screen on seeds 7, 1 and 12; no more than a quarter of the screen is empty grass. `08-chains-7/1/12.png`.
- **The guide keeps its `job`** when a prepared scene opens (a test), and the scenes that set a step open on it.
- **`ready=town` pays through `jobPaid`** like the game does (a test), in place of setting gold by hand.
- Targeted tests (`src/ui/lights`, `src/app/ready` for the scenes touched), typecheck and eslint on your
  files, the Free build line unchanged.

## Yours to touch
The Empire's part of the bar (say where the switch is), `src/app/ready/**` for `chains` and `town`, the four
lines of `main.ts` about the guide's `job`. Not `src/ui/lights/guide/**` or `almanac*` while Home 05c runs.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/platform.md` above its Log. Platform 06's and 07's Results.

## Not in this order
The stalls (a ship setting out, a scene opening, a hulk sinking): a later order. New scenes.

## Result   (the builder fills this in, then stops)
Platform 08, 2026-12-13. Three lines done and seen; one done by half; two rest on a premise that did not
hold, and say so below. Pictures are in this worktree's `.context/platform-08/` (gitignored, so not in the
commits), all from the built game on port 5317, all opened and looked at.

**Done**
- **No happiness number in an Empire.** The switch is `src/ui/lights/count.ts`: the Empire's count is its
  own file, drawn only in an Empire. The face, its number and `faceOf` / `HAPPY_NUMBER_FROM` in `words.ts`
  are gone, with their CSS. The count is a flex row and hidden gold is `display: none`, so the gap closes
  by itself in both states. `08-bar.png` (`ready=fitout`, seed 12, the one that showed the face with 54:
  now "400 +1.8/s" and "26"), `08-bar-1024-close.png`, `08-bar-no-gold-close.png` and
  `08-bar-no-gold-1024.png` (`ready=hands`, seed 7, gold hidden: the people's "3" alone, no gap).
  Free build never had the face: its strip is `src/ui/stats`, untouched. `08-free-bar.png`, and the line
  below.
  What else reads it to the player in an Empire: no number anywhere. Not in `src/ui/lights/guide/**`, not
  in the almanac, not on a town's card. One sentence still asks for it: chapter 5's goal, "Grow to 80
  people, make them happy, and launch a ship from a shipyard" (`src/empire/lights/shared/chapters.ts`,
  line 46; its `done` counts `happiness >= CH5.happiness`, line 60). It is in every chains picture. Left
  as it is; see Asks.
- **Every price whole.** The cause: the first special piece carries `.lc-group-after` (9px of margin) and
  the row's width did not count it, so the row scrolled by 9px and the last price was cut. The row now
  counts it, in an Empire and on a desktop only (`lights.css`, `tray.ts` `specialsGap()`, `index.ts`
  `fitTray`). `08-prices.png`, `08-prices-close.png`, `08-prices-1024.png`: seven special pieces, five of
  them priced (60, 117, 300, 250, 900), the last one whole at both sizes; the row measures 849 wide with
  849 of content.
- **`ready=chains` opens on the works**, on seed 7. `chainsScene` now returns the columns of its works and
  looks over them (`lookOver` in `src/app/ready/work.ts`). `08-chains-7.png`, `08-chains-7-1024.png`:
  field, mill, bakery, stall and the orchard lane in the middle, zoom 2.56. A test holds every works
  column on the screen, clear of both bars and about the middle, on seeds 7, 1 and 12 at both sizes.

**Done by half**
- **`ready=chains` on seeds 1 and 12.** `08-chains-1.png`, `08-chains-12.png`, `08-chains-1-1024.png`,
  `08-chains-12-1024.png`. The whole works are on the screen and centred, but the scene lays the bread and
  the orchard 25 columns and more apart on those landings, so the view pulls back to zoom 1.6 and 1.65,
  the works are small, and well over a quarter of the screen is grass, cliff and mist. Framing cannot mend
  that; the scene has to be laid closer. Not done.

**Not as the order had it**
- **The guide's `job`.** Nothing in `main.ts` drops the guide's `job` when a scene opens. Platform 07's Ask
  was the other way round: the guide no longer reads `job` (it asks `src/life/lights/at-helm`), so the
  shell should stop handing it over. That is what I did: `guideSource` in `src/app/main.ts` no longer has
  the `job` line. What a scene opens on is the guide's memory, `state.guide`, and that does come through
  the door whole: `src/app/ready/guide-kept.test.ts` (3 tests) opens `ready=chapter-at-helm` through
  `readyBoot` and finds the memory the scene wrote, its earlier chapters taught and its own not.
  The "step back" the director saw is something else: a scene that writes no `state.guide` opens on its
  chapter's first card (`ready=chains` on "Chapter 5: The town works", `ready=fitout` on "Chapter 3").
  That is `progressFrom` in the guide (Home's). `08-guide-kept.png` shows `chapter-at-helm` at the helm
  with the guide saying nothing, which is what the helm does; the test is the proof, not the picture.
- **`ready=town` pays through `jobPaid`.** `town()` is in `src/app/lights-ready.ts`, a shared file outside
  this order's list, so I did not change it. Its fishing and felling already go through `jobPaid`;
  `src/app/ready/town.test.ts` (2 tests) holds that: two goes of each spent, two stumps standing, a third
  go pays, a stump cannot be felled twice. The purse is still written by hand in two places. See Asks.

**Tests run** (through `tools/turn.sh heavy`)
- `npx vitest run --project unit src/ui/lights src/app/ready/work.test.ts
  src/app/ready/guide-kept.test.ts src/app/ready/town.test.ts`: 17 files, 199 tests, all pass.
- `npm run typecheck`: clean. `npx eslint` on the ten files changed: clean.
- `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps**
- The row's 9px is the same 9px as `.lc-group-after`'s margin in `src/ui/ui.css`; they are kept in step by
  hand (`specialsGap()` in `tray.ts`). Change one, change the other.
- `lookOver` assumes the map's own view: yaw 45, pitch 35, 48 units of height at zoom 1. A change to the
  camera's defaults moves every scene that uses it; the test in `work.test.ts` will say so.
- vitest swallows `console.log` here; throw to see a value.
- `ready=chapter-at-helm` puts the interface away, so no picture of it shows the guide.

**Asks**
1. Platform or the director: `ready=town`'s purse. `town()` grants 1,200 gold and 120 blocks by hand
   (`src/app/lights-ready.ts`, about line 488), and `readyScene`'s `case 'town'` then sets gold to 400 and
   blocks to 12 (about line 732). Played, the town ends on 2,850 gold. Say what the scene should open
   with, and give the file to whoever does it.
2. Platform: lay `ready=chains` closer on seeds 1 and 12, so the bread and the orchard share a screen at
   zoom 2.2 or more. `lookOver` will then frame it with no further change.
3. Home: chapter 5's goal still says "make them happy" with nothing now showing how happy a town is.
   Either the sentence or the rule (`chapters.ts`, lines 46 and 60) wants changing.
4. Home: `job?` can be cut from `GuideSource` in `src/ui/lights/guide/index.ts` (line 44); nothing hands
   it over now. And a scene that should open mid-chapter has to write `state.guide`.
5. Seen on the way, not mine: at 1024 × 700 the build bar lies over the keys' line at the lower left
   (`08-prices-1024.png`); a ship's "Trade" chip is drawn over the gold count (`08-chains-1-1024.png`);
   `ready=hands` shows the Stall's price while the gold is still hidden (Home 02b's Ask 4).

## Director's notes (2026-12-13, before the start)
- Home 05c has merged (the almanac is one sheet; `src/ui/lights/index.ts` gives it the fire's place). The
  guide and the almanac are still not yours: Home's orders are in them. If the happiness number is read
  to the player there, name the place in the Result and leave it.
- Seen since: on seed 12's `ready=fitout` the bar shows the face with 54; on seed 23 the face alone.
- Home 04's opening hides the gold count until the first sale: the bar's gap must close in both states.
- Home 04b and 05d have merged: a fresh `?empire=new` plays a 12 s storm with the bar hidden
  (`lc-hud-hidden`); take every picture from a prepared scene (`&ready=…`), which never plays it. The
  plot's chip now reads the piece's name and "+3 Blocks" (not yours).
- Sea 10 runs beside you in `src/life/lights/sea/**`; Fighting 09a in `src/empire/lights/fighting/**`.

## Director's notes (after the merge)
- Merged as it stands (`e50df727`). Seen by me on the trunk's preview: `ready=chains` opens on the works
  with no face on the bar and seven special pieces' prices whole (`.context/director/bar-chains.png`);
  the agent's `08-bar.png`, `08-prices.png`, `08-chains-7.png`, `08-chains-1.png` opened.
- The order was wrong about the guide's `job` (nothing dropped it; the line that handed it over is
  gone, which is right) and about `ready=town` (it lives in `src/app/lights-ready.ts`).
- Routed. Home 06a: cut `job?` from `GuideSource`; the Stall's price showing in `ready=hands` while gold
  is hidden; the rate beside the gold count ("+2.4/s") comes off the bar. Home 06b: `ready=town` remade
  as a scene file found by name, opening with a purse earned through `jobPaid` (the old one in
  `lights-ready.ts` retired); chapter 5's goal no longer says "make them happy". Fix cards: `ready=chains`
  laid closer on seeds 1 and 12; a ship's "Trade" chip over the goal card; the build bar over the keys'
  line at 1024 × 700.
