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

Stopped at the turn limit with steps left. What follows is what was built, what was seen in the built game
(production build, `vite preview` on 5320, 1440 x 900), and what was not.

**Built**

- The Flag is off the bar until it can be planted: `src/ui/lights/guide/offer.ts` (twelve people and three
  different goods made, latched per Empire) read by one line in `tray.ts`. This is the interface's estimate
  of the rules' own offer (`src/empire/lights/home/offer.ts`), which nothing public says; it can run ahead
  of the rules.
- The goal card names one next thing in the guide's words (`cardLine` in `guide/steps.ts`): buy a Block, a
  wheat field, a Windmill, a bakery, more hands, answer a wish, "{n} more people, then the Flag", "More
  goods to the homes, then the Flag", raise the Flag. The words are laid over the rules' line with a CSS
  attribute on the same card, same size.
- The chain steps (`chain-field`, `chain-mill`, `chain-save`, `chain-plaza`, `chain-bakery`, `chain-hands`,
  `chain-carried`), each naming only the next piece and marking a square for it.
- The wish step, and `createWishes` in `wanted.ts`: the three worst wishes, one to a home, each a small
  drawn picture over its door at any size of town; a tap opens the almanac (`Almanac.openAt`, the entry
  ringed in pencil when it is on the sheet); on `wishAnswered` the picture turns into a heart and goes.
- The Flag step: its own marked square on open ground clear of roofs; the town's name (from the seed, out
  of `TOWN_NAMES`) written a letter at a time over the banner; six seconds with nothing said; then one
  note at the beached boat; `repair` notes wait 45 s.
- Scene `ready=wish` with its test; a test for `ready=town`. Lines `firstchain.*` in nine languages.

**Seen in the built game (pictures opened, in `.context/home-06b/`)**

- `06b-bar.png`, `ready=first-sale` seed 7: no Flag on the bar; the card reads "Next: buy a Block" in the
  goal card's place and size; nothing overlaps.
- `06b-wish.png`, `ready=wish` seed 7: three grain pictures over three doors, the note "A home is asking.
  Tap the picture over its door." with its arrow, the card "Next: answer a wish". Weak: a wish's disc and
  the ripe bubble beside the orchard are the same paper disc with a tail; they are not told apart at a
  glance.
- `06b-wish-almanac.png`: the tap under the arrow opened the almanac; a heart stands over one door in the
  same picture. Weak: all three wishes there are grain "made but sold too far" with no seller, so the
  sheet opens plainly with nothing ringed and does not say what would answer it. The ringed entry was
  never seen in the built game. The heart turning once and going was not watched.
- `06b-chains-why.png`, `ready=chains` seed 7, 52 people, chapter 5: three wishes are drawn over doors
  (the log reads `wishes=3`), no face and no number. Same weakness: they sit among ripe bubbles of the
  same shape.
- `06b-flag.png`, `06b-flag-raise.png`, `06b-flag-boat.png`, `ready=town` seed 7, the notes followed by
  the player script: second 29 the note with the ring on the Flag, 31 "Tap the ground in your town to
  plant the Flag." with a marked square, 32 one tap plants it, 33 to 60 nothing said, the bar and cards
  hidden while the banner rises, the name "Tidewell" written, 61 "Chapter 3: Into the mist. That boat
  could sail again." with the arrow on the wreck, then quiet.
  What is wrong in these pictures, plainly:
  1. **There is a red box.** The Flag stays in the hand after it is planted, so the box of a square that
     cannot be built on is drawn over the planted Flag where the pointer rests (`06b-flag.png`).
  2. **No gathering was seen.** The marked square on seed 7 is on the far bank of the stream (open ground
     nearest the fire, but nothing checks it is on the town's side), and nobody stands by the pole at
     second 39 or 48.
  3. The name, once whole, lies across the banner (`06b-flag-boat.png`); it shows for 14 s and is kept
     nowhere.
  4. `ready=town` replays chapter 2's notes (boat, first sale, buy a Block) in a town of 24, and its card
     reads "Next: buy a Block" for the first 18 s: the scene (in `src/app/lights-ready.ts`, not mine)
     marks none of them past.

**Not done, or done and not seen**

- The chain steps were never played in the built game: their order, words and squares are held by unit
  tests only. `06b-chain.png` (a handcart of flour on a paved walk) was not taken.
- The timed plays from `ready=first-sale` to the Flag on seeds 7 and 12 were not run. The only seconds are
  those of `ready=town` above. By the rules a field, mill, bakery, orchard and Stall all staffed want 15
  people, and the Flag is at 12, so that play will be long; it is not measured.
- The Flag on seed 12: `ready=town` there has no orchard and no wheat field (they do not go up), so the
  Flag is not offered; the test says so rather than hiding it.
- The small looks (later boats' landing; the almanac's sheet on seed 23 and a flat seed) were not made.
- No old save was loaded in the built game. Nothing new is kept in a save; the guide only gains step ids.

**Asks**

1. Rules: say the Flag's offer in the public API (`Empire.offered('flag')` or `bestGoods`), so the bar
   reads it and not an estimate.
2. Rules: what answers a wish that is "far" (a seller to name, or the Stall), so the tap has somewhere to
   point.
3. Shell: the hand lets go of the Flag once it is planted; and a walkable-from-the-town check the guide
   can ask, so the Flag's square is on the town's side of water.
4. Shell: `ready=town` marks chapter 2's earlier notes past, and stands its orchard and field on seed 12.
5. Shell: the count card takes the guide's line as an option, in place of the CSS overlay.
6. Director: where the town's name lives after the moment (the save, the map), and whether a wish should
   look different from a ripe bubble (06c).

**Checks**

- Tests, named files only: `guide/chain.test.ts`, `guide/steps.test.ts`, `almanac.test.ts`,
  `home/scenes/town.test.ts`, `home/scenes/wish.test.ts`: 79 tests, all pass (one old expectation in
  `steps.test.ts` changed: the Flag's square is `flagpole`, not `beside`).
- `npx tsc --noEmit`: clean. `npx eslint` on the changed files: clean.
- Free build: `node tools/digest.mjs | grep -v '^empire\.' | shasum` printed
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.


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

## Director's notes (after the merge, 2026-12-13)

Merged as `e5ec0172` although it stopped short: what it finished makes the first half hour better than the
trunk was, and what it left wrong (the Flag's moment) was no better before. Free build line held, typecheck
and eslint clean. The order was too big for one run (148 tool calls and the plays never started): my
mistake in the writing, and the second half is now two orders, not one.

**Seen by me on the preview.** `ready=first-sale`: no Flag on the bar (`.context/director/after-flag-bar.png`).
`ready=wish`: grain pictures over three doors, the arrow, "A home is asking. Tap the picture over its
door.", the card "Next: answer a wish" (`after-flag-wish.png`). `ready=town`: a town of 28 told "Gold buys
Blocks. Buy one." (`after-flag-town.png`): wrong, as the builder said.

**Seen wrong, by the builder's pictures or mine.**
1. The Flag planted alone on the far bank's sand across the stream, a red box over it, nobody near
   (`06b-flag.png`). This is the moment the whole first chapter builds to, and it is the worst picture in
   the set.
2. A wish looks like a ripe bubble.
3. Before the first sale the card still reads "7 more people, and raise the flag" (mine,
   `after-flag-bar.png`): the one next thing should be there from the first minute.
4. `ready=town` replays chapter 2.

**Rulings on the Asks.**
- The Flag stays at twelve people and three goods. The guide never asks for "more hands" before the Flag:
  a chain step is done when its first good is sold, however thinly it is staffed. If the rules cannot bake
  a loaf under fifteen people, 06b3 says so with numbers and I change the rules.
- The Flag's square is on the fire's own ground: reachable on foot from the fire without crossing water,
  the open square nearest the fire. The hand lets go when it is planted.
- The town's name comes from the seed, so nothing new is kept in a save. After the moment it is the
  heading of the almanac's sheet; on the map by home if that is one line.
- A wish is a thought, not a ripe bubble: a cloud-edged picture with small dots trailing down to the door,
  warm cream with a rose edge. One look per thing.
- The rules say the Flag's offer and what answers a wish (Asks 1, 2): order 06d (rules only), beside 06b2.
- The count card takes the guide's line as an option in place of the CSS overlay: 06b2, if cheap.

**Orders that follow.** 06b2 the Flag's moment right (now). 06d the Flag's offer and a wish's answer said
by the rules (now, logic only). 06b3 the chain played and timed (after both). Then 05e, 06c. The player
script is kept in `.context/director/play-flag/` in the trunk's folder.
