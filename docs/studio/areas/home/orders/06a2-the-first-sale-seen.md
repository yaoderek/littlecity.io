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
