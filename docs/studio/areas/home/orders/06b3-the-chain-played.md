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
