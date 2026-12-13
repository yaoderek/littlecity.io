# 06b3 the first chain, played and timed            (core, by eye)
Model: Fable   Branch: studio/home/06b3-the-chain-played   From: lights/main with 06b2, 06d and 06e merged
Starts: after 06b2 and 06e have merged (06d has). Beside no other Home order. Browser: yes. About 110 turns: stop at
120 whatever is left, with the Result written.

## What the player gets
From her first sale to her Flag she always knows the one next thing, it is never more than half a minute
away, and each piece of her first chain (a field, a mill, a bakery, a loaf carried to a door) is something
she watches happen.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/home-06b3/`. In this order, a
commit after each.

1. **The stopwatch first, before any change.** Two timed plays from `ready=first-sale` to the Flag raised,
   seeds 7 and 12, by the player script that follows the guide's notes (`.context/director/play-flag/` in
   the trunk's folder: copy it, point it at your port). For each: the second each idea is told and each
   piece goes up, every stretch over 30 s with nothing said and nothing to do, and what the wait was for
   (people, gold, Blocks, a crop). If a play cannot reach the Flag, that is the finding: say where it stops.
2. **Each step seen**: the field marked and set (`chain-field.png`), the Windmill (`chain-mill.png`), the
   plaza and the bakery (`chain-bakery.png`), a handcart of flour on a paved walk (`chain-carried.png`), the
   first loaf sold (`chain-loaf.png`). The marked square for each is on her town's ground and never under
   the tray or a card.
3. **The waits mended** inside the guide: a stretch over 30 s gets something true to do or to watch that is
   already in the game (a ripe thing to pick, the trader, a wish), never a made-up task and never a rule
   change. The guide does not ask for more hands before the Flag; a chain step is done when its first good
   is sold.
4. **The bar and the tap read the rules**: `guide/offer.ts` asks the rules' own offer (06d), and a tapped
   wish points at what answers it (the almanac's entry ringed, or the piece and a marked square).
   `wish-answer.png`.
5. **The stopwatch again** on both seeds. Wanted: from a fresh game a player who follows the notes raises
   the Flag between 15 and 30 minutes in (the first sale is at about 6), with no stretch over 30 s. If the
   rules make that impossible, give the numbers and stop: the rules are the director's.
6. Targeted tests (`src/ui/lights/guide`, the scene tests you touch), `src/ui/lights/lights.e2e.test.ts`
   once at the end, typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{wanted,almanac,index,tray}.ts` and their css,
`src/life/lights/work/**`, `src/life/lights/home/scenes/**` (not `landing.sweep.test.ts`).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Results and Director's notes of 06b,
06b2, 06d and 06e (the Flag is at twelve people and two finished goods; a home short of hands says so). The Result of `06a4-the-first-day.md` (how the last stopwatch was done, and its trap: never
rebuild while a play runs).

## Not in this order
The Flag's moment (06b2). Goods at a glance (06c). Rules, prices, when the Flag is offered.

## Result   (the builder fills this in, then stops)

Built game (`vite preview` on 5324), 1440 × 900, the player script in `.context/home-06b3/` (`play.mjs`: it
does only what the note's pointer shows; `stretch.mjs` reads its log). Pictures and logs are in
`.context/home-06b3/`.

### Line 1. The stopwatch before any change: neither play reaches the Flag

Both plays stop at the same place, 75 seconds after the first sale, and would stand there for ever.

- **Seed 7** (`a7.log`; seconds from the scene's opening, the first sale at 6): 6 "The first sale. Your gold
  is counted here."; 10 to 59 nothing said and nothing to do (**49 s, waiting for gold**: 14 gold for the
  first Block at 0.24 a second); 59 "Gold buys Blocks. Buy one." (bought at 59); 61 "Bread starts as wheat.
  Pick Garden, in Nature."; 65 "Lay four Garden squares side by side." (four squares laid 66 to 71);
  **72 "Flour wants a baker. Pick Plaza, in Ground."; 75 "Lay a Plaza square near the Windmill."** with no
  square marked and no Windmill of hers anywhere. The Windmill was never named. Stopped by hand at 126;
  nothing had changed since 75 (card "Next: a bakery").
- **Seed 12** (`a12.log`): the same. 6 the first sale; 10 to 59 nothing (49 s, gold); 59 the Block; 61 and
  64 the Garden (laid 65 to 70); 71 "Flour wants a baker…"; **74 "Lay a Plaza square near the Windmill."**,
  nothing marked, to the run's end at 200.
- **Why.** The guide counted every Windmill block in the world as hers (`mills()` in `guide/index.ts`), and
  the world holds other towns' from the start: 20 Windmill blocks on seed 7, 13 on seed 12. So "her Windmill
  stands" was true before she had one, the Windmill step was skipped, and the plaza's square was looked for
  beside Windmills on other islands. The chain steps had only ever been run in unit tests with a made-up
  town (06b's Result says so). The biggest garden patch was counted the same way.
- Picture `a7-chain-plaza.png` (seed 7, second 72). Wrong in it: the note asks for a plaza for a baker when
  no mill stands; the Garden in hand shows its red can't-build box over the patch just laid (the pointer
  rests on the last square tapped); the patch is hard against the fire, between it and the cliff's edge.

### Line 4. The bar and the tap read the rules

- `guide/offer.ts` asks `Empire.flagOffer()` and nothing else (its own count of goods and its twelve are gone);
  beside it "past chapter 2, or knows the Flag" still puts the Flag on an old save's bar. The goal card's
  "{n} more people, then the Flag" and "More goods to the homes, then the Flag" read the same offer.
- A tapped wish asks `Empire.wishAnswer()`. `build`: the almanac opens at the entry, as before. `nearer` with
  the piece on her bar: a note names the piece ("Market stall: too far from this door. Set one nearer."), the
  piece is ringed, and in hand a square is marked where `Empire.wouldAnswer(wish, piece, at)` says it answers.
  `hands`: "Bakery: nobody to work it. One more home brings a worker." (or "More homes bring more hands.",
  "A boat is coming for your empty home.", "nobody lives near enough. Set a home beside it."), then the House
  and a square. Nine languages.
- Pictures (`ready=wish`, seed 7, 15 people): `wish-answer.png` the note and the Stall ringed on the bar;
  `wish-answer-square.png` the Stall in hand, the square marked by the asking home's door with the arrow and the
  Stall's picture over it, clear of the tray and the cards.
- Wrong in them: nothing shows which of the three asking homes was tapped (the note says "this door" and the
  bubble looks like the others); the marked square is hard against the wheat field's corner, a tight place for
  a Stall; the Stall costs 75 gold and the note does not say so (the bar does); the `hands` answers were not
  seen in the built game here, only in tests (this scene's wishes are all `nearer`).

### Line 1, after the first mend (her own Windmill counted): the second dead end

Seed 7 again (`b7.log`), with only her own gardens and Windmills counted: 6 the first sale; 10 to 59 nothing
said (49 s, gold for the first Block); 59 "Gold buys Blocks. Buy one."; 62 and 65 the Garden (four squares 66
to 71); **71 to 428 "A Windmill costs 90 gold. The Stall is earning it." (357 s, waiting for gold: 90 gold at
0.25 a second; nothing to do, and a ripe thing stood ungathered from 105)**; 428 to 431 the Windmill; 432 and
435 the Plaza, **its square marked on the fire's own square, where every tap is the fire's**: stopped by hand
at 446. Mended: the Plaza square is the nearest open, level square within three steps of her Windmill and never
the fire's; the field keeps a clear square from the fire where it can.

### Line 2. Each step seen (the prepared scene `?empire=new&ready=first-mill`, seed 7)

The new scene opens twenty seconds of the Stall's gold short of the Windmill, so the whole chain is asked for
inside half a minute: the field at 3 to 10, a ripe thing at 11, a home at 12 to 15, the Windmill at 16 to 18,
the Plaza at 20 to 23, the bakery at 24 to 28, the wish at 32 and its answer at 33 (both seeds, `m7.log` from
line 139, `m12.log`). Every marked square was on her island's own ground, above the tray and clear of the
cards.

- `chain-field.png`: "Lay four Garden squares side by side.", the Garden in hand, one square marked on the
  sand between the fire and the east home. Wrong: one square is marked where four are asked for (the mark
  steps on after each tap); the square is pale on firelit sand and easy to miss; the field fills the only open
  sand between the fire and that home.
- `chain-mill.png`: "Set the Windmill beside the garden.", the Windmill in hand at 90 gold, the square beside
  the patch on the fire's side. Wrong: the note says "garden" where the card says "wheat field"; the square is
  squeezed between the fire and the patch.
- `chain-plaza.png`: "Lay a Plaza square near the Windmill.", the square at the Windmill's foot, the field
  grown and named. Wrong: a villager stands on the marked square; the "Wheat field" name drifts over the sand
  below the mill and beside the mark; the square is the sand's own colour.
- `chain-bakery.png`: the bakery standing on the plaza beside the Windmill and the field. Wrong: its name
  reads "Shop" where the note and the card say "bakery"; it is drawn pale, like a thing not yet there; three
  homes wish for loaves at once at five people with the bakery shut; a pencilled "Park +3 Blocks" plot (not
  this order's) shows at the top; and in the step before it (`m7-chain-bakery-sq.png`) and in the home step
  (`m7-town-homes-sq.png`) a two-line note lies over the House's row of kinds on the tray.

### Line 3. The waits mended inside the guide

- **Something ripe** (`town-ripe`): while she waits for gold or people, a ripe thing is pointed at each time
  one stands ("Something is ripe. Tap its bubble to gather it."; one gathering paid about 30 gold, two minutes
  of the Stall).
- **A home when none stands empty** (`town-homes`): "No empty homes, so no boat comes. Add House blocks.", the
  House ringed and a square marked, each time every home is full and she holds Blocks (two are kept back for
  the bakery until it stands).
- **The wish** (`wish-goods`): with twelve people and goods short, the wish over a door is pointed at; the tap
  says what answers it (line 4).
- "A Windmill costs 90 gold…" now comes after these, so it is said only when nothing can be done.
- **No more hands**: the `chain-hands` step and its two lines are gone from all nine languages; with the bakery
  up the card reads the offer ("7 more people, then the Flag"). Wishes show from the bakery standing, not only
  from the Flag's idea, so the wish for loaves is what says "nobody to work it".
- "The Stall is shut at night" is no longer said once she is buying Blocks (it sat on the note through the
  waits).
- Not mended, the rules': the 49 s from the first sale to the first Block when nothing is ripe (14 gold at 0.24
  a second).

### Line 5. The stopwatch again: the Flag is raised 396 seconds after the scene opens (seed 7 only)

Two full plays of seed 7 from `ready=first-sale`. The first (`c7.log`) found a third dead end; the second
(`d7.log`, the last build) raises the Flag. They agree within four seconds up to the Flag's offer. Seconds from
the scene's opening (the first sale at 6):

- 6 "The first sale. Your gold is counted here."; 10 "No empty homes, so no boat comes. Add House blocks." (a
  home laid by 14); 14 "Boats bring people while homes stand empty."; **19 to 50 nothing said (31 s, gold for the
  first Block: 14 gold at 0.24 a second, nothing ripe)**; 50 a home again; 59 "Gold buys Blocks. Buy one.".
- 62 and 65 the Garden, the field laid by 72; 72 a ripe thing; 73 to 231 "A Windmill costs 90 gold. The Stall is
  earning it." (158 s where it was 357), broken by a home at 100, 112, 146 and 193 and a ripe thing at 134, 160,
  196 and 220. **Longest unbroken wait inside it: 160 to 193 (33 s, gold).**
- 231 to 237 the Windmill (the miller at work at 239); 240 the Plaza; 242 to 248 the bakery; 249 "A home is
  asking. Tap the picture over its door."; 250 "Bakery: nobody to work it. A boat is coming for your empty
  home." (**that note stands 250 to 288, 38 s, waiting for people**); 288 "One more home brings a worker.";
  310 a ripe thing; 312 to 330 nothing (18 s).
- **330 to 387 "Tap the fire to build it up. More light is more land." (57 s; "Out of Blocks…" at 341 and a ripe
  thing at 371 between)**: the taps under the fire's arrow, the House still in hand, never built the fire up. A
  tower of House blocks stands at the fire in the pictures and her Blocks are at 0.
- 387 twelve people, the baker at work, flour carried and the first loaf at a door; 388 "Grain, flour, loaves:
  the town's first chain."; 392 "Pick the Flag from the tray and plant it. The town is yours."; 394 "Tap the
  ground in your town to plant the Flag."; **396 the Flag raised** (`flag-raised.png`).
- **The third dead end, mended.** In `c7.log` the Flag was on its bar from 389 (card "Next: raise the Flag") and
  the note stayed "Tap the fire to build it up." to the stop at 649: 260 s of taps at the fire. Now the fire is
  not asked for while the Flag is hers to plant.
- **The numbers against the wanted time.** With the first sale at about 6 minutes, the Flag is raised about
  12½ minutes into a fresh game: sooner than the wanted 15 to 30. The offer came at twelve people (the baker is
  the fourth worker on this seed), not fourteen. Stretches over 30 s left: 31 s for the first Block, 33 s inside
  the Windmill's saving, 38 s on the wish's answer while a boat comes, 57 s on the fire. All are the rules' gold
  and boats but the fire. I changed no rule.
- Seed 12 was not timed again on the last build (it was played in the prepared scene only, `m12.log`).

### Line 2, the last two pictures (from `d7`, second 387 and 388, at night)

- `chain-carried.png`: "Grain, flour, loaves: the town's first chain." with the field, the Windmill and the
  bakery in one look and a small cart by the bakery. Wrong: **there is no paved walk** (the guide never asks for
  one, so a guided play never has one) and the cart cannot be told from a villager at this size at night; the
  tower of House blocks stands where the fire's arrow was; the bar holds the House with 0 Blocks.
- `chain-loaf.png`: the second the first loaf reached a home: hearts over two doors, the card "Next: raise the
  Flag". Wrong: no loaf and no sale is seen, only the hearts; the fire's arrow is still up beside the tower while
  the note speaks of the chain; three other homes already wish for the next thing (a pot).
- `wish-hands.png` (second 257, day): the `hands` answer in the built game, "Bakery: nobody to work it. A boat is
  coming for your empty home.", three loaf wishes up, the card "2 more people, then the Flag". Wrong: the bakery
  is a small house no different from a home; the homes the notes asked for make one long terrace on the cliff's
  edge.
- `flag-raised.png`: the Flag's moment. Wrong: **the pole stands in the wheat field**, among the crop.

### Not done

- Line 5 on seed 12. Line 2's handcart on a paved walk (never seen: no walk is laid). The loaf's sale itself.
- No test holds the fire behind the Flag (the turns ran out; the guide's 65 tests pass with it).
- Seen once and not explained: on seed 7 in the prepared scene, second 94, "No empty homes…" showed with no
  pointer for a second.
- Why the taps at the fire build Houses was not looked into: `c7-fire.png` and `d7-fire.png` are unopened.

### Asks

1. The Flag at 12½ minutes is under the wanted 15. Later needs a rule (more people, or the third good), which is
   yours.
2. The fire's step points at the fire with a piece in hand, and the tap lays that piece there. The step should
   put the hand down, or the fire should take the tap. The tap is outside this order.
3. `wishAnswer`'s `hands` counts people to the next worker, whoever's it is. The guide now counts the shut pieces
   ahead itself (`ahead`); the rules could give that number.
4. Nothing shows which home was tapped when a note says "this door".
5. The bakery's name over it reads "Shop".
6. The Flag's marked square takes a garden square for open ground.
7. A paved walk is taught nowhere before the Flag. If the handcart is to be seen, a step must ask for one.
8. Two-line notes lie over the House's row of kinds on the tray.

### Checks

Targeted tests 6 files, 87 passed (the guide's 65 among them); `src/ui/lights/lights.e2e.test.ts` 1 file, 2
passed, run after the last change; `tsc --noEmit` clean; eslint clean on the ten files changed; the Free build
line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged. The preview server on 5324 is stopped.

## Director's notes (2026-12-13, before the start)

06e is merged. What it changes for you:
- A home wishes only for finished things (apples, loaves, honey, fish), never grain or flour. The Flag is
  offered at twelve people and **two** finished goods at one home.
- In the ordinary first town the bakery is the piece that waits for a worker at twelve people. The homes
  then wish for loaves and `wishAnswer` says `hands` (the bakery, one more person brings the worker). The
  tap on that wish must say the plain thing a player can do: one more home. That is the wish teaching it,
  so line 3's "the guide does not ask for more hands" stands: no guide step for it, only the wish's answer.
- Mark squares with `Empire.wouldAnswer(wish, piece, at)`, never by grid steps (on seed 7, 58 of 163
  squares within ten along the grid are too far on foot).
- Keep the interface's "a town past chapter 2 is offered the Flag" beside `flagOffer()`, so no old save
  loses the Flag from its bar.
- The stopwatch's wanted time stands (the Flag 15 to 30 minutes in); expect it at fourteen people.

## Director's notes (after the merge, 2026-12-13)
Merged at b8530d71; seen on the trunk's preview (`ready=first-mill` opens on "Bread starts as wheat"). Typecheck,
eslint and the Free build line clean.
- The Flag at about 12½ minutes stands: Derek's campaign is long after the Flag, not before it.
- Owed, for one fix card (Home 06b5, by eye): a tap at the fire with a piece in hand lays that piece (the fire
  step must put the piece down first); the bakery reads "Shop"; the Flag's marked square may be a garden square;
  two-line notes cover the tray's row of kinds; the fire's arrow stays up under the chain's note; the tapped
  home is not shown; no test holds the fire behind the Flag; seed 12 not timed on the last build.
- Not owed here: the handcart on a paved walk (06c, goods at a glance).
