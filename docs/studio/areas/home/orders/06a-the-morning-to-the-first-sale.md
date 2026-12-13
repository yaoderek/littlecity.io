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
