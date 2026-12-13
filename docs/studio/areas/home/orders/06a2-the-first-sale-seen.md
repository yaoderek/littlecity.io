# 06a2 the first sale, seen and mended                                             (core)
Model: Fable   Branch: studio/home/06a2-the-first-sale-seen   From: lights/main with 06a merged
Starts: now. Browser: yes (port 5317). About 120 turns.

## What the player gets
The morning after the wreck plays through without a stuck moment: a boat lands where she can see it, the
Orchard's plot is on good grass, the trees she is told to plant are the trees it needs, the first coin
rises from the Stall before her eyes, and gold buys her next Block.

## Why
06a built all four steps and their tests but ran out before seeing the last two in the built game. It is
merged in part (`89030db3`). Read its Result first (`06a-the-morning-to-the-first-sale.md`): its Not done,
Traps and Asks are this order. Nothing here is new design.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/home-06a2/`, each opened and judged by you:
- **`ready=first-sale` opens before the sale.** Today the built game opens it with gold 8 on the first
  frame whatever the scene rewinds (the scene's own test passes): find why the built game does not take
  the Empire and clock the scene hands back, and mend it where the cause is (`src/app/lights-ready.ts` or
  `src/app/ready/**` are yours for this and nothing else). It opens 8 to 10 s before the sale with no gold
  count on the bar. **`06a2-coin.png`: the one coin in the air over the Stall**, and `06a2-count.png`: the
  count just arrived, a number and nothing else.
- **Step 4 seen.** A new scene `ready=first-block` opens a few seconds before she can afford a Block
  (read `blockPrice(1)`; never write the number, it is changing in 06a3): the price tag arrives on the
  Blocks tile, "Gold buys Blocks. Buy one." is said, she buys one by a real click, the note passes.
  `06a2-price-tag.png`, `06a2-bought.png`.
- **The plot is on good ground.** On seeds 7, 1 and 12 the Orchard's pencilled plot lies on open grass
  her town can reach: never on sand, never on or touching the wreck, the fire, a tree or a building, never
  under the bar (today on seed 7 it falls between the wreck and the fire and the first click answers
  "Nothing can be built on a tree": `wt-studio-sale/.context/home-06a/after-m-end.png`). One picture a seed.
- **The marked squares are the trees it needs.** 06a's run planted eight trees before the Discovery fired
  though the plot asks for six. Find why. When the last marked square is planted the Orchard is found,
  on all three seeds; a test.
- **The boat lands in sight.** On seed 7 the settlers' skiff lands behind the wreck. A landing place is
  not hidden by the wreck or a building from the opening view (choose the next free strand square that is
  in sight); `06a2-landing.png` on seed 7 with the people plain to see.
- **"They need a roof each." is said only when it is true.** In play a boat brings only as many as there
  are empty homes, so today it is said 18 s after "They have a roof now…" to people walking to their own
  doors. It is said only while someone stands with no home to go to; if that cannot happen, the step and
  its scene's roofless staging go, and `ready=settlers` opens on a boat landing and "They have a roof now.
  More House blocks bring more boats."
- **The Orchard's note is true when it is said.** `first-sale.apples` is said at the Discovery, before
  anyone has eaten: it reads "Apples for the town. A Stall sells the rest." in all nine languages.
- **A prepared scene opens past its chapter marks.** `ready=settlers`, `first-sale` and `first-block`
  do not open on "Chapter 2: Staying. People must eat." and the `sail` note: the first thing said is the
  scene's own.
- **Nothing sticks.** The Build-tab ring (06a's last commit) seen working: with the bar left on Nature,
  the Stall's note rings Build, then the Stall.
- **Played through, and timed.** Fresh (`?empire=new&opening=0`) on seeds 7 and 12, as a player would
  play who reads only the screen, to the first Block bought. In the Result, for each seed: every note
  with its second, the second of the first boat, the Orchard, the first sale, the first Block bought;
  and **every stretch over 60 s in which nothing is said, ringed or arriving**, with what she would be
  doing in it. Do not mend those stretches: report them at the top of the Result. `06a2-bar-morning-1.png`
  and `-2.png`: the bar on each of the first two mornings, with nothing on it she has not met (the Flag
  is on the bar in `first-sale` today: say where it comes from; 06b gives it its idea).
- Targeted tests (`src/ui/lights/guide`, `src/life/lights/home/scenes`, `gold.test.ts`,
  `settlers.test.ts`, the almanac's plot tests), `src/ui/lights/lights.e2e.test.ts`, typecheck and eslint
  clean on your files, the Free build line unchanged, old saves load (nothing new saved).

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{count,tray,cards,index}.ts`, `src/ui/lights/lights.css`, the
almanac's pencilled plot (where 05c put it), `src/life/lights/{settlers,gold}.system.ts`,
`src/life/lights/shore/**`, `src/life/lights/home/scenes/**`; `src/app/lights-ready.ts` and
`src/app/ready/**` only for the scene's opening.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` above the rule. 06a's order and Result; 05c's
Result (the almanac and its plot). 06a's pictures and logs: `wt-studio-sale/.context/home-06a/`.

## Not in this order
The Block's price (06a3, running beside you in `src/empire/lights/shared/**` and
`src/empire/lights/home/**`: not yours). A chain, a wish, the Flag (06b). The lit window (05e). Any new
rule: if a mend needs one, it is an Ask.

## Result   (the builder fills this in, then stops)

### Silent stretches (seed 7, one play to the first Block; seconds the page was open, the storm film's 13 s included)
Four stretches over 60 s with nothing said, ringed or arriving. None is mended.
- **23 s to 301 s (278 s): the whole first day.** After "A boat! People come to settle when there are empty
  homes." is passed, nothing is said until "Dusk." She has 7 Blocks and a pencilled Park plot, and nothing asks
  her for anything. This is the longest hole in the morning by far.
- **398 s to 466 s (68 s): the end of the first night.** All five spars are on the fire, the lantern's note is
  read; she waits for the dawn with nothing to tap.
- **671 s to 759 s (88 s): after the first sale.** The gold counts up (15 to 33) and nothing is said; she has
  4 Blocks and waits, or builds houses.
- **773 s to 846 s (73 s): the last coins before the first Block.** Gold 36 to 55, nothing said until "Gold
  buys Blocks. Buy one."

The notes, with their second: 13 "Put up a roof by the fire." · 14 "Try a Block beside the house, or on top." ·
15 "Your first Discovery. It is kept here." · 17 "A boat! People come to settle when there are empty homes."
(in chapter 1, on day one, with no boat promised yet) · 301 "Dusk. Once it is dark, the fire will want
feeding." · 361 "Each spar brings something out of the dark…" · 389 "A lantern on the water. A boat is
coming." · 466 "Chapter 2: Staying. People must eat." · 478 "The boat is here. They will come ashore when
there is a roof for them." · 480 the second house set down and **the first boat's survivor counted (people 2)**
· 489 "They have a roof now. More House blocks bring more boats." (again at 520, 562, 617, 631, each time a
home filled) · 491 "Boats bring people while homes stand empty. More are on the way." · 506, 562, 617 a
person each · 632 "Trees are in Nature. Pick the Tree." · 635 "Plant a tree on each marked square." · six
taps, 636 to 644 · **645 the Orchard** and "Apples for the town. A Stall sells the rest." · 649 "A Stall
sells what the town grows: 4 Blocks." · 654 the Stall set down · 655 "A building with nobody to work it is
shut. Build a home beside it." · **660 the first sale**, "The first sale. Your gold is counted here." · 759
and 773 "They have a roof now…" · 846 "Gold buys Blocks. Buy one." · **848 the first Block bought** · 848
"Pick the Flag from the tray and plant it. The town is yours." · 852 chapter 3 (she had 12 people).
"They need a roof each." was never said. Log: `.context/home-06a2/play-s7.log`.

### Done, with what shows it
- **`ready=first-sale` opens before the sale.** The cause: the page works the town out district by district,
  the Stage worked it out over the whole world, and the two disagreed about the first roof (a Lookout cottage
  in the page only). The page's first look made a Discovery that paid 8 gold, so the count was up before the
  sale. Mended in `src/app/lights-ready.ts` (the Stage uses the district resolver); every prepared scene now
  agrees with the page. `06a2-before.png` (no count, no note), `06a2-coin.png` (the coin in the air beside the
  Stall), `06a2-count.png` (a "1" and no rate). Test: `first-sale.test.ts` (the first look finds nothing new).
- **Step 4 seen.** `ready=first-block`: the tag arrives at 8.3 s, "Gold buys Blocks. Buy one." at 8.5 s with
  the Blocks tile ringed, a real click opens the card, a second buys (Blocks 2 to 3, gold 55 to 0), the note
  passes. `06a2-price-tag.png`, `block-card.png`, `06a2-bought.png`. The price is read from `blockPrice(1)`.
  The step was never said in the built game before: the standing notes (`homes`, `shut`, `ripe`) held the turn,
  so `buy-block` now comes before them.
- **The marked squares are the trees it needs.** Why eight: the almanac's recipe is twelve trees on seven
  columns, the plot is capped at six, so the guide's "is it turned?" test was always true and it marked recipe
  squares, some outside the plot. It now marks six (`plotTrees`). In the play on seed 7: six taps, the Orchard
  10 s after the note. Test: `plot.test.ts` (seeds 7 and 1 found by the sixth tree; seed 7 at the fifth, a
  wild tree stands on the plot's own grid).
- **The plot on better ground.** `plotFor`: never sand, never on a tree or building, 4.5 columns clear of the
  wreck and 3 of the fire, level if it can be. `06a2-plot-seed7.png`: on grass behind the row of houses.
- **"They need a roof each." only when true** (`people` step: only while people outnumber homes and no
  promised boat waits). `ready=settlers` opens on the promised boat: the survivor counted at 2.8 s, "They
  have a roof now…" at 11.8 s. `06a2-landing.png` (the skiff at the strand in front of the fire, seed 7).
- **`first-sale.apples`** reads "Apples for the town. A Stall sells the rest." in nine languages.
- **Scenes open past their chapter marks** (`pastMarks`); tested in `first-sale.test.ts`.
- **The Build-tab ring**: in the play, with the bar on Nature, 649 s rings Build, the next tap the Stall
  (`play-s7.log`, run 4, 196 to 197).
- **The Flag's note** no longer comes between the Stall and its first sale (it waits for the first Block).
- `06a2-bar-morning-1.png`, `06a2-bar-morning-2.png`: Auto, House, Tower, Arch, Dock, Marble, Pillar, Stairs,
  Colour on both; nothing she has not met.
- Tests: 93 passed in 8 files (guide, `first-sale.test.ts`, `plot.test.ts`, `gold.test.ts`, `settlers.test.ts`,
  `pencil.test.ts`, `guide-kept.test.ts`, `lights-ready.test.ts`); `lights.e2e.test.ts` 2 passed. Typecheck and
  eslint clean. Free build line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. Nothing new is saved.

### Not done
- **Seed 12 was not played through**, and no plot picture for seeds 1 and 12 (the test stands for them).
- **`first-sale` opens 5.7 s before the sale, not 8 to 10**: the first load sells 5.75 s after the Stall is set
  down and the scene cannot open before its Stall.
- **Seed 12's plot with one house lit**: the only grass in reach has a step, and six trees across a step are
  not an Orchard. `plot.test.ts` holds this as a marked branch. With more houses lit it may not arise: unseen.
- **"Never touching"** is not kept where the lit land is small: on seed 7 the plot touches the houses' backs
  and a wild tree at one corner. **"Never under the bar"** is not checked (the life system cannot see the bar).
- **The rules' later boats** still choose their landing without regard to the wreck (`landfallFor` passes no
  `avoid`). Only the promised boat was seen landing in sight.
- The timed play used `?empire=1` in a fresh profile (the film included): `?empire=new` does not carry from
  one under-four-minute run to the next. The first 205 s of `?empire=new&opening=0` said the same notes.

### Traps
- The count shows "1" at the `earned` instant, while the coin is still in the air.
- The Blocks card stays open after buying. On buying, Stall 75, Fountain 60 and Windmill 90 arrive on the bar
  at once, and the Flag's note follows in the same second.
- The Flag is on the bar (×1) from the first sale: the rules hold one from chapter 2 (`specials()` lists
  `flag` held 1, price 600) and `src/ui/lights/tray.ts` shows a held piece before `knows('buying')`.
- "A building with nobody to work it is shut." is said one second after the first Stall is set down, before
  its first sale, and again after it.
- The promised boat's survivor arrives with no `boat` event and no `boatDue`.
- `over-the-water.test.ts` timed out once under load with all scene tests together; it passes alone.

### Asks
- **Home rules:** a Discovery pays gold as soon as a Stall stands, before any sale. A Discovery made between
  the Stall and its first sale brings the count up without the first-sale coin. Should a Discovery pay only
  Blocks until `firstSale()`?
- **Home rules or the almanac:** the Orchard's recipe (twelve trees, 7 × 5) is bigger than its plot (6 × 5).
  One of them should change.
- **Director:** the first day (278 s of nothing) is the hole to design for; and should the Flag wait for more
  than the first Block? Today the first Block and chapter 3 are four seconds apart.

## Director's notes (after the merge)
- Merged as it stands (`2c6a02fb`). Seen by me on the preview at that commit: `ready=first-sale` (the
  coin with its crown beside the Stall, the count "1" ringed, "The first sale. Your gold is counted
  here."), `ready=first-block` (the Blocks tile ringed with its tag, 14 gold now that 06a3 is in, "Gold
  buys Blocks. Buy one."), `ready=settlers` (night, the skiff at the strand before the fire).
- The change in `src/app/lights-ready.ts` reaches every prepared scene: the gate is run on it.
- **The play-through is the find of this order.** The first day is 278 seconds with nothing said: that
  is ordered now as 06a4, before 06b. The two stretches after the first sale were played at the old
  price (55 gold); with 06a3 the first Block is about 52 s after the sale, and 06a4 plays it again.
- Rulings on the Asks. A Discovery pays Blocks only until the first sale: yes (06a5, a rules fix). The
  Orchard's recipe stays and the plot marks six: the plot must be laid only where its six trees do make
  an Orchard (06a4, seed 12). The Flag is 06b's: it is offered when it can be planted, not at the first
  Block, and does not sit on the bar from the first sale.
- Seen and not asked: at the first sale a pale puff beside the Stall reads as a boulder (06a4). "A boat!
  People come to settle when there are empty homes." is said at 17 s on day one, before any boat (06a4).
- Left: the later boats' landing place; `first-sale` opens 5.7 s before the sale, which is enough.
