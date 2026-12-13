# 06b a chain, a wish, the Flag            (core, by eye)
Model: Fable   Branch: studio/home/06b-chain-wish-flag   From: lights/main with 06a merged
Starts: after 06a has merged and the director has added notes here. Browser: yes. About 140 turns.

## What the player gets
With gold in hand the town grows its first chain from field to loaf, a home asks for something with one
small picture over its door, and at twelve people the Flag goes up and the town has a name.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/home-06b/`:
- **The guide, three steps** (steps 5 to 7 of `06-to-the-flag.md`): *a chain* (wheat field, Windmill,
  Bakery, the note naming only the next; grain, flour and loaves each seen carried, by handcart where
  the walk is paved); *a wish* (one small drawn picture over a door; a tap opens the almanac at the
  building that would answer it; answered, it turns once into a heart and is gone); *the Flag* (offered
  at 12 people with three goods reaching a home; planted with no red box, the town gathers, the banner
  goes up, the name is written, nothing is said for six seconds, then one note points at the beached
  boat and the guide is quiet).
- **Why the town is unhappy is on the town.** At any size the three worst wishes show over their doors
  (`wishes()`, Home 03). No face and no number anywhere in an Empire. Check `ready=chains`: 52 people,
  and today nothing says why they are unhappy.
- **Scenes** `ready=wish` and `ready=town` (ready for the Flag), each with its test.
- **Played through** from `ready=first-sale` to the Flag by the notes alone on seeds 7 and 12; the
  minutes at each idea and every stretch over 30 seconds with nothing new, in the Result.
- Pictures: `06b-chain.png` (a handcart of flour on a paved walk), `06b-wish.png`, `06b-flag.png` (the
  gathering, no box, no note), `06b-chains-why.png`.
- Lines in nine languages, targeted tests, typecheck, eslint, the Free build line, old saves load.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{wanted,flag-moment,almanac,index}.ts` and their CSS,
`src/life/lights/{flag,mood}.system.ts`, `src/life/lights/work/**`, `src/life/lights/shore/flagview.ts`,
the two scene files.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). 06a's Result. Order 03's Result.

## Not in this order
Goods read at a glance and the pencil lines (06c). New buildings, jobs, visitors (07, 08). Any rule.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)
- 06a, 06a2, 06a3, 06a4 and 06a5 have merged. Read the Results of 06a2 and 06a4 as well as 06a's (their
  Done and Traps). Gold now appears only at the first sale; the first Block costs 14 gold; the first day
  and night run on by her play (`src/life/lights/shore/runon.ts`: leave it alone).
- **The Flag is offered when it can be planted**, and not before: today the rules hold a Flag from
  chapter 2 and the tray shows a held piece, so "×1" sits on the bar from the first sale
  (`wt-lights/.context/director/after-until.png`). You may touch `src/ui/lights/tray.ts` for this. No rule changes.
- **The goal card** (top right) reads "7 more people, and raise the flag" from the first sale. Through your
  three steps it names one next thing at a time, in the guide's words; settle it and show it in each picture.
- **Later boats' landing**: a boat of settlers after the first lands where the first did or at the pier if
  there is one; look once and say what you saw (a picture), mend only if it is plainly wrong.
- **The almanac's sheet**: open it on seed 23 and on a flat seed and look at the Orchard's and the Lookout
  cottage's drawings; say what you saw.
- **Timed plays**: use 06a4's player (`wt-studio-day/.context/home-06a4/play.mjs`, `chain.sh`, `stretch.mjs`;
  copy them to your `.context/home-06b/` and change the port). A prepared scene takes `&seed=N` truly; a
  kept Empire (`?empire=1`) does not until 06a6 merges, which is why `play.mjs --seed` sets the page's clock.
- Another builder (06a6, rules, no browser) owns `src/life/lights/beach.ts`, `shore/pencil*`,
  `src/life/lights/taps.ts` and one line of `src/app/lights.ts`, and may change one function in
  `src/ui/lights/guide/steps.ts` (where the first roof square goes). Leave that function alone.
- Never run a test command without naming files.
