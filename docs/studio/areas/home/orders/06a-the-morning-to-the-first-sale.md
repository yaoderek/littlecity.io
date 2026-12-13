# 06a the morning to the first sale: people, apples, the Stall, gold            (core, by eye)
Model: Fable   Branch: studio/home/06a-to-the-first-sale   From: lights/main with 05d and 04b merged
Starts: when a browser is free. Beside no other Home order. Browser: yes. About 140 turns.

## What the player gets
After the first night the town teaches one thing at a time, and each new thing comes on screen only when
it is its turn: the people and a roof each, apples picked and eaten, the first sale and with it gold, and
gold buying Blocks. She reaches her first coin by the notes alone and never wonders what to do next.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/home-06a/`:
- **First, what is there.** Open a fresh `?empire=new&seed=7` (the storm plays; a key after 1 s skips),
  put up the roof, sit the night through, and write down what the guide says from the morning on. Home
  05d's "They have a roof now. More House blocks bring more boats." was not seen within 35 s of the
  landing on seed 7: find out why and mend it. That note is where your steps begin.
- **The guide, four steps** (steps 1 to 4 of `06-to-the-flag.md`, quoted there in full), each one thing
  to do, its square or its thing marked, each passed by her own tap or by the town within 20 seconds of
  it, never by a clock:
  1. *People.* The settlers stand on the sand with bundles; "They need a roof each."; each walks to a
     finished home and its window lights.
  2. *The Orchard.* It comes through the almanac as 05c built it (one sheet, a tap pencils the plot),
     not as a new piece dropped on the bar. Built, a picker picks and carries a basket to the nearest
     home. One note when the first apples are eaten.
  3. *The Stall.* At the first load sold one coin rises from the Stall, once, and the gold count appears
     on the bar for the first time. It never shows a rate and no coin rises for steady income again.
  4. *Gold buys Blocks.* The Blocks count grows its price tag now, not before. She buys one.
- **Each thing arrives with its idea** (`knows`, from 02): the pieces on the bar, the price tag, the gold
  count. No morning brings more than one new thing to the bar. `06a-bar-morning-1.png`, `-2.png`.
- **Two rulings carried from 05c.** The Lookout cottage is offered only where there is a height to build
  it on. The hold on the third Block moves into `discover()`, so the guide does not carry it.
- **Scenes:** `ready=settlers` (the boat landing on the first morning) and `ready=first-sale` (a Stall
  with its first load a few seconds from sold), each with its test, on seeds 7, 1 and 12.
- **Played through.** From the opening to "buy one Block" by the notes alone on seed 7 and seed 12, in
  runs of under three minutes carried by a saved profile. In the Result: the minute each of the four
  ideas arrives, and every stretch over 30 seconds with nothing new to do or see.
- Pictures: `06a-settlers.png`, `06a-apples.png` (a basket on its way to a door), `06a-first-sale.png`
  (the coin in the air, the count just arrived), `06a-price-tag.png`.
- New lines in nine languages in `*.lines.ts` beside the guide. Targeted tests (`src/ui/lights/guide`,
  `src/life/lights/home`, the systems you touch), `src/ui/lights/lights.e2e.test.ts`, typecheck and
  eslint on your files, the Free build line unchanged. An old save from before this order still loads.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{count,tray,cards,index}.ts` and their CSS,
`src/life/lights/{settlers,gold}.system.ts`, `src/life/lights/shore/**` for the morning's note, the two
scene files under `src/life/lights/home/scenes/`, the one place `discover()` holds the third Block.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Results and Director's notes of
05c and 05d; 04b's paragraph "What `src/ui/lights/lights.e2e.test.ts` must know".

## Not in this order
The chain, the wish and the Flag (06b). Goods read at a glance, the pencil lines from a held piece (06c).
The happiness face: it is off the Empire's bar for good (Platform 08) and nothing brings it back. The lit
window by day and the storm's small things (05e). Any rule or number: if a price or a wait feels wrong,
say so under Asks with what you would set it to.
If at turn 110 step 3 has not been seen in a picture, stop the scenes and the play-through and finish it.

## Result   (the builder fills this in, then stops)

Stopped at the budget. The four steps are built and unit-tested; steps 1 and 2 were seen in the built game,
step 3 only in part, step 4 not at all. Pictures and logs are in `.context/home-06a/` of this worktree.

**Done**
- What was there, and the mend. `promised.more` was never said on seed 7 because the guide read the promised
  boat as "kept" only after her people were indoors, and by then `people-wait` had taken the turn. Now
  `promisedSaid()` (`guide/steps.ts`) holds "landing" while they step off. Seen in the built game from
  `ready=night`, seed 7: landing at 116 s, "They have a roof now. More House blocks bring more boats." at
  125 s, "They need a roof each." at 143 s (`after-morning-s7.log`, `after-m-end.png`).
- Step 1, people. Settlers walk to their own place on the sand and stand (`settlers.system.ts`, `STAND`);
  the note is read with an arrow over them and passes by Next or when they have gone to their doors.
  `06a-settlers.png` (seed 7: the note and the arrow are there, but the skiff lands behind the wreck and the
  settlers are all but hidden by it).
- Step 2, the Orchard. The note rings the almanac, then the Orchard's drawing, then Nature and the Tree, then
  marks each tree's square of the pencilled plot, the one highest on the screen first. Seen in
  `settlers-s7.log`: note at 21 s, eight squares planted from 28 s to 41 s, the Discovery at 41 s.
- Step 3, the Stall. The first Stall is priced in Blocks on the bar and in the note. The gold count arrives
  at the first gold and is a number only: the rate is off the bar. One coin at the first sale, once
  (`firstSale()` in `gold.system.ts`, `gold.test.ts`). `06a-first-sale.png`: daylight, the count "8" just
  arrived, no rate, no price tag on Blocks. **The coin in the air is not in the picture** (see Traps).
- Step 4, built and unit-tested only: the Blocks tile grows its price tag with the gold count once a Block
  can be afforded or one was bought; note "Gold buys Blocks. Buy one."; the Flag's note waits for it.
- Director's notes: `job?` cut from `GuideSource`; the rate removed; `ready=hands` shows the Stall's price in
  Blocks while gold is hidden (`hands.test.ts` passes).
- Scenes `ready=settlers` and `ready=first-sale` with `home/scenes/first-sale.test.ts` on seeds 7, 1, 12.
- Lines in nine languages: `src/ui/lights/guide/first-sale.lines.ts`.

**Not done**
- The play-through on seeds 7 and 12. No minutes for the four ideas beyond the scene runs above.
- Pictures `06a-apples.png`, `06a-price-tag.png`, `06a-bar-morning-1.png`, `06a-bar-morning-2.png`.
- The two rulings from 05c (the Lookout cottage only where a height lies; the third Block's hold into
  `discover()`). `first-shape.rules.ts` is untouched.
- "Each thing arrives with its idea" was not checked morning by morning.
- After the Stall's note the settlers run stuck at 46 s (the bar was left on Nature, nothing ringed). The
  Build tab is now ringed as a fallback; unit-tested, not seen again in the built game.

**Tests run** (all green): `src/ui/lights/guide`, `home/scenes/first-sale.test.ts`, `home/scenes/hands.test.ts`,
`gold.test.ts`, `settlers.test.ts`, `blocks-shown.test.ts`, `gate.test.ts`: 83 tests in 7 files.
`src/ui/lights/lights.e2e.test.ts`: 2. `src/empire/lights/empire.test.ts -t save`: 3. Typecheck clean, eslint
clean on my files. Free build line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. No file under `src/empire` or
`src/app` changed, and nothing new is saved.

**Traps**
- `ready=first-sale` opens AT the sale in the built game, not before it: gold 8 and Blocks 8 on the first
  frame whatever `BEFORE_SALE` is (5, 9, 16 and 30 tried). The scene's test passes (gold 0, sale within
  12 s), so the built game does not take the rewound Empire or clock the scene hands back
  (`st.e = st.fresh(…)`, `st.play`, `st.clock`). Cause not found. So the coin was never seen by me in the
  built game; `gold.test.ts` is its only proof.
- "The first apples are eaten" is said at the Orchard's Discovery, not when apples reach a home: the rules
  mark the idea `orchard` at the Discovery (`home/rules.ts` line 680) and the interface cannot see what a
  home has eaten.
- The Orchard needed eight trees, not six, before its Discovery fired on seed 7.
- `homes` ("No empty homes…") is a one-time step that comes before the Orchard's in the list; it showed at
  19 s in the first-sale scene, after the sale's note.

**Asks**
- The first Block costs 55 gold and the first Stall earns about 0.14 to 0.24 gold a second: step 4 comes four
  to six minutes after the first sale with nothing new to do. I would set the first Block to 10 gold.
- Let the interface read whether a home has eaten apples (or mark `orchard` only then), for step 2's note.
- Someone who owns `src/app/lights-ready.ts` or the Stage: why a scene's rewound Empire is not what opens.
- Fresh on seed 7 the first day is silent from about 18 s to 290 s; boats and the `sail` note already come
  on day one; the guide never asks for three spars, so by the notes alone no boat is promised.
- A boat brings only as many as there are empty homes, so settlers never truly stand roofless.
- Seed 7's skiff lands behind the wreck; the pencilled plot can fall on sand or beside the wreck.
- The gold card still lists per-producer rates. The Flag is already on the bar (×1) in the first-sale scene.
  The `chapter-2` mark and the `sail` note open every prepared scene, 9 s before anything else is said.

## Director's notes (2026-12-13, before the start)
- Platform 08 has merged: the happiness face is off the Empire's bar (`src/ui/lights/count.ts`), and
  `main.ts` no longer hands the guide a `job`. Yours from its Asks: cut `job?` from `GuideSource`
  (`src/ui/lights/guide/index.ts`); `ready=hands` shows the Stall's price while gold is still hidden
  (the price tag arrives with gold, step 4); and **the rate beside the gold count ("+2.4/s") comes off
  the bar** in an Empire: the count is a number and nothing else.
- A fresh `?empire=new` plays the 12 s storm with the bar hidden (04b): a key after 1 s skips it;
  `window.__lcOpening.over` says when it is done; `&opening=0` never plays it.
- Sea 10 runs beside you in `src/life/lights/sea/**`. Not yours.
- `ready=town` is 06b's, not yours: leave `src/app/lights-ready.ts` alone.

## Director's notes (after the merge)
- Merged in part as `89030db3`: nothing is broken by it and everything after stands on it. Seen by me on
  the preview: `ready=first-sale` (the Orchard, the Stall, the count a number with no rate, then "No empty
  homes, so no boat comes. Add House blocks." with the House ringed) and `ready=settlers` (opens at night
  on the lantern boat). **Not seen by anyone in the built game: the coin, the price tag, the Build-tab
  ring.** Those, the scene's opening, the plot's and the skiff's place on seed 7, the eight trees and the
  play-through are order 06a2.
- Ruled on the Asks. The first Block's price eases in over the first ten bought (06a3, with the two
  rulings from 05c). The Orchard's note is reworded to be true at the Discovery (06a2). "They need a roof
  each." is said only when someone is truly roofless (06a2); a boat that brings one family more than
  there are roofs, who wait by the fire, is parked as a cosy moment. The gold card keeps its
  per-producer rates. The Flag on the bar and the silent stretch of the first day are reported by 06a2
  and settled in 06b.
