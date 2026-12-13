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
