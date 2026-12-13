# 05 the price seen: load, carry up, contested, the gift                            (core)
Model: Fable   Branch: studio/lighthouses/05-the-price-seen   From: lights/main once 03 and 04 have merged
Starts: after 03 and 04. Alone in this area. Browser: yes (one short run).

## What the player gets
At home's pier she loads what a lighthouse wants, sees it on her deck, sails it out and watches it carried
up. A lighthouse part paid looks part paid from far off. When it catches, what it gives her is shown once.
Every later lighthouse draws itself through the same door.

## Done when
Seen in the built game at 1440 × 900 in the prepared scene **`?empire=new&ready=price`**
(`src/life/lights/lighthouses/price.scene.ts`: seed 7, `from: 'voyage'`, number 1 lit and 2 of number 2's 4
casks carried up, both written into the save it starts from; 2,000 gold, 30 blocks; the boat moored at
home's pier with nothing aboard),
with these pictures in `.context/lighthouses-05/`:
- **`pier.png`: loading.** While a lighthouse that is pointed out still wants oil or blocks, that thing
  stands on the pier by the boat (casks; a pile of blocks). A click loads one boatload (`load(what)`); the
  pill reads "Load 2 casks of oil · 100 gold" or "Load 10 blocks". Nothing owed, nothing on the pier.
- **`deck.png`: aboard.** The two casks stand on her deck, seen from the helm, number 2 pencilled ahead.
- **`contested.png`: part paid, from 20 columns.** Number 2 with lanterns lit at its foot, a thin smoke,
  and what has been carried up standing there to be counted by eye (two casks; blocks in courses). Beside
  `dead.png` and `lit.png` of a plain lighthouse from the same distance, the three cannot be confused.
- **`carry.png`: carrying up.** Lying off it the pill reads "Carry up 2 casks"; the rower takes them
  ashore and sets them down (`carryUp(id)`), the way the relight's row ashore plays today.
- **`relight.png` and `gift.png`.** All carried, the pill reads "Relight The Dry Lamp · 1,400 gold". Relit,
  its gift is named once on screen the way a one-time reward is shown today ("From its store: 12 blocks"
  for a plain one), never again on a later visit or after loading the save.
- **The slot's screen half.** A lighthouse's `<name>.show.ts` can draw its own tower and its own way of
  showing the price being paid for its number, told its state and what has been given each time they
  change; the plain drawing above steps aside for that number and for no other. Proved in a test with a
  drawing defined in the test.
- **`src/life/lights/lighthouses/README.md`:** ten lines on adding a lighthouse (the five files, the
  claim, what the chain gives, what it must make true, its scene's name and its two pictures).
- New lines in nine languages in `src/life/lights/lighthouses/price.lines.ts`. A test holds the scene's
  set-up. Targeted tests pass; free-build digest unchanged.

## Yours to touch
New files in `src/life/lights/lighthouses/` (`plain.show.ts`, `price.show.ts`, `price.lines.ts`,
`price.scene.ts`, `README.md`, tests); the carry-up flow beside the relight flow in
`src/empire/voyage/voyage.ts`; the pill in `src/life/lights/sea/start.ts`; the casks and block pile in
`src/parts/lights/finds.ts`; the dead and lit beacon in `src/life/lights/finds/finds.system.ts` only where
the plain drawing must step in or aside.

## Read
The brief's top (`docs/studio/areas/lighthouses.md`), this area's order 03 (its Result: the calls),
`docs/studio/areas/sea/orders/04-fit-out-act-landfall.md` (its Result: crates on the pier, acts, how the
relight plays).

## Not in this order
Any lighthouse's own folder (06). Guards, fights, a town's wants. New kinds of carried thing. Sea's hold.

## Result   (the builder fills this in, then stops)
